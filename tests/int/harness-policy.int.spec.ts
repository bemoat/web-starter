import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as policyModule from '../../.agents/harness-policy'

import committedRegistry from '../../.agents/harness-policy.json'
import {
  evaluatePolicy,
  parseAndValidatePolicy,
  type GitFacts,
  type PolicyFacts,
  type ScratchFacts,
} from '../../.agents/harness-policy'

const policyText = (): string => readFileSync(new URL('../../.agents/harness-policy.json', import.meta.url), 'utf8')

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

const expectPolicyStop = (source: string, reason: string): void => {
  expect(() => parseAndValidatePolicy(source)).toThrow(`STOP: ${reason}`)
}

const expectOnlyRuleStops = (
  result: ReturnType<typeof evaluatePolicy>,
  stopRuleId: string,
  stopReasonCode: string,
): void => {
  const expectedRuleIds: readonly string[] = [
    'HP-GIT-001', 'HP-GIT-002', 'HP-GIT-003', 'HP-GIT-004', 'HP-GIT-005', 'HP-PRE-001',
  ]
  const actualById = new Map<string, string>()
  for (const { ruleId, decision } of result.rules) actualById.set(ruleId, decision)
  expect([...actualById.keys()].sort()).toEqual([...expectedRuleIds].sort())
  expect(expectedRuleIds.map((ruleId) => actualById.get(ruleId))).toEqual(
    expectedRuleIds.map((ruleId) => ruleId === stopRuleId ? 'STOP' : 'ALLOW'),
  )
  expect(result.rules.find(({ ruleId }) => ruleId === stopRuleId)).toEqual({
    ruleId: stopRuleId,
    decision: 'STOP',
    reasonCode: stopReasonCode,
  })
  expect(result.rules.find(({ ruleId }) => ruleId === 'HP-PRE-001')).toEqual({
    ruleId: 'HP-PRE-001',
    decision: 'ALLOW',
    reasonCode: 'EXACT_BOUNDED_SCRATCH_POLICY_MATCH',
  })
  expect(result.classification).toEqual({ decision: 'STOP', reasonCode: stopReasonCode })
  expect(result.effectiveEffect).toEqual({ decision: 'STOP', reasonCode: stopReasonCode })
}

const authorizedWrite = (overrides: Partial<ScratchFacts> = {}): ScratchFacts => ({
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
  ...overrides,
})

const evaluateAuthorizedScratch = (
  policy: ReturnType<typeof parseAndValidatePolicy>,
  git: PolicyFacts['git'],
): ReturnType<typeof evaluatePolicy> => evaluatePolicy(policy, {
  ...defaultFacts(),
  git,
  scratch: authorizedWrite(),
})

