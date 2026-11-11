/**
 * Nonoperative policy data parser and pure evaluator for PR-A.
 * This module deliberately performs no filesystem, Git, environment, clock,
 * network, permission, or cleanup operations.
 */

export type Decision = 'ALLOW' | 'HOLD' | 'STOP' | 'ESCALATE'

export type PolicyRule =
  | {
      readonly id: 'HP-GIT-001'
      readonly predicate: 'canonical_origin'
      readonly parameters: {
        readonly canonical_url: 'https://github.com/bemoat/web-starter-v2.git'
        readonly fetch_url_count: 1
        readonly push_url_count: 1
      }
    }
  | {
      readonly id: 'HP-GIT-002'
      readonly predicate: 'single_worktree'
      readonly parameters: {
        readonly worktree_count: 1
        readonly require_canonical_root: true
        readonly require_canonical_cwd: true
      }
    }
  | {
      readonly id: 'HP-GIT-003'
      readonly predicate: 'preserved_wip'
      readonly parameters: {
        readonly allowed_untracked_exact: readonly ['AGENTS.md', 'CLAUDE.md']
        readonly allowed_ignored_roots: readonly string[]
      }
    }
  | {
      readonly id: 'HP-GIT-004'
      readonly predicate: 'git_lock_boundary'
      readonly parameters: { readonly maximum_locks: 0 }
    }
  | {
      readonly id: 'HP-GIT-005'
      readonly predicate: 'root_env_metadata_exception'
      readonly parameters: {
        readonly status_entry: '!! .env'
        readonly path: '.env'
        readonly require_regular_file: true
        readonly require_non_symlink: true
        readonly require_canonical_path: true
        readonly require_current_uid_owner: true
        readonly require_single_hard_link: true
        readonly forbid_group_other_write: true
        readonly matching_snapshots: readonly [
          'device',
          'inode',
          'size',
          'mtime_ns',
          'ctime_ns',
          'uid',
          'gid',
          'links',
          'mode',
        ]
      }
    }
  | {
      readonly id: 'HP-PRE-001'
      readonly predicate: 'bounded_scratch_effects'
      readonly parameters: {
        readonly priority: readonly ['ESCALATE', 'STOP', 'HOLD', 'ALLOW']
        readonly require_exact_task_grant_for_write: true
        readonly require_host_permission_for_write: true
        readonly require_private_task_owned_canonical_root: true
        readonly require_bounded_nonsecret_artifact: true
        readonly require_verified_cleanup: true
        readonly location_is_permission: false
      }
    }

const ignoredRoots = [
  '.next',
  '.open-next',
  '.wrangler',
  '.wrangler-build',
  '.wrangler-test',
  'node_modules',
  'next-env.d.ts',
  'playwright-report',
  'test-results',
  'tsconfig.tsbuildinfo',
] as const

const envFields = [
  'device',
  'inode',
  'size',
  'mtime_ns',
  'ctime_ns',
  'uid',
  'gid',
  'links',
  'mode',
] as const

const decisions = ['ESCALATE', 'STOP', 'HOLD', 'ALLOW'] as const

const registryRules: readonly PolicyRule[] = [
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
      allowed_ignored_roots: ignoredRoots,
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
      matching_snapshots: envFields,
    },
  },
  {
    id: 'HP-PRE-001',
    predicate: 'bounded_scratch_effects',
    parameters: {
      priority: decisions,
      require_exact_task_grant_for_write: true,
      require_host_permission_for_write: true,
      require_private_task_owned_canonical_root: true,
      require_bounded_nonsecret_artifact: true,
      require_verified_cleanup: true,
      location_is_permission: false,
    },
  },
]

type JsonRecord = Record<string, unknown>

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const hasExactKeys = (record: JsonRecord, expected: readonly string[]): boolean => {
  const actual = Object.keys(record)
  return actual.length === expected.length && expected.every((key) => Object.hasOwn(record, key))
}

const sameStringArray = (value: unknown, expected: readonly string[]): boolean =>
  Array.isArray(value) &&
  value.length === expected.length &&
  value.every((entry, index) => entry === expected[index])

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

