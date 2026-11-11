/**
 * Nonoperative policy data parser and pure evaluator for PR-A.
 * This module deliberately performs no filesystem, Git, environment, clock,
 * network, permission, or cleanup operations.
 */

import committedRegistry from './harness-policy.json'

export type Decision = 'ALLOW' | 'HOLD' | 'STOP' | 'ESCALATE'

type JsonRecord = Record<string, unknown>

export type PolicyRule = Readonly<{
  readonly id: string
  readonly predicate: string
  readonly parameters: Readonly<JsonRecord>
}>

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const hasExactKeys = (record: JsonRecord, expected: readonly string[]): boolean => {
  const actual = Object.keys(record)
  return actual.length === expected.length && expected.every((key) => Object.hasOwn(record, key))
}

const jsonEqual = (left: unknown, right: unknown): boolean => {
  if (left === right) return true
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) &&
      left.length === right.length && left.every((value, index) => jsonEqual(value, right[index]))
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
  if (Array.isArray(value)) value.forEach(deepFreeze)
  else if (isRecord(value)) Object.values(value).forEach(deepFreeze)
  if (typeof value === 'object' && value !== null) Object.freeze(value)
}

deepFreeze(committedRegistry)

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

const policyContents = new WeakMap<ValidatedPolicy, readonly PolicyRule[]>()

export class ValidatedPolicy {
  readonly schemaVersion: number
  readonly policyVersion: string
  readonly rules: readonly PolicyRule[]

  private constructor(schemaVersion: number, policyVersion: string, rules: readonly PolicyRule[]) {
    this.schemaVersion = schemaVersion
    this.policyVersion = policyVersion
    this.rules = rules
    policyContents.set(this, rules)
    Object.freeze(this)
  }

  static parse(rawJson: string): ValidatedPolicy {
    if (hasDuplicateJsonKeys(rawJson)) throw new Error('STOP: INVALID_JSON_OR_DUPLICATE_KEY')

    let parsed: unknown
    try {
      parsed = JSON.parse(rawJson)
    } catch {
      throw new Error('STOP: INVALID_JSON_OR_DUPLICATE_KEY')
    }

    const canonical: unknown = committedRegistry
    if (!isRecord(parsed) || !isRecord(canonical) ||
      !hasExactKeys(parsed, ['schema_version', 'policy_version', 'rules']) ||
      !hasExactKeys(canonical, ['schema_version', 'policy_version', 'rules']) ||
      typeof parsed.schema_version !== 'number' || !Number.isInteger(parsed.schema_version) ||
      typeof parsed.policy_version !== 'string' ||
      !Array.isArray(parsed.rules) || parsed.rules.length !== 6 ||
      !Array.isArray(canonical.rules) || canonical.rules.length !== 6) {
      throw new Error('STOP: INVALID_POLICY_SHAPE')
    }

    const seenIds = new Set<string>()
    const seenPredicates = new Set<string>()
    for (const rule of parsed.rules) {
      if (!isRecord(rule) || !hasExactKeys(rule, ['id', 'predicate', 'parameters']) ||
        typeof rule.id !== 'string' || typeof rule.predicate !== 'string' ||
        !isRecord(rule.parameters) || seenIds.has(rule.id) || seenPredicates.has(rule.predicate)) {
        throw new Error('STOP: INVALID_OR_DUPLICATE_RULE')
      }
      seenIds.add(rule.id)
      seenPredicates.add(rule.predicate)
    }

    if (!jsonEqual(parsed, canonical)) throw new Error('STOP: POLICY_REGISTRY_MISMATCH')

    const rules: PolicyRule[] = []
    for (const rule of parsed.rules) {
      if (!isRecord(rule) || !isRecord(rule.parameters) ||
        typeof rule.id !== 'string' || typeof rule.predicate !== 'string') {
        throw new Error('STOP: INVALID_OR_DUPLICATE_RULE')
      }
      rules.push(Object.freeze({ id: rule.id, predicate: rule.predicate, parameters: rule.parameters }))
    }
    deepFreeze(parsed)
    const frozenRules = Object.freeze(rules)
    return new ValidatedPolicy(parsed.schema_version, parsed.policy_version, frozenRules)
  }
}

export const parseAndValidatePolicy = (rawJson: string): ValidatedPolicy => ValidatedPolicy.parse(rawJson)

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
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string') ? value : undefined
}

const decisionPriority = (rule: PolicyRule): readonly Decision[] | undefined => {
  const values = stringArrayParameter(rule, 'priority')
  const isDecision = (value: string): value is Decision =>
    value === 'ESCALATE' || value === 'STOP' || value === 'HOLD' || value === 'ALLOW'
  if (!values || values.length !== 4 || !values.every(isDecision) || new Set(values).size !== 4) return undefined
  return values
}