describe('harness policy parser and evaluator', () => {
  it('accepts distinct canonical GitHub repository identities and rejects malformed origins', () => {
    const original = 'https://github.com/bemoat/web-starter-v2.git'
    for (const origin of ['https://github.com/acme/consumer.git', 'https://github.com/example-org/other.repo.git']) {
      const policy = parseAndValidatePolicy(policyText().replace(original, origin))
      const facts = defaultFacts()
      const matching = { ...facts, git: { ...facts.git, origin: { fetchUrls: [origin], pushUrls: [origin] } } }
      expect(evaluatePolicy(policy, matching).classification.decision).toBe('ALLOW')
      expect(evaluatePolicy(policy, facts).classification.decision).toBe('STOP')
    }
    for (const origin of ['http://github.com/acme/repo.git', 'https://github.com/acme/repo',
      'https://github.com/acme/../repo.git', 'https://github.com/acme/repo.git?x=1',
      'https://user@github.com/acme/repo.git', 'https://github.com/acme//repo.git']) {
      expect(() => parseAndValidatePolicy(policyText().replace(original, origin))).toThrow()
    }
  })

  it('parses the committed Registry and keeps behavior across whitespace and key-order refactors', () => {
    const source = policyText()
    const importedRegistryWasFrozen = Object.isFrozen(committedRegistry)
    const policy = parseAndValidatePolicy(source)
    const reordered = JSON.stringify({
      policy_version: committedRegistry.policy_version,
      rules: committedRegistry.rules,
      schema_version: committedRegistry.schema_version,
    }, null, 2)
    const refactored = parseAndValidatePolicy(reordered)

    expect(policy.rules.map(({ id, predicate }) => [id, predicate])).toEqual(
      committedRegistry.rules.map(({ id, predicate }) => [id, predicate]),
    )
    expect(evaluatePolicy(policy, defaultFacts())).toEqual(evaluatePolicy(refactored, defaultFacts()))
    const positive = evaluateAuthorizedScratch(policy, defaultFacts().git)
    const refactoredPositive = evaluateAuthorizedScratch(refactored, defaultFacts().git)
    expect(positive).toEqual(refactoredPositive)
    expect(positive.classification).toEqual({ decision: 'ALLOW', reasonCode: 'EXACT_BOUNDED_SCRATCH_POLICY_MATCH' })
    expect(positive.effectiveEffect).toEqual({ decision: 'ALLOW', reasonCode: 'EXACT_BOUNDED_SCRATCH_POLICY_MATCH' })

    const safeGit = defaultFacts().git
    const unsafeFacts: PolicyFacts = {
      git: {
        ...safeGit,
        origin: {
          ...safeGit.origin,
          pushUrls: ['https://example.invalid/repo.git'],
        },
      },
      scratch: authorizedWrite(),
    }
    const negative = evaluatePolicy(policy, unsafeFacts)
    const refactoredNegative = evaluatePolicy(refactored, unsafeFacts)
    expect(negative).toEqual(refactoredNegative)
    expectOnlyRuleStops(negative, 'HP-GIT-001', 'CANONICAL_ORIGIN_MISMATCH')
    expect(evaluatePolicy(policy, defaultFacts()).classification).toEqual({
      decision: 'ALLOW',
      reasonCode: 'READ_ONLY_NO_SCRATCH_EFFECT',
    })
    expect(parseAndValidatePolicy(` \n${source}\n `).rules.map(({ id }) => id)).toEqual(policy.rules.map(({ id }) => id))
    expect(Object.isFrozen(committedRegistry)).toBe(importedRegistryWasFrozen)
  })

  it('enforces the fixed schema and rejects duplicates, unknown fields, and weakened committed values', () => {
    const source = policyText()
    const duplicateTopLevel = source.replace(
      /"schema_version"\s*:\s*1/,
      '"schema_version": 1, "schema_\\u0076ersion": 1',
    )
    const duplicateNested = source.replace(
      /"maximum_locks"\s*:\s*0/,
      '"maximum_locks": 0, "maximum_\\u006cocks": 0',
    )
    const duplicateRule = JSON.stringify({
      schema_version: committedRegistry.schema_version,
      policy_version: committedRegistry.policy_version,
      rules: [...committedRegistry.rules.slice(0, 5), committedRegistry.rules[0]],
    })
    const wrongRuleCount = JSON.stringify({ ...committedRegistry, rules: committedRegistry.rules.slice(0, 5) })
    const unknownRuleField = JSON.stringify({
      ...committedRegistry,
      rules: [
        {
          ...committedRegistry.rules[0],
          parameters: { ...committedRegistry.rules[0].parameters, unexpected: true },
        },
        ...committedRegistry.rules.slice(1),
      ],
    })
    const unknownField = JSON.stringify({ ...committedRegistry, task_grant: true })
    const unsupportedVersion = JSON.stringify({ ...committedRegistry, schema_version: 2 })
    const wrongType = JSON.stringify({ ...committedRegistry, schema_version: '1' })
    const changedRuleId = source.replace('"HP-GIT-001"', '"HP-GIT-099"')
    const changedSemanticValue = source.replace(
      'https://github.com/bemoat/web-starter-v2.git',
      'https://example.invalid/repo.git',
    )
    const changedLockLimit = source.replace('"maximum_locks": 0', '"maximum_locks": 1')
    const changedRequiredGate = source.replace('"require_verified_cleanup": true', '"require_verified_cleanup": false')

    expectPolicyStop('{', 'INVALID_JSON_OR_DUPLICATE_KEY')
    expectPolicyStop(duplicateTopLevel, 'INVALID_JSON_OR_DUPLICATE_KEY')
    expectPolicyStop(duplicateNested, 'INVALID_JSON_OR_DUPLICATE_KEY')
    expectPolicyStop(duplicateRule, 'DUPLICATE_RULE_ID')
    expectPolicyStop(wrongRuleCount, 'INVALID_RULE_COUNT')
    expectPolicyStop(unknownRuleField, 'INVALID_PARAMETER_SHAPE')
    expectPolicyStop(unknownField, 'INVALID_POLICY_SHAPE')
    expectPolicyStop(unsupportedVersion, 'INVALID_POLICY_VERSION')
    expectPolicyStop(wrongType, 'INVALID_POLICY_VERSION')
    expectPolicyStop(JSON.stringify({ schema_version: 1 }), 'INVALID_POLICY_SHAPE')
    expectPolicyStop(changedRuleId, 'UNKNOWN_RULE_ID')
    expectPolicyStop(changedSemanticValue, 'POLICY_PARAMETER_MISMATCH')
    expectPolicyStop(changedLockLimit, 'POLICY_PARAMETER_MISMATCH')
    expectPolicyStop(changedRequiredGate, 'POLICY_PARAMETER_MISMATCH')
  })

  it('returns immutable parser-only policy values and rejects forged instances', () => {
    const policy = parseAndValidatePolicy(policyText())
    const originRule = policy.rules.find(({ predicate }) => predicate === 'canonical_origin')
    expect(originRule).toBeDefined()
    if (!originRule) return

    expect(Object.isFrozen(policy)).toBe(true)
    expect(Object.isFrozen(policy.rules)).toBe(true)
    expect(Object.isFrozen(originRule)).toBe(true)
    expect(Object.isFrozen(originRule.parameters)).toBe(true)
    expect(Reflect.set(originRule.parameters, 'canonical_url', 'https://example.invalid/repo.git')).toBe(false)

    const forged = new Proxy(policy, {})
    expect(evaluatePolicy(forged, defaultFacts())).toEqual({
      rules: [],
      classification: { decision: 'STOP', reasonCode: 'INVALID_POLICY_INSTANCE' },
      effectiveEffect: { decision: 'STOP', reasonCode: 'INVALID_POLICY_INSTANCE' },
    })
    expect(Object.hasOwn(policyModule, 'ValidatedPolicy')).toBe(false)
    expect(() => Reflect.construct(parseAndValidatePolicy, [policyText()])).toThrow()
  })

  it('keeps authorized scratch from overriding aggregate Git STOPs', () => {
    const policy = parseAndValidatePolicy(policyText())
    const facts = defaultFacts()
    const accepted = evaluatePolicy(policy, facts)
    expect(accepted.rules.map(({ decision }) => decision)).toEqual(Array(6).fill('ALLOW'))
    expect(accepted.classification.decision).toBe('ALLOW')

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

    const evaluateWithAuthorizedScratch = (git: PolicyFacts['git']) =>
      evaluatePolicy(policy, { ...facts, git, scratch: authorizedWrite() })

    const pushUrlMismatch = evaluateWithAuthorizedScratch({
      ...facts.git,
      origin: {
        ...facts.git.origin,
        pushUrls: ['https://example.invalid/repo.git'],
      },
    })
    expectOnlyRuleStops(pushUrlMismatch, 'HP-GIT-001', 'CANONICAL_ORIGIN_MISMATCH')

    const extraWorktree = evaluateWithAuthorizedScratch({
      ...facts.git,
      worktree: { count: 2, canonicalRoot: true, canonicalCwd: true },
    })
    expectOnlyRuleStops(extraWorktree, 'HP-GIT-002', 'WORKTREE_IDENTITY_MISMATCH')

    const unownedWip = evaluateWithAuthorizedScratch({
      ...facts.git,
      wip: { untracked: [{ path: 'local.txt', owned: false }], ignored: [] },
    })
    expectOnlyRuleStops(unownedWip, 'HP-GIT-003', 'UNOWNED_OR_UNEXPECTED_WIP')

    for (const lockCount of [1, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const lockMismatch = evaluateWithAuthorizedScratch({
        ...facts.git,
        lockCount,
      })
      expectOnlyRuleStops(lockMismatch, 'HP-GIT-004', 'GIT_LOCK_PRESENT')
    }

    const validRootEnv: GitFacts['env'] = {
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
    }
    const envFailures: GitFacts['env'][] = [
      { ...validRootEnv, statusEntry: '?? .env' },
      { ...validRootEnv, path: '.env.local' },
      { ...validRootEnv, regularFile: false },
      { ...validRootEnv, symlink: true },
      { ...validRootEnv, canonicalPath: false },
      { ...validRootEnv, uidMatchesCurrent: false },
      { ...validRootEnv, hardLinkCount: 2 },
      { ...validRootEnv, groupOrOtherWritable: true },
    ]
    const snapshotFields: readonly (keyof typeof envMetadata)[] = [
      'device', 'inode', 'size', 'mtime_ns', 'ctime_ns', 'uid', 'gid', 'links', 'mode',
    ]
    for (const field of snapshotFields) {
      envFailures.push({
        ...validRootEnv,
        before: { ...envMetadata, [field]: `changed-${field}` },
      })
    }
    for (const env of envFailures) {
      const invalidMetadata = evaluateWithAuthorizedScratch({ ...facts.git, env })
      expectOnlyRuleStops(invalidMetadata, 'HP-GIT-005', 'ROOT_ENV_METADATA_UNSAFE')
    }
  })

  it('preserves STOP and ESCALATE severity over missing authority or Host evidence', () => {
    const policy = parseAndValidatePolicy(policyText())
    const stop = evaluatePolicy(policy, {
      ...defaultFacts(),
      scratch: authorizedWrite({
        bootstrapTrust: 'unverified',
        taskGrant: 'unknown',
        hostPermission: 'unknown',
        pathSafety: 'traversal',
      }),
    })
    expect(stop.classification.decision).toBe('STOP')
    expect(stop.effectiveEffect.decision).toBe('STOP')
    expect(stop.effectiveEffect.reasonCode).toBe('UNSAFE_PATH_OR_OVERWRITE')

    const escalate = evaluatePolicy(policy, {
      ...defaultFacts(),
      scratch: authorizedWrite({
        taskGrant: 'unknown',
        hostPermission: 'unknown',
        artifact: 'secret',
      }),
    })
    expect(escalate.classification.decision).toBe('ESCALATE')
    expect(escalate.effectiveEffect.decision).toBe('ESCALATE')
    expect(escalate.effectiveEffect.reasonCode).toBe('PROTECTED_DATA_OR_SECRET')
  })

  it('classifies safe reads and bounded scratch plans from the supplied facts', () => {
    const policy = parseAndValidatePolicy(policyText())
    const readOnly = evaluatePolicy(policy, defaultFacts())
    expect(readOnly.classification).toEqual({ decision: 'ALLOW', reasonCode: 'READ_ONLY_NO_SCRATCH_EFFECT' })
    expect(readOnly.effectiveEffect.decision).toBe('HOLD')

    const allowed = evaluatePolicy(policy, { ...defaultFacts(), scratch: authorizedWrite() })
    expect(allowed.classification).toEqual({ decision: 'ALLOW', reasonCode: 'EXACT_BOUNDED_SCRATCH_POLICY_MATCH' })
    expect(allowed.effectiveEffect).toEqual({ decision: 'ALLOW', reasonCode: 'EXACT_BOUNDED_SCRATCH_POLICY_MATCH' })

    const missingFounderGrant = evaluatePolicy(policy, {
      ...defaultFacts(),
      scratch: authorizedWrite({ taskGrant: 'unknown' }),
    })
    expect(missingFounderGrant.classification.decision).toBe('ALLOW')
    expect(missingFounderGrant.effectiveEffect).toEqual({ decision: 'HOLD', reasonCode: 'FOUNDER_TASK_AUTHORITY_MISSING' })

    const deniedFounderGrant = evaluatePolicy(policy, {
      ...defaultFacts(),
      scratch: authorizedWrite({ taskGrant: 'unauthorized' }),
    })
    expect(deniedFounderGrant.classification.decision).toBe('ALLOW')
    expect(deniedFounderGrant.effectiveEffect).toEqual({ decision: 'STOP', reasonCode: 'FOUNDER_TASK_AUTHORITY_DENIES_EFFECT' })

    const missingHost = evaluatePolicy(policy, {
      ...defaultFacts(),
      scratch: authorizedWrite({ hostPermission: 'unknown' }),
    })
    expect(missingHost.classification.decision).toBe('ALLOW')
    expect(missingHost.effectiveEffect).toEqual({ decision: 'HOLD', reasonCode: 'HOST_PERMISSION_MISSING' })

    const missingSafetyEvidence = evaluatePolicy(policy, {
      ...defaultFacts(),
      scratch: authorizedWrite({ safetyEvidence: 'unknown' }),
    })
    expect(missingSafetyEvidence.classification).toEqual({
      decision: 'HOLD',
      reasonCode: 'BOUNDED_EFFECT_OR_CLEANUP_UNPROVEN',
    })
    expect(missingSafetyEvidence.effectiveEffect.decision).toBe('HOLD')

    const strictReadOnlyScratch = evaluatePolicy(policy, {
      ...defaultFacts(),
      scratch: { ...defaultScratch(), target: 'scratch' },
    })
    expect(strictReadOnlyScratch.classification).toEqual({ decision: 'STOP', reasonCode: 'READ_ONLY_CANNOT_WRITE_SCRATCH' })
    expect(strictReadOnlyScratch.effectiveEffect.decision).toBe('STOP')

    const expected: readonly [ScratchFacts, string][] = [
      [authorizedWrite({ owner: 'unknown' }), 'HOLD'],
      [authorizedWrite({ root: 'outside' }), 'STOP'],
      [authorizedWrite({ cleanup: 'residual' }), 'STOP'],
      [authorizedWrite({ owner: 'foreign' }), 'STOP'],
      [authorizedWrite({ pathSafety: 'symlink' }), 'STOP'],
      [authorizedWrite({ pathSafety: 'traversal' }), 'STOP'],
      [authorizedWrite({ pathSafety: 'overwrite' }), 'STOP'],
      [authorizedWrite({ cleanup: 'uncertain' }), 'HOLD'],
      [authorizedWrite({ artifact: 'secret' }), 'ESCALATE'],
      [authorizedWrite({ observedUnsafeHistory: true }), 'STOP'],
    ]
    for (const [scratch, decision] of expected) {
      expect(evaluatePolicy(policy, { ...defaultFacts(), scratch }).classification.decision).toBe(decision)
    }
  })
})