const validateRule = (value: unknown): PolicyRule | undefined => {
  if (!isRecord(value) || !hasExactKeys(value, ['id', 'predicate', 'parameters'])) return undefined
  const parameters = value.parameters
  if (!isRecord(parameters)) return undefined

  if (value.id === 'HP-GIT-001' && value.predicate === 'canonical_origin') {
    return hasExactKeys(value, ['id', 'predicate', 'parameters']) &&
      hasExactKeys(parameters, ['canonical_url', 'fetch_url_count', 'push_url_count']) &&
      parameters.canonical_url === 'https://github.com/bemoat/web-starter-v2.git' &&
      parameters.fetch_url_count === 1 &&
      parameters.push_url_count === 1
      ? registryRules[0]
      : undefined
  }

  if (value.id === 'HP-GIT-002' && value.predicate === 'single_worktree') {
    return hasExactKeys(parameters, ['worktree_count', 'require_canonical_root', 'require_canonical_cwd']) &&
      parameters.worktree_count === 1 &&
      parameters.require_canonical_root === true &&
      parameters.require_canonical_cwd === true
      ? registryRules[1]
      : undefined
  }

  if (value.id === 'HP-GIT-003' && value.predicate === 'preserved_wip') {
    return hasExactKeys(parameters, ['allowed_untracked_exact', 'allowed_ignored_roots']) &&
      sameStringArray(parameters.allowed_untracked_exact, ['AGENTS.md', 'CLAUDE.md']) &&
      sameStringArray(parameters.allowed_ignored_roots, ignoredRoots)
      ? registryRules[2]
      : undefined
  }

  if (value.id === 'HP-GIT-004' && value.predicate === 'git_lock_boundary') {
    return hasExactKeys(parameters, ['maximum_locks']) && parameters.maximum_locks === 0
      ? registryRules[3]
      : undefined
  }

  if (value.id === 'HP-GIT-005' && value.predicate === 'root_env_metadata_exception') {
    return hasExactKeys(parameters, [
      'status_entry',
      'path',
      'require_regular_file',
      'require_non_symlink',
      'require_canonical_path',
      'require_current_uid_owner',
      'require_single_hard_link',
      'forbid_group_other_write',
      'matching_snapshots',
    ]) &&
      parameters.status_entry === '!! .env' &&
      parameters.path === '.env' &&
      parameters.require_regular_file === true &&
      parameters.require_non_symlink === true &&
      parameters.require_canonical_path === true &&
      parameters.require_current_uid_owner === true &&
      parameters.require_single_hard_link === true &&
      parameters.forbid_group_other_write === true &&
      sameStringArray(parameters.matching_snapshots, envFields)
      ? registryRules[4]
      : undefined
  }

  if (value.id === 'HP-PRE-001' && value.predicate === 'bounded_scratch_effects') {
    return hasExactKeys(parameters, [
      'priority',
      'require_exact_task_grant_for_write',
      'require_host_permission_for_write',
      'require_private_task_owned_canonical_root',
      'require_bounded_nonsecret_artifact',
      'require_verified_cleanup',
      'location_is_permission',
    ]) &&
      sameStringArray(parameters.priority, decisions) &&
      parameters.require_exact_task_grant_for_write === true &&
      parameters.require_host_permission_for_write === true &&
      parameters.require_private_task_owned_canonical_root === true &&
      parameters.require_bounded_nonsecret_artifact === true &&
      parameters.require_verified_cleanup === true &&
      parameters.location_is_permission === false
      ? registryRules[5]
      : undefined
  }

  return undefined
}

export class ValidatedPolicy {
  readonly schemaVersion = 1
  readonly policyVersion = '1.0.0'
  readonly rules: readonly PolicyRule[]

  private constructor(rules: readonly PolicyRule[]) {
    this.rules = rules
  }

