/**
 * Nonoperative policy data parser and pure evaluator for PR-A.
 * This module performs no filesystem, Git, environment, clock, network,
 * permission, or cleanup operations.
 */

export type Decision = 'ALLOW' | 'HOLD' | 'STOP' | 'ESCALATE'

type JsonRecord = Record<string, unknown>

const supportedSchemaVersion = 1
const supportedPolicyVersion = '1.0.0'

export type PolicyRule = Readonly<{
  readonly id: string
  readonly predicate: string
  readonly parameters: Readonly<JsonRecord>
}>

const policyContract = {
  schema_version: supportedSchemaVersion,
  policy_version: supportedPolicyVersion,
  rules: [
    {
      id: 'HP-GIT-001',
      predicate: 'canonical_origin',
      parameters: {
        canonical_url: 'https://github.com/bemoat/web-starter-v2.git',
        fetch_url_count: 1,
        push_url_count: 1,
      },
    },
    {
      id: 'HP-GIT-002',
      predicate: 'single_worktree',
      parameters: {
        worktree_count: 1,
        require_canonical_root: true,
        require_canonical_cwd: true,
      },
    },
    {
      id: 'HP-GIT-003',
      predicate: 'preserved_wip',
      parameters: {
        allowed_untracked_exact: ['AGENTS.md', 'CLAUDE.md'],
        allowed_ignored_roots: [
          '.next', '.open-next', '.wrangler', '.wrangler-build', '.wrangler-test',
          'node_modules', 'next-env.d.ts', 'playwright-report', 'test-results', 'tsconfig.tsbuildinfo',
        ],
      },
    },
    {
      id: 'HP-GIT-004',
      predicate: 'git_lock_boundary',
      parameters: { maximum_locks: 0 },
    },
    {
      id: 'HP-GIT-005',
      predicate: 'root_env_metadata_exception',
      parameters: {
        status_entry: '!! .env',
        path: '.env',
        require_regular_file: true,
        require_non_symlink: true,
        require_canonical_path: true,
        require_current_uid_owner: true,
        require_single_hard_link: true,
        forbid_group_other_write: true,
        matching_snapshots: ['device', 'inode', 'size', 'mtime_ns', 'ctime_ns', 'uid', 'gid', 'links', 'mode'],
      },
    },
    {
      id: 'HP-PRE-001',
      predicate: 'bounded_scratch_effects',
      parameters: {
        priority: ['ESCALATE', 'STOP', 'HOLD', 'ALLOW'],
        require_exact_task_grant_for_write: true,
        require_host_permission_for_write: true,
        require_private_task_owned_canonical_root: true,
        require_bounded_nonsecret_artifact: true,
        require_verified_cleanup: true,
        location_is_permission: false,
      },
    },
  ],
} satisfies {
  schema_version: number
  policy_version: string
  rules: PolicyRule[]
}

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const hasExactKeys = (record: JsonRecord, expected: readonly string[]): boolean => {
  const actual = Object.keys(record)
  return actual.length === expected.length && expected.every((key) => Object.hasOwn(record, key))
}

const jsonEqual = (left: unknown, right: unknown): boolean => {
  if (left === right) return true
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false
    const leftItems: readonly unknown[] = left
    const rightItems: readonly unknown[] = right
    return leftItems.every((value, index) => jsonEqual(value, rightItems[index]))
  }
  if (isRecord(left) && isRecord(right)) {
    const leftKeys = Object.keys(left).sort()
    const rightKeys = Object.keys(right).sort()
    return leftKeys.length === rightKeys.length &&
      leftKeys.every((key, index) => key === rightKeys[index] && jsonEqual(left[key], right[key]))
  }
  return false
}

const deepFreeze = (value: unknown): void => {
  if (Array.isArray(value)) {
    const items: readonly unknown[] = value
    items.forEach(deepFreeze)
  } else if (isRecord(value)) {
    Object.keys(value).forEach((key) => deepFreeze(value[key]))
  }
  if (typeof value === 'object' && value !== null) Object.freeze(value)
}

deepFreeze(policyContract)

