import { describe, expect, it } from 'vitest'

import {
  evaluatePolicy,
  parseAndValidatePolicy,
  type PolicyFacts,
  type ScratchFacts,
} from '../../.agents/harness-policy'

const baseRules = [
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
    parameters: { worktree_count: 1, require_canonical_root: true, require_canonical_cwd: true },
  },
  {
    id: 'HP-GIT-003',
    predicate: 'preserved_wip',
    parameters: {
      allowed_untracked_exact: ['AGENTS.md', 'CLAUDE.md'],
      allowed_ignored_roots: [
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
      ],
    },
  },
  { id: 'HP-GIT-004', predicate: 'git_lock_boundary', parameters: { maximum_locks: 0 } },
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
]

const policyJson = (): string => JSON.stringify({ schema_version: 1, policy_version: '1.0.0', rules: baseRules })

const defaultScratch = (): ScratchFacts => ({
  operation: 'read_only',
  target: 'stdout',
  bootstrapTrust: 'unverified',
  taskGrant: 'unknown',
  hostPermission: 'unknown',
  root: 'missing',
  owner: 'unknown',
  artifact: 'none',
  pathSafety: 'safe',
  intent: 'unknown',
  cleanup: 'uncertain',
  safetyEvidence: 'safe',
  observedUnsafeHistory: false,
})

const defaultFacts = (): PolicyFacts => ({
  git: {
    origin: {
      fetchUrls: ['https://github.com/bemoat/web-starter-v2.git'],
      pushUrls: ['https://github.com/bemoat/web-starter-v2.git'],
    },
    worktree: { count: 1, canonicalRoot: true, canonicalCwd: true },
    wip: { untracked: [], ignored: [] },
    lockCount: 0,
    env: {
      statusEntry: null,
      path: '.env',
      regularFile: false,
      symlink: false,
      canonicalPath: false,
      uidMatchesCurrent: false,
      hardLinkCount: 0,
      groupOrOtherWritable: false,
      before: {
        device: '0', inode: '0', size: '0', mtime_ns: '0', ctime_ns: '0', uid: '0', gid: '0', links: '0', mode: '0',
      },
      after: {
        device: '0', inode: '0', size: '0', mtime_ns: '0', ctime_ns: '0', uid: '0', gid: '0', links: '0', mode: '0',
      },
    },
  },
  scratch: defaultScratch(),
})