  static parse(rawJson: string): ValidatedPolicy {
    if (hasDuplicateJsonKeys(rawJson)) throw new Error('STOP: INVALID_JSON_OR_DUPLICATE_KEY')
    let parsed: unknown
    try {
      parsed = JSON.parse(rawJson)
    } catch {
      throw new Error('STOP: INVALID_JSON_OR_DUPLICATE_KEY')
    }
    if (!isRecord(parsed) || !hasExactKeys(parsed, ['schema_version', 'policy_version', 'rules'])) {
      throw new Error('STOP: INVALID_POLICY_SHAPE')
    }
    if (parsed.schema_version !== 1 || parsed.policy_version !== '1.0.0') {
      throw new Error('STOP: UNSUPPORTED_POLICY_VERSION')
    }
    if (!Array.isArray(parsed.rules) || parsed.rules.length !== registryRules.length) {
      throw new Error('STOP: INVALID_RULE_SET')
    }
    const rules: PolicyRule[] = []
    for (const rawRule of parsed.rules) {
      const rule = validateRule(rawRule)
      if (!rule || rules.some((entry) => entry.id === rule.id)) {
        throw new Error('STOP: INVALID_OR_DUPLICATE_RULE')
      }
      rules.push(rule)
    }
    if (registryRules.some((expected) => !rules.some((actual) => actual.id === expected.id))) {
      throw new Error('STOP: MISSING_RULE')
    }
    return new ValidatedPolicy(rules)
  }
}

export const parseAndValidatePolicy = (rawJson: string): ValidatedPolicy => ValidatedPolicy.parse(rawJson)

export type EnvMetadata = {
  readonly device: string
  readonly inode: string
  readonly size: string
  readonly mtime_ns: string
  readonly ctime_ns: string
  readonly uid: string
  readonly gid: string
  readonly links: string
  readonly mode: string
}

export type GitFacts = {
  readonly origin: { readonly fetchUrls: readonly string[]; readonly pushUrls: readonly string[] }
  readonly worktree: {
    readonly count: number
    readonly canonicalRoot: boolean
    readonly canonicalCwd: boolean
  }
  readonly wip: {
    readonly untracked: readonly { readonly path: string; readonly owned: boolean }[]
    readonly ignored: readonly { readonly path: string; readonly owned: boolean }[]
  }
  readonly lockCount: number
  readonly env: {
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
  }
}

export type ScratchFacts = {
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
}

export type PolicyFacts = { readonly git: GitFacts; readonly scratch: ScratchFacts }

export type RuleResult = {
  readonly ruleId: PolicyRule['id']
  readonly decision: Decision
  readonly reasonCode: string
}

export type PolicyEvaluation = {
  readonly rules: readonly RuleResult[]
  readonly classification: { readonly decision: Decision; readonly reasonCode: string }
  readonly effectiveEffect: { readonly decision: Decision; readonly reasonCode: string }
}

const exactAllowedUntracked = (path: string): boolean => path === 'AGENTS.md' || path === 'CLAUDE.md'

const withinIgnoredRoot = (path: string): boolean =>
  ignoredRoots.some((root) => path === root || path.startsWith(`${root}/`))

const metadataMatches = (before: EnvMetadata, after: EnvMetadata): boolean =>
  envFields.every((field) => before[field] === after[field])