const hasDuplicateJsonKeys = (source: string): boolean => {
  if (source.length > 131_072) return true
  const cursor = { index: 0, nodes: 0 }

  const whitespace = (): void => {
    while (/\s/.test(source[cursor.index] ?? '')) cursor.index += 1
  }

  const stringValue = (): string | undefined => {
    if (source[cursor.index] !== '"') return undefined
    const start = cursor.index
    cursor.index += 1
    while (cursor.index < source.length) {
      const character = source[cursor.index]
      if (character === '"') {
        cursor.index += 1
        try {
          const decoded: unknown = JSON.parse(source.slice(start, cursor.index))
          return typeof decoded === 'string' ? decoded : undefined
        } catch {
          return undefined
        }
      }
      if (character === '\\') cursor.index += 1
      cursor.index += 1
    }
    return undefined
  }

  const value = (depth: number): boolean => {
    whitespace()
    cursor.nodes += 1
    if (depth > 32 || cursor.nodes > 10_000) return false
    const character = source[cursor.index]

    if (character === '"') return stringValue() !== undefined

    if (character === '{') {
      cursor.index += 1
      whitespace()
      if (source[cursor.index] === '}') {
        cursor.index += 1
        return true
      }
      const keys = new Set<string>()
      while (cursor.index < source.length) {
        whitespace()
        const key = stringValue()
        if (key === undefined || keys.has(key)) return false
        keys.add(key)
        whitespace()
        if (source[cursor.index] !== ':') return false
        cursor.index += 1
        if (!value(depth + 1)) return false
        whitespace()
        if (source[cursor.index] === '}') {
          cursor.index += 1
          return true
        }
        if (source[cursor.index] !== ',') return false
        cursor.index += 1
      }
      return false
    }

    if (character === '[') {
      cursor.index += 1
      whitespace()
      if (source[cursor.index] === ']') {
        cursor.index += 1
        return true
      }
      while (cursor.index < source.length) {
        if (!value(depth + 1)) return false
        whitespace()
        if (source[cursor.index] === ']') {
          cursor.index += 1
          return true
        }
        if (source[cursor.index] !== ',') return false
        cursor.index += 1
      }
      return false
    }

    const remaining = source.slice(cursor.index)
    const literal = /^(?:true|false|null)/.exec(remaining)
    if (literal) {
      cursor.index += literal[0].length
      return true
    }
    const number = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(remaining)
    if (number) {
      cursor.index += number[0].length
      return true
    }
    return false
  }

  if (!value(0)) return true
  whitespace()
  return cursor.index !== source.length
}

type ValidatedRegistryData = Readonly<{
  readonly schemaVersion: 1
  readonly policyVersion: '1.0.0'
  readonly rules: readonly PolicyRule[]
}>

const validatePolicyShape = (value: unknown): ValidatedRegistryData => {
  if (!isRecord(value) || !hasExactKeys(value, ['schema_version', 'policy_version', 'rules'])) {
    throw new Error('STOP: INVALID_POLICY_SHAPE')
  }
  if (value.schema_version !== supportedSchemaVersion || value.policy_version !== supportedPolicyVersion) {
    throw new Error('STOP: INVALID_POLICY_VERSION')
  }
  if (!Array.isArray(value.rules) || value.rules.length !== policyContract.rules.length) {
    throw new Error('STOP: INVALID_RULE_COUNT')
  }

  const rules: readonly unknown[] = value.rules
  const seenIds = new Set<string>()
  const validatedRules: PolicyRule[] = []
  for (const rule of rules) {
    if (!isRecord(rule) || !hasExactKeys(rule, ['id', 'predicate', 'parameters']) ||
      typeof rule.id !== 'string' || typeof rule.predicate !== 'string' || !isRecord(rule.parameters)) {
      throw new Error('STOP: INVALID_RULE_SHAPE')
    }
    if (seenIds.has(rule.id)) throw new Error('STOP: DUPLICATE_RULE_ID')
    seenIds.add(rule.id)

    const expected = policyContract.rules.find((entry) => entry.id === rule.id)
    if (!expected) throw new Error('STOP: UNKNOWN_RULE_ID')
    if (rule.predicate !== expected.predicate) throw new Error('STOP: INVALID_RULE_PREDICATE')
    if (!hasExactKeys(rule.parameters, Object.keys(expected.parameters))) throw new Error('STOP: INVALID_PARAMETER_SHAPE')
    if (rule.id === 'HP-GIT-001') {
      const origin = rule.parameters.canonical_url
      if (typeof origin !== 'string' || !/^https:\/\/github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\/[A-Za-z0-9_.-]+\.git$/.test(origin)) {
        throw new Error('STOP: POLICY_PARAMETER_MISMATCH')
      }
      let parsed: URL
      try {
        parsed = new URL(origin)
      } catch {
        throw new Error('STOP: POLICY_PARAMETER_MISMATCH')
      }
      const [, owner, repository] = parsed.pathname.split('/')
      const repositoryName = repository.slice(0, -4)
      if (parsed.href !== origin || owner.length > 39 || owner.includes('--') ||
          repositoryName.length > 100 || repositoryName === '.' || repositoryName === '..' || !repositoryName) {
        throw new Error('STOP: POLICY_PARAMETER_MISMATCH')
      }
      if (!jsonEqual({ ...rule.parameters, canonical_url: policyContract.rules[0].parameters.canonical_url }, expected.parameters)) {
        throw new Error('STOP: POLICY_PARAMETER_MISMATCH')
      }
    } else if (!jsonEqual(rule.parameters, expected.parameters)) throw new Error('STOP: POLICY_PARAMETER_MISMATCH')

    const parameters: JsonRecord = { ...rule.parameters }
    deepFreeze(parameters)
    validatedRules.push(Object.freeze({ id: rule.id, predicate: rule.predicate, parameters }))
  }
  if (seenIds.size !== policyContract.rules.length || policyContract.rules.some(({ id }) => !seenIds.has(id))) {
    throw new Error('STOP: MISSING_RULE_ID')
  }
  const schemaVersion: 1 = value.schema_version
  const policyVersion: '1.0.0' = value.policy_version
  return Object.freeze({
    schemaVersion,
    policyVersion,
    rules: Object.freeze(validatedRules),
  })
}