const strongest = (values: readonly Readonly<{ decision: Decision; reasonCode: string }>[], priority: readonly Decision[]) => {
  let selected: Readonly<{ decision: Decision; reasonCode: string }> = { decision: 'ALLOW', reasonCode: 'POLICY_ALLOW' }
  for (const candidate of values) {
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
  if (parameters.require_exact_task_grant_for_write && facts.taskGrant === 'unauthorized') {
    return { decision: 'STOP', reasonCode: 'UNAUTHORIZED_SCRATCH_PLAN' }
  }
  if (facts.intent === 'unbounded') return { decision: 'STOP', reasonCode: 'SCRATCH_EFFECT_NOT_BOUNDED' }
  if (facts.cleanup === 'residual' || facts.cleanup === 'unauthorized') {
    return { decision: 'STOP', reasonCode: 'SCRATCH_EFFECT_NOT_BOUNDED' }
  }
  if (facts.target !== 'scratch') return { decision: 'STOP', reasonCode: 'TARGET_DOES_NOT_MATCH_EFFECT' }
  if ((parameters.require_host_permission_for_write && facts.hostPermission !== 'present') ||
    facts.root === 'missing' || facts.owner === 'unknown') {
    return { decision: 'HOLD', reasonCode: 'HOST_OR_OWNER_EVIDENCE_MISSING' }
  }
  if (parameters.require_private_task_owned_canonical_root &&
    (facts.root !== 'private_canonical' || facts.owner !== 'task')) {
    return { decision: 'STOP', reasonCode: 'SCRATCH_BOUNDARY_MISMATCH' }
  }
  if (parameters.require_exact_task_grant_for_write && facts.taskGrant !== 'authorized') {
    return { decision: 'HOLD', reasonCode: 'TASK_EFFECT_AUTHORITY_UNPROVEN' }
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
      return ruleResult(rule, maximumLocks !== undefined && facts.lockCount <= maximumLocks, 'GIT_LOCK_PRESENT')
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
      return { ...rule, decision: 'STOP', reasonCode: 'INVALID_RULE_SCOPE' }
    default:
      return { ...rule, decision: 'STOP', reasonCode: 'UNKNOWN_POLICY_PREDICATE' }
  }
}

const isScratchParameters = (rule: PolicyRule): ScratchParameters | undefined => {
  const priority = decisionPriority(rule)
  const requireExactGrant = booleanParameter(rule, 'require_exact_task_grant_for_write')
  const requireHost = booleanParameter(rule, 'require_host_permission_for_write')
  const requirePrivateRoot = booleanParameter(rule, 'require_private_task_owned_canonical_root')
  const requireBoundedArtifact = booleanParameter(rule, 'require_bounded_nonsecret_artifact')
  const requireCleanup = booleanParameter(rule, 'require_verified_cleanup')
  const locationIsPermission = booleanParameter(rule, 'location_is_permission')
  return priority && requireExactGrant !== undefined && requireHost !== undefined && requirePrivateRoot !== undefined &&
    requireBoundedArtifact !== undefined && requireCleanup !== undefined && locationIsPermission !== undefined
    ? {
      priority,
      require_exact_task_grant_for_write: requireExactGrant,
      require_host_permission_for_write: requireHost,
      require_private_task_owned_canonical_root: requirePrivateRoot,
      require_bounded_nonsecret_artifact: requireBoundedArtifact,
      require_verified_cleanup: requireCleanup,
      location_is_permission: locationIsPermission,
    }
    : undefined
}

const evaluateScratchRule = (rule: PolicyRule, facts: ScratchFacts, priority: readonly Decision[]): RuleResult => {
  const parameters = isScratchParameters(rule)
  if (rule.predicate !== 'bounded_scratch_effects' || !parameters) {
    return { ruleId: rule.id, decision: 'STOP', reasonCode: 'INVALID_SCRATCH_POLICY' }
  }
  const decision = scratchDecision(facts, parameters)
  return { ruleId: rule.id, ...decision }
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
  const priority = scratchRule ? decisionPriority(scratchRule) : undefined
  if (!priority || authenticatedRules.length !== 6) {
    const refusal: Readonly<{ decision: Decision; reasonCode: string }> = {
      decision: 'STOP',
      reasonCode: 'INVALID_POLICY_INSTANCE',
    }
    return { rules: [], classification: refusal, effectiveEffect: refusal }
  }

  const rules = authenticatedRules.map((rule) => rule.predicate === 'bounded_scratch_effects'
    ? evaluateScratchRule(rule, facts.scratch, priority)
    : evaluateGitRule(rule, facts.git))
  const classification = strongest(rules, priority)
  const effectEvidence: Readonly<{ decision: Decision; reasonCode: string }>[] = [classification]
  if (facts.scratch.operation !== 'write') {
    effectEvidence.push({ decision: 'HOLD', reasonCode: 'NO_WRITE_EFFECT_TO_AUTHORIZE' })
  } else {
    if (facts.scratch.bootstrapTrust !== 'verified') effectEvidence.push({ decision: 'HOLD', reasonCode: 'BOOTSTRAP_TRUST_MISSING' })
    if (facts.scratch.taskGrant === 'unauthorized') effectEvidence.push({ decision: 'STOP', reasonCode: 'FOUNDER_TASK_AUTHORITY_DENIES_EFFECT' })
    else if (facts.scratch.taskGrant !== 'authorized') effectEvidence.push({ decision: 'HOLD', reasonCode: 'FOUNDER_TASK_AUTHORITY_MISSING' })
    if (facts.scratch.hostPermission !== 'present') effectEvidence.push({ decision: 'HOLD', reasonCode: 'HOST_PERMISSION_MISSING' })
  }
  const effectiveEffect = strongest(effectEvidence, priority)

  return {
    rules,
    classification: {
      decision: classification.decision,
      reasonCode: classification.reasonCode,
    },
    effectiveEffect: {
      decision: effectiveEffect.decision,
      reasonCode: effectiveEffect.reasonCode,
    },
  }
}