const scratchDecision = (facts: ScratchFacts): { decision: Decision; reasonCode: string } => {
  if (facts.artifact === 'secret' || facts.artifact === 'credentials' || facts.artifact === 'd1' || facts.artifact === 'production') {
    return { decision: 'ESCALATE', reasonCode: 'PROTECTED_DATA_OR_SECRET' }
  }
  if (facts.observedUnsafeHistory) return { decision: 'STOP', reasonCode: 'UNSAFE_HISTORY_REMAINS_STOP' }
  if (facts.safetyEvidence === 'unsafe') {
    return { decision: 'STOP', reasonCode: 'UNSAFE_OR_UNOWNED_EFFECT' }
  }

  if (facts.operation === 'read_only') {
    if (facts.target === 'scratch') {
      return { decision: 'STOP', reasonCode: 'READ_ONLY_CANNOT_WRITE_SCRATCH' }
    }
    if (facts.target !== 'none' && facts.target !== 'stdout' && facts.target !== 'memory') {
      return { decision: 'STOP', reasonCode: 'TARGET_DOES_NOT_MATCH_EFFECT' }
    }
    if (facts.artifact === 'unknown' || facts.safetyEvidence === 'unknown') {
      return { decision: 'HOLD', reasonCode: 'SAFETY_EVIDENCE_INCOMPLETE' }
    }
    if (facts.artifact !== 'none') {
      return { decision: 'STOP', reasonCode: 'TARGET_DOES_NOT_MATCH_EFFECT' }
    }
    return { decision: 'ALLOW', reasonCode: 'READ_ONLY_NO_SCRATCH_EFFECT' }
  }

  if (facts.owner === 'foreign' || facts.owner === 'unowned') {
    return { decision: 'STOP', reasonCode: 'UNSAFE_OR_UNOWNED_EFFECT' }
  }
  if (facts.pathSafety !== 'safe') return { decision: 'STOP', reasonCode: 'UNSAFE_PATH_OR_OVERWRITE' }
  if (facts.root === 'noncanonical' || facts.root === 'shared' || facts.root === 'outside') {
    return { decision: 'STOP', reasonCode: 'SCRATCH_BOUNDARY_MISMATCH' }
  }
  if (facts.taskGrant === 'unauthorized') return { decision: 'STOP', reasonCode: 'UNAUTHORIZED_SCRATCH_PLAN' }
  if (facts.intent === 'unbounded') return { decision: 'STOP', reasonCode: 'SCRATCH_EFFECT_NOT_BOUNDED' }
  if (facts.cleanup === 'residual' || facts.cleanup === 'unauthorized') {
    return { decision: 'STOP', reasonCode: 'SCRATCH_EFFECT_NOT_BOUNDED' }
  }
  if (facts.target === 'none' || facts.target === 'stdout' || facts.target === 'memory') {
    return { decision: 'STOP', reasonCode: 'TARGET_DOES_NOT_MATCH_EFFECT' }
  }
  if (facts.hostPermission === 'absent' || facts.hostPermission === 'unknown' || facts.root === 'missing' || facts.owner === 'unknown') {
    return { decision: 'HOLD', reasonCode: 'HOST_OR_OWNER_EVIDENCE_MISSING' }
  }
  if (facts.hostPermission !== 'present' || facts.owner !== 'task' || facts.root !== 'private_canonical') {
    return { decision: 'STOP', reasonCode: 'SCRATCH_BOUNDARY_MISMATCH' }
  }
  if (facts.taskGrant === 'unknown') return { decision: 'HOLD', reasonCode: 'TASK_EFFECT_AUTHORITY_UNPROVEN' }
  if (facts.intent === 'unknown' || facts.cleanup === 'uncertain' || facts.artifact === 'unknown' || facts.safetyEvidence === 'unknown') {
    return { decision: 'HOLD', reasonCode: 'BOUNDED_EFFECT_OR_CLEANUP_UNPROVEN' }
  }
  if (facts.intent !== 'bounded' || facts.artifact !== 'bounded_nonsecret') {
    return { decision: 'STOP', reasonCode: 'SCRATCH_EFFECT_NOT_BOUNDED' }
  }
  if (facts.cleanup !== 'verified') {
    return { decision: 'HOLD', reasonCode: 'CLEANUP_OR_SAFETY_UNVERIFIED' }
  }
  return { decision: 'ALLOW', reasonCode: 'EXACT_BOUNDED_SCRATCH_POLICY_MATCH' }
}

const result = (ruleId: PolicyRule['id'], passes: boolean, reason: string): RuleResult => ({
  ruleId,
  decision: passes ? 'ALLOW' : 'STOP',
  reasonCode: passes ? `${ruleId}_PASS` : reason,
})

const worstDecision = (results: readonly RuleResult[]): Decision => {
  if (results.some((entry) => entry.decision === 'ESCALATE')) return 'ESCALATE'
  if (results.some((entry) => entry.decision === 'STOP')) return 'STOP'
  if (results.some((entry) => entry.decision === 'HOLD')) return 'HOLD'
  return 'ALLOW'
}