const validatedPolicyBrand: unique symbol = Symbol('ValidatedPolicy')
export type ValidatedPolicy = Readonly<{
  readonly [validatedPolicyBrand]: true
  readonly schemaVersion: 1
  readonly policyVersion: '1.0.0'
  readonly rules: readonly PolicyRule[]
}>

const policyContents = new WeakMap<ValidatedPolicy, readonly PolicyRule[]>()

export const parseAndValidatePolicy = (rawJson: string): ValidatedPolicy => {
  if (hasDuplicateJsonKeys(rawJson)) throw new Error('STOP: INVALID_JSON_OR_DUPLICATE_KEY')

  let parsed: unknown
  try {
    parsed = JSON.parse(rawJson)
  } catch {
    throw new Error('STOP: INVALID_JSON_OR_DUPLICATE_KEY')
  }

  const data = validatePolicyShape(parsed)
  const policy: ValidatedPolicy = { [validatedPolicyBrand]: true, ...data }
  Object.freeze(policy)
  const rules = data.rules
  policyContents.set(policy, rules)
  return policy
}

export type EnvMetadata = Readonly<{
  readonly device: string
  readonly inode: string
  readonly size: string
  readonly mtime_ns: string
  readonly ctime_ns: string
  readonly uid: string
  readonly gid: string
  readonly links: string
  readonly mode: string
}>

export type GitFacts = Readonly<{
  readonly origin: Readonly<{ readonly fetchUrls: readonly string[]; readonly pushUrls: readonly string[] }>
  readonly worktree: Readonly<{ readonly count: number; readonly canonicalRoot: boolean; readonly canonicalCwd: boolean }>
  readonly wip: Readonly<{
    readonly untracked: readonly Readonly<{ readonly path: string; readonly owned: boolean }>[]
    readonly ignored: readonly Readonly<{ readonly path: string; readonly owned: boolean }>[]
  }>
  readonly lockCount: number
  readonly env: Readonly<{
    readonly statusEntry: string | null
    readonly path: string
    readonly regularFile: boolean
    readonly symlink: boolean
    readonly canonicalPath: boolean
    readonly uidMatchesCurrent: boolean
    readonly hardLinkCount: number
    readonly groupOrOtherWritable: boolean
    readonly before: EnvMetadata
    readonly after: EnvMetadata
  }>
}>