describe('harness policy parser and evaluator', () => {
  it('accepts the six fixed rules and harmless whitespace or key-order changes', () => {
    const policy = parseAndValidatePolicy(policyJson())
    const reordered = JSON.stringify({ policy_version: '1.0.0', rules: baseRules, schema_version: 1 }, null, 2)
    expect(parseAndValidatePolicy(reordered).rules.map(({ id }) => id)).toEqual(policy.rules.map(({ id }) => id))
    expect(policy.rules).toHaveLength(6)
    expect(policy.rules.map(({ id }) => id).sort()).toEqual([
      'HP-GIT-001',
      'HP-GIT-002',
      'HP-GIT-003',
      'HP-GIT-004',
      'HP-GIT-005',
      'HP-PRE-001',
    ])
  })

  it('refuses malformed JSON, duplicate decoded keys, duplicate rules, unknown keys, and unsupported versions', () => {
    const duplicateTopLevel = '{"schema_version":1,"schema_\\u0076ersion":1,"policy_version":"1.0.0","rules":[]}'
    const duplicateNested = '{"schema_version":1,"policy_version":"1.0.0","rules":[],"x":{"a":1,"\\u0061":2}}'
    const duplicateRule = JSON.stringify({ schema_version: 1, policy_version: '1.0.0', rules: [...baseRules.slice(0, 5), baseRules[0]] })
    const unknownField = JSON.stringify({ schema_version: 1, policy_version: '1.0.0', rules: baseRules, task_grant: true })
    const unknownRuleField = JSON.stringify({
      schema_version: 1,
      policy_version: '1.0.0',
      rules: [{ ...baseRules[0], parameters: { ...baseRules[0].parameters, extra: true } }, ...baseRules.slice(1)],
    })
    const unsupportedVersion = JSON.stringify({ schema_version: 2, policy_version: '1.0.0', rules: baseRules })
    const wrongType = JSON.stringify({ schema_version: '1', policy_version: '1.0.0', rules: baseRules })
    const changedRuleId = JSON.stringify({
      schema_version: 1,
      policy_version: '1.0.0',
      rules: [{ ...baseRules[0], id: 'HP-GIT-099' }, ...baseRules.slice(1)],
    })
    const changedSemanticValue = JSON.stringify({
      schema_version: 1,
      policy_version: '1.0.0',
      rules: [
        { ...baseRules[0], parameters: { ...baseRules[0].parameters, canonical_url: 'https://example.invalid/repo.git' } },
        ...baseRules.slice(1),
      ],
    })

    for (const invalid of [
      '{',
      duplicateTopLevel,
      duplicateNested,
      duplicateRule,
      unknownField,
      unknownRuleField,
      unsupportedVersion,
      wrongType,
      changedRuleId,
      changedSemanticValue,
    ]) {
      expect(() => parseAndValidatePolicy(invalid)).toThrow(/^STOP:/)
    }
  })

  it('accepts only clean injected Git predicates and rejects unsafe facts', () => {
    const policy = parseAndValidatePolicy(policyJson())
    const facts = defaultFacts()
    const accepted = evaluatePolicy(policy, facts)
    expect(accepted.rules.map(({ decision }) => decision)).toEqual(Array(6).fill('ALLOW'))

    const envMetadata = {
      device: '12', inode: '34', size: '56', mtime_ns: '78', ctime_ns: '90', uid: '501', gid: '20', links: '1', mode: '100600',
    }
    const acceptedPreservedFiles = evaluatePolicy(policy, {
      ...facts,
      git: {
        ...facts.git,
        wip: {
          untracked: [{ path: 'AGENTS.md', owned: true }],
          ignored: [{ path: '.next/cache', owned: true }],
        },
        env: {
          statusEntry: '!! .env',
          path: '.env',
          regularFile: true,
          symlink: false,
          canonicalPath: true,
          uidMatchesCurrent: true,
          hardLinkCount: 1,
          groupOrOtherWritable: false,
          before: envMetadata,
          after: envMetadata,
        },
      },
    })
    expect(acceptedPreservedFiles.rules.map(({ decision }) => decision)).toEqual(Array(6).fill('ALLOW'))

    const rejected = evaluatePolicy(policy, {
      ...facts,
      git: {
        ...facts.git,
        origin: { fetchUrls: ['https://example.invalid/repo.git'], pushUrls: ['https://example.invalid/repo.git'] },
        worktree: { count: 2, canonicalRoot: true, canonicalCwd: false },
        wip: { untracked: [{ path: 'local.txt', owned: false }], ignored: [{ path: 'outside/cache', owned: true }] },
        lockCount: 1,
        env: { ...facts.git.env, statusEntry: '?? .env', regularFile: true, symlink: true },
      },
    })
    expect(rejected.rules.map(({ decision }) => decision)).toEqual(['STOP', 'STOP', 'STOP', 'STOP', 'STOP', 'ALLOW'])
  })

  it('classifies scratch plans by authority, Host, owner, path, contents, and cleanup evidence', () => {
    const policy = parseAndValidatePolicy(policyJson())
    const safeRead = evaluatePolicy(policy, defaultFacts())
    expect(safeRead.classification).toEqual({ decision: 'ALLOW', reasonCode: 'READ_ONLY_NO_SCRATCH_EFFECT' })
    expect(safeRead.effectiveEffect.decision).toBe('HOLD')

    const exactWrite: ScratchFacts = {
      operation: 'write',
      target: 'scratch',
      bootstrapTrust: 'verified',
      taskGrant: 'authorized',
      hostPermission: 'present',
      root: 'private_canonical',
      owner: 'task',
      artifact: 'bounded_nonsecret',
      pathSafety: 'safe',
      intent: 'bounded',
      cleanup: 'verified',
      safetyEvidence: 'safe',
      observedUnsafeHistory: false,
    }
    const allowed = evaluatePolicy(policy, { ...defaultFacts(), scratch: exactWrite })
    expect(allowed.classification.decision).toBe('ALLOW')
    expect(allowed.effectiveEffect.decision).toBe('ALLOW')

    const expected: readonly [ScratchFacts, string][] = [
      [{ ...exactWrite, taskGrant: 'unauthorized' }, 'STOP'],
      [{ ...exactWrite, taskGrant: 'unauthorized', owner: 'unknown' }, 'STOP'],
      [{ ...exactWrite, taskGrant: 'unknown', hostPermission: 'unknown', owner: 'unknown' }, 'HOLD'],
      [{ ...exactWrite, root: 'outside', hostPermission: 'unknown', owner: 'unknown' }, 'STOP'],
      [{ ...exactWrite, cleanup: 'residual', hostPermission: 'absent', owner: 'unknown' }, 'STOP'],
      [{ ...exactWrite, owner: 'foreign' }, 'STOP'],
      [{ ...exactWrite, pathSafety: 'symlink' }, 'STOP'],
      [{ ...exactWrite, pathSafety: 'traversal' }, 'STOP'],
      [{ ...exactWrite, pathSafety: 'overwrite' }, 'STOP'],
      [{ ...exactWrite, cleanup: 'uncertain' }, 'HOLD'],
      [{ ...exactWrite, cleanup: 'residual' }, 'STOP'],
      [{ ...exactWrite, artifact: 'secret' }, 'ESCALATE'],
      [{ ...exactWrite, observedUnsafeHistory: true, cleanup: 'verified' }, 'STOP'],
    ]
    for (const [scratch, decision] of expected) {
      expect(evaluatePolicy(policy, { ...defaultFacts(), scratch }).classification.decision).toBe(decision)
    }

    const protectedDataAfterUnsafeHistory = evaluatePolicy(policy, {
      ...defaultFacts(),
      scratch: { ...exactWrite, artifact: 'secret', observedUnsafeHistory: true },
    })
    expect(protectedDataAfterUnsafeHistory.classification.decision).toBe('ESCALATE')
  })

  it('does not let policy ALLOW authorize a write without exact Founder authority and Host permission', () => {
    const policy = parseAndValidatePolicy(policyJson())
    const scratch: ScratchFacts = {
      operation: 'write',
      target: 'scratch',
      bootstrapTrust: 'verified',
      taskGrant: 'unknown',
      hostPermission: 'unknown',
      root: 'private_canonical',
      owner: 'task',
      artifact: 'bounded_nonsecret',
      pathSafety: 'safe',
      intent: 'bounded',
      cleanup: 'verified',
      safetyEvidence: 'safe',
      observedUnsafeHistory: false,
    }
    const evaluation = evaluatePolicy(policy, { ...defaultFacts(), scratch })
    expect(evaluation.classification.decision).toBe('HOLD')
    expect(evaluation.effectiveEffect).toEqual({ decision: 'HOLD', reasonCode: 'FOUNDER_TASK_AUTHORITY_MISSING' })
  })
})