export const evaluatePolicy = (policy: ValidatedPolicy, facts: PolicyFacts): PolicyEvaluation => {
  const untrackedSafe = facts.git.wip.untracked.every(({ path, owned }) => owned && exactAllowedUntracked(path))
  const ignoredSafe = facts.git.wip.ignored.every(({ path, owned }) => owned && withinIgnoredRoot(path))
  const hasEnvStatus = facts.git.env.statusEntry !== null
  const envSafe = !hasEnvStatus || (
    facts.git.env.statusEntry === '!! .env' &&
    facts.git.env.path === '.env' &&
    facts.git.env.regularFile &&
    !facts.git.env.symlink &&
    facts.git.env.canonicalPath &&
    facts.git.env.uidMatchesCurrent &&
    facts.git.env.hardLinkCount === 1 &&
    !facts.git.env.groupOrOtherWritable &&
    metadataMatches(facts.git.env.before, facts.git.env.after)
  )
  const scratch = scratchDecision(facts.scratch)
  const rules: readonly RuleResult[] = [
    result('HP-GIT-001',
      facts.git.origin.fetchUrls.length === 1 &&
        facts.git.origin.pushUrls.length === 1 &&
        facts.git.origin.fetchUrls[0] === 'https://github.com/bemoat/web-starter-v2.git' &&
        facts.git.origin.pushUrls[0] === 'https://github.com/bemoat/web-starter-v2.git',
      'CANONICAL_ORIGIN_MISMATCH'),
    result('HP-GIT-002',
      facts.git.worktree.count === 1 && facts.git.worktree.canonicalRoot && facts.git.worktree.canonicalCwd,
      'WORKTREE_IDENTITY_MISMATCH'),
    result('HP-GIT-003', untrackedSafe && ignoredSafe, 'UNOWNED_OR_UNEXPECTED_WIP'),
    result('HP-GIT-004', facts.git.lockCount === 0, 'GIT_LOCK_PRESENT'),
    result('HP-GIT-005', envSafe, 'ROOT_ENV_METADATA_UNSAFE'),
    { ruleId: 'HP-PRE-001', decision: scratch.decision, reasonCode: scratch.reasonCode },
  ]
  const classificationDecision = worstDecision(rules)
  let effectiveEffect: PolicyEvaluation['effectiveEffect']
  if (facts.scratch.operation !== 'write') {
    effectiveEffect = { decision: 'HOLD', reasonCode: 'NO_WRITE_EFFECT_TO_AUTHORIZE' }
  } else if (facts.scratch.bootstrapTrust !== 'verified') {
    effectiveEffect = { decision: 'HOLD', reasonCode: 'BOOTSTRAP_TRUST_MISSING' }
  } else if (facts.scratch.taskGrant !== 'authorized') {
    effectiveEffect = { decision: 'HOLD', reasonCode: 'FOUNDER_TASK_AUTHORITY_MISSING' }
  } else if (facts.scratch.hostPermission !== 'present') {
    effectiveEffect = { decision: 'HOLD', reasonCode: 'HOST_PERMISSION_MISSING' }
  } else if (classificationDecision !== 'ALLOW') {
    effectiveEffect = { decision: classificationDecision, reasonCode: 'POLICY_OR_SAFETY_DENIES_EFFECT' }
  } else {
    effectiveEffect = { decision: 'ALLOW', reasonCode: 'EVIDENCE_GATES_ALLOW_EFFECT' }
  }

  // The parameter is deliberately read so an evaluator cannot silently accept
  // an arbitrary shape or a forged plain object in place of a parsed instance.
  if (policy.rules.length !== registryRules.length) {
    return {
      rules,
      classification: { decision: 'STOP', reasonCode: 'INVALID_POLICY_INSTANCE' },
      effectiveEffect: { decision: 'STOP', reasonCode: 'INVALID_POLICY_INSTANCE' },
    }
  }

  return {
    rules,
    classification: {
      decision: classificationDecision,
      reasonCode: classificationDecision === 'ALLOW'
        ? scratch.reasonCode
        : rules.find((entry) => entry.decision === classificationDecision)?.reasonCode ?? 'POLICY_CLASSIFICATION_FAILED',
    },
    effectiveEffect,
  }
}