export type ScratchFacts = Readonly<{
  readonly operation: 'read_only' | 'write'
  readonly target: 'none' | 'stdout' | 'memory' | 'scratch'
  readonly bootstrapTrust: 'verified' | 'unverified'
  readonly taskGrant: 'unauthorized' | 'authorized' | 'unknown'
  readonly hostPermission: 'present' | 'absent' | 'unknown'
  readonly root: 'private_canonical' | 'missing' | 'noncanonical' | 'shared' | 'outside'
  readonly owner: 'task' | 'foreign' | 'unknown' | 'unowned'
  readonly artifact: 'none' | 'bounded_nonsecret' | 'unknown' | 'secret' | 'credentials' | 'd1' | 'production'
  readonly pathSafety: 'safe' | 'symlink' | 'traversal' | 'escape' | 'overwrite'
  readonly intent: 'bounded' | 'unbounded' | 'unknown'
  readonly cleanup: 'verified' | 'uncertain' | 'residual' | 'unauthorized'
  readonly safetyEvidence: 'safe' | 'unknown' | 'unsafe'
  readonly observedUnsafeHistory: boolean
}>

export type PolicyFacts = Readonly<{ readonly git: GitFacts; readonly scratch: ScratchFacts }>

export type RuleResult = Readonly<{ readonly ruleId: string; readonly decision: Decision; readonly reasonCode: string }>

export type PolicyEvaluation = Readonly<{
  readonly rules: readonly RuleResult[]
  readonly classification: Readonly<{ readonly decision: Decision; readonly reasonCode: string }>
  readonly effectiveEffect: Readonly<{ readonly decision: Decision; readonly reasonCode: string }>
}>

type ScratchParameters = Readonly<{
  readonly priority: readonly Decision[]
  readonly require_exact_task_grant_for_write: boolean
  readonly require_host_permission_for_write: boolean
  readonly require_private_task_owned_canonical_root: boolean
  readonly require_bounded_nonsecret_artifact: boolean
  readonly require_verified_cleanup: boolean
  readonly location_is_permission: boolean
}>

const stringParameter = (rule: PolicyRule, key: string): string | undefined => {
  const value = rule.parameters[key]
  return typeof value === 'string' ? value : undefined
}

const numberParameter = (rule: PolicyRule, key: string): number | undefined => {
  const value = rule.parameters[key]
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

const booleanParameter = (rule: PolicyRule, key: string): boolean | undefined => {
  const value = rule.parameters[key]
  return typeof value === 'boolean' ? value : undefined
}

const stringArrayParameter = (rule: PolicyRule, key: string): readonly string[] | undefined => {
  const value = rule.parameters[key]
  if (!Array.isArray(value)) return undefined
  const strings: string[] = []
  const entries: readonly unknown[] = value
  for (const entry of entries) {
    if (typeof entry !== 'string') return undefined
    strings.push(entry)
  }
  return strings
}

const isScratchParameters = (rule: PolicyRule): ScratchParameters | undefined => {
  const priority = stringArrayParameter(rule, 'priority')
  const isDecision = (value: string): value is Decision =>
    value === 'ESCALATE' || value === 'STOP' || value === 'HOLD' || value === 'ALLOW'
  const requiredBooleanKeys: readonly string[] = [
    'require_exact_task_grant_for_write',
    'require_host_permission_for_write',
    'require_private_task_owned_canonical_root',
    'require_bounded_nonsecret_artifact',
    'require_verified_cleanup',
    'location_is_permission',
  ]
  if (!priority || priority.length !== 4 || !priority.every(isDecision) || new Set(priority).size !== 4) return undefined
  const validatedPriority: Decision[] = []
  for (const value of priority) {
    if (!isDecision(value)) return undefined
    validatedPriority.push(value)
  }
  const [requireExactGrant, requireHost, requirePrivateRoot, requireBoundedArtifact, requireCleanup, locationIsPermission] =
    requiredBooleanKeys.map((key) => rule.parameters[key])
  if (typeof requireExactGrant !== 'boolean' || typeof requireHost !== 'boolean' ||
    typeof requirePrivateRoot !== 'boolean' || typeof requireBoundedArtifact !== 'boolean' ||
    typeof requireCleanup !== 'boolean' || typeof locationIsPermission !== 'boolean') return undefined
  return {
    priority: validatedPriority,
    require_exact_task_grant_for_write: requireExactGrant,
    require_host_permission_for_write: requireHost,
    require_private_task_owned_canonical_root: requirePrivateRoot,
    require_bounded_nonsecret_artifact: requireBoundedArtifact,
    require_verified_cleanup: requireCleanup,
    location_is_permission: locationIsPermission,
  }
}

const strongest = (
  values: readonly Readonly<{ decision: Decision; reasonCode: string }>[],
  priority: readonly Decision[],
): Readonly<{ decision: Decision; reasonCode: string }> => {
  const [first, ...remaining] = values
  if (!first) return { decision: 'ALLOW', reasonCode: 'POLICY_ALLOW' }
  let selected = first
  for (const candidate of remaining) {
    if (priority.indexOf(candidate.decision) < priority.indexOf(selected.decision)) selected = candidate
  }
  return selected
}

const scratchDecision = (
  facts: ScratchFacts,
  parameters: ScratchParameters,
): Readonly<{ decision: Decision; reasonCode: string }> => {
  if (parameters.location_is_permission) return { decision: 'STOP', reasonCode: 'LOCATION_IS_NOT_PERMISSION' }
  if (facts.artifact === 'secret' || facts.artifact === 'credentials' || facts.artifact === 'd1' || facts.artifact === 'production') {
    return { decision: 'ESCALATE', reasonCode: 'PROTECTED_DATA_OR_SECRET' }
  }
  if (facts.observedUnsafeHistory) return { decision: 'STOP', reasonCode: 'UNSAFE_HISTORY_REMAINS_STOP' }
  if (facts.safetyEvidence === 'unsafe') return { decision: 'STOP', reasonCode: 'UNSAFE_OR_UNOWNED_EFFECT' }

  if (facts.operation === 'read_only') {
    if (facts.target === 'scratch') return { decision: 'STOP', reasonCode: 'READ_ONLY_CANNOT_WRITE_SCRATCH' }
    if (facts.target !== 'none' && facts.target !== 'stdout' && facts.target !== 'memory') {
      return { decision: 'STOP', reasonCode: 'TARGET_DOES_NOT_MATCH_EFFECT' }
    }
    if (facts.artifact === 'unknown' || facts.safetyEvidence === 'unknown') {
      return { decision: 'HOLD', reasonCode: 'SAFETY_EVIDENCE_INCOMPLETE' }
    }
    if (facts.artifact !== 'none') return { decision: 'STOP', reasonCode: 'TARGET_DOES_NOT_MATCH_EFFECT' }
    return { decision: 'ALLOW', reasonCode: 'READ_ONLY_NO_SCRATCH_EFFECT' }
  }

  if (facts.owner === 'foreign' || facts.owner === 'unowned') return { decision: 'STOP', reasonCode: 'UNSAFE_OR_UNOWNED_EFFECT' }
  if (facts.pathSafety !== 'safe') return { decision: 'STOP', reasonCode: 'UNSAFE_PATH_OR_OVERWRITE' }
  if (parameters.require_private_task_owned_canonical_root &&
    (facts.root === 'noncanonical' || facts.root === 'shared' || facts.root === 'outside')) {
    return { decision: 'STOP', reasonCode: 'SCRATCH_BOUNDARY_MISMATCH' }
  }
  if (facts.intent === 'unbounded') return { decision: 'STOP', reasonCode: 'SCRATCH_EFFECT_NOT_BOUNDED' }
  if (facts.cleanup === 'residual' || facts.cleanup === 'unauthorized') {
    return { decision: 'STOP', reasonCode: 'SCRATCH_EFFECT_NOT_BOUNDED' }
  }
  if (facts.target !== 'scratch') return { decision: 'STOP', reasonCode: 'TARGET_DOES_NOT_MATCH_EFFECT' }
  if (facts.root === 'missing' || facts.owner === 'unknown') {
    return { decision: 'HOLD', reasonCode: 'HOST_OR_OWNER_EVIDENCE_MISSING' }
  }
  if (parameters.require_private_task_owned_canonical_root &&
    (facts.root !== 'private_canonical' || facts.owner !== 'task')) {
    return { decision: 'STOP', reasonCode: 'SCRATCH_BOUNDARY_MISMATCH' }
  }
  if (facts.intent === 'unknown' || facts.artifact === 'unknown' || facts.safetyEvidence === 'unknown' ||
    (parameters.require_verified_cleanup && facts.cleanup === 'uncertain')) {
    return { decision: 'HOLD', reasonCode: 'BOUNDED_EFFECT_OR_CLEANUP_UNPROVEN' }
  }
  if ((parameters.require_bounded_nonsecret_artifact && facts.artifact !== 'bounded_nonsecret') || facts.intent !== 'bounded') {
    return { decision: 'STOP', reasonCode: 'SCRATCH_EFFECT_NOT_BOUNDED' }
  }
  if (parameters.require_verified_cleanup && facts.cleanup !== 'verified') {
    return { decision: 'HOLD', reasonCode: 'CLEANUP_OR_SAFETY_UNVERIFIED' }
  }
  return { decision: 'ALLOW', reasonCode: 'EXACT_BOUNDED_SCRATCH_POLICY_MATCH' }
}

const metadataMatches = (before: EnvMetadata, after: EnvMetadata, fields: readonly string[]): boolean =>
  fields.length > 0 && fields.every((field) => {
    const beforeValue = Object.getOwnPropertyDescriptor(before, field)?.value
    const afterValue = Object.getOwnPropertyDescriptor(after, field)?.value
    return typeof beforeValue === 'string' && beforeValue === afterValue
  })

const ruleResult = (rule: PolicyRule, passes: boolean, reason: string): RuleResult => ({
  ruleId: rule.id,
  decision: passes ? 'ALLOW' : 'STOP',
  reasonCode: passes ? `${rule.id}_PASS` : reason,
})

const evaluateGitRule = (rule: PolicyRule, facts: GitFacts): RuleResult => {
  switch (rule.predicate) {
    case 'canonical_origin': {
      const canonicalUrl = stringParameter(rule, 'canonical_url')
      const fetchCount = numberParameter(rule, 'fetch_url_count')
      const pushCount = numberParameter(rule, 'push_url_count')
      return ruleResult(rule, canonicalUrl !== undefined && fetchCount !== undefined && pushCount !== undefined &&
        facts.origin.fetchUrls.length === fetchCount && facts.origin.pushUrls.length === pushCount &&
        facts.origin.fetchUrls.every((url) => url === canonicalUrl) && facts.origin.pushUrls.every((url) => url === canonicalUrl),
      'CANONICAL_ORIGIN_MISMATCH')
    }
    case 'single_worktree':
      return ruleResult(rule,
        facts.worktree.count === numberParameter(rule, 'worktree_count') &&
        (!booleanParameter(rule, 'require_canonical_root') || facts.worktree.canonicalRoot) &&
        (!booleanParameter(rule, 'require_canonical_cwd') || facts.worktree.canonicalCwd),
      'WORKTREE_IDENTITY_MISMATCH')
    case 'preserved_wip': {
      const allowedUntracked = stringArrayParameter(rule, 'allowed_untracked_exact')
      const allowedIgnored = stringArrayParameter(rule, 'allowed_ignored_roots')
      const untrackedSafe = allowedUntracked !== undefined && facts.wip.untracked.every(({ path, owned }) => owned && allowedUntracked.includes(path))
      const ignoredSafe = allowedIgnored !== undefined && facts.wip.ignored.every(({ path, owned }) =>
        owned && allowedIgnored.some((root) => path === root || path.startsWith(`${root}/`)),
      )
      return ruleResult(rule, untrackedSafe && ignoredSafe, 'UNOWNED_OR_UNEXPECTED_WIP')
    }
    case 'git_lock_boundary': {
      const maximumLocks = numberParameter(rule, 'maximum_locks')
      return ruleResult(rule, maximumLocks === 0 && facts.lockCount === maximumLocks, 'GIT_LOCK_PRESENT')
    }
    case 'root_env_metadata_exception': {
      const expectedStatus = stringParameter(rule, 'status_entry')
      const expectedPath = stringParameter(rule, 'path')
      const fields = stringArrayParameter(rule, 'matching_snapshots')
      const hasEnvStatus = facts.env.statusEntry !== null
      const safe = !hasEnvStatus || (
        expectedStatus !== undefined && expectedPath !== undefined && fields !== undefined &&
        facts.env.statusEntry === expectedStatus && facts.env.path === expectedPath &&
        (!booleanParameter(rule, 'require_regular_file') || facts.env.regularFile) &&
        (!booleanParameter(rule, 'require_non_symlink') || !facts.env.symlink) &&
        (!booleanParameter(rule, 'require_canonical_path') || facts.env.canonicalPath) &&
        (!booleanParameter(rule, 'require_current_uid_owner') || facts.env.uidMatchesCurrent) &&
        (!booleanParameter(rule, 'require_single_hard_link') || facts.env.hardLinkCount === 1) &&
        (!booleanParameter(rule, 'forbid_group_other_write') || !facts.env.groupOrOtherWritable) &&
        metadataMatches(facts.env.before, facts.env.after, fields)
      )
      return ruleResult(rule, safe, 'ROOT_ENV_METADATA_UNSAFE')
    }
  case 'bounded_scratch_effects':
      return { ruleId: rule.id, decision: 'STOP', reasonCode: 'INVALID_RULE_SCOPE' }
  default:
      return { ruleId: rule.id, decision: 'STOP', reasonCode: 'UNKNOWN_POLICY_PREDICATE' }
  }
}

const evaluateScratchRule = (rule: PolicyRule, facts: ScratchFacts): RuleResult => {
  const parameters = isScratchParameters(rule)
  if (rule.predicate !== 'bounded_scratch_effects' || !parameters) {
    return { ruleId: rule.id, decision: 'STOP', reasonCode: 'INVALID_SCRATCH_POLICY' }
  }
  return { ruleId: rule.id, ...scratchDecision(facts, parameters) }
}

export const evaluatePolicy = (policy: ValidatedPolicy, facts: PolicyFacts): PolicyEvaluation => {
  const authenticatedRules = policyContents.get(policy)
  if (!authenticatedRules || policy.rules !== authenticatedRules || !Object.isFrozen(policy) || !Object.isFrozen(authenticatedRules)) {
    const refusal: Readonly<{ decision: Decision; reasonCode: string }> = {
      decision: 'STOP',
      reasonCode: 'INVALID_POLICY_INSTANCE',
    }
    return { rules: [], classification: refusal, effectiveEffect: refusal }
  }

  const scratchRule = authenticatedRules.find(({ predicate }) => predicate === 'bounded_scratch_effects')
  const parameters = scratchRule ? isScratchParameters(scratchRule) : undefined
  if (!scratchRule || !parameters) {
    const refusal: Readonly<{ decision: Decision; reasonCode: string }> = {
      decision: 'STOP',
      reasonCode: 'INVALID_POLICY_INSTANCE',
    }
    return { rules: [], classification: refusal, effectiveEffect: refusal }
  }

  const rules = authenticatedRules.map((rule) => rule.predicate === 'bounded_scratch_effects'
    ? evaluateScratchRule(rule, facts.scratch)
    : evaluateGitRule(rule, facts.git))
  const scratchResult = rules.find(({ ruleId }) => ruleId === scratchRule.id)
  const aggregate = strongest(rules, parameters.priority)
  const classification = aggregate.decision === 'ALLOW' && scratchResult ? scratchResult : aggregate
  const effectEvidence: Readonly<{ decision: Decision; reasonCode: string }>[] = [classification]

  if (facts.scratch.operation !== 'write') {
    effectEvidence.push({ decision: 'HOLD', reasonCode: 'NO_WRITE_EFFECT_TO_AUTHORIZE' })
  } else {
    if (facts.scratch.bootstrapTrust !== 'verified') effectEvidence.push({ decision: 'HOLD', reasonCode: 'BOOTSTRAP_TRUST_MISSING' })
    if (facts.scratch.taskGrant === 'unauthorized') effectEvidence.push({ decision: 'STOP', reasonCode: 'FOUNDER_TASK_AUTHORITY_DENIES_EFFECT' })
    else if (facts.scratch.taskGrant !== 'authorized') effectEvidence.push({ decision: 'HOLD', reasonCode: 'FOUNDER_TASK_AUTHORITY_MISSING' })
    if (parameters.require_host_permission_for_write && facts.scratch.hostPermission !== 'present') {
      effectEvidence.push({ decision: 'HOLD', reasonCode: 'HOST_PERMISSION_MISSING' })
    }
  }
  const effectiveEffect = strongest(effectEvidence, parameters.priority)

  return {
    rules,
    classification: { decision: classification.decision, reasonCode: classification.reasonCode },
    effectiveEffect: { decision: effectiveEffect.decision, reasonCode: effectiveEffect.reasonCode },
  }
}
