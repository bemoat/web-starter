import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import committedRegistry from '../../.agents/harness-policy.json'
import {
  evaluatePolicy,
  parseAndValidatePolicy,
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

describe('harness policy parser and evaluator', () => {
  it('parses the committed Registry and keeps behavior across whitespace and key-order refactors', () => {
    const source = policyText()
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
    expect(parseAndValidatePolicy(` \n${source}\n `).rules.map(({ id }) => id)).toEqual(policy.rules.map(({ id }) => id))
  })

  it('refuses otherwise-valid duplicate keys, duplicate rules, and malformed or changed policy data', () => {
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

    for (const invalid of [
      '{',
      duplicateTopLevel,
      duplicateNested,
      duplicateRule,
      unknownRuleField,
      unknownField,
      unsupportedVersion,
      wrongType,
      JSON.stringify({ schema_version: 1 }),
      changedRuleId,
      changedSemanticValue,
    ]) {
      expect(() => parseAndValidatePolicy(invalid)).toThrow(/^STOP:/)
    }
  })

  it('returns immutable authenticated parsed data and rejects a forged policy instance', () => {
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
  })

  it('evaluates the Registry predicates against injected facts', () => {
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

  it('preserves severity when missing authority or Host evidence would otherwise mask a refusal', () => {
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
  })

  it('classifies safe reads and bounded scratch plans from the supplied facts', () => {
    const policy = parseAndValidatePolicy(policyText())
    const readOnly = evaluatePolicy(policy, defaultFacts())
    expect(readOnly.classification).toEqual({ decision: 'ALLOW', reasonCode: 'READ_ONLY_NO_SCRATCH_EFFECT' })
    expect(readOnly.effectiveEffect.decision).toBe('HOLD')

    const allowed = evaluatePolicy(policy, { ...defaultFacts(), scratch: authorizedWrite() })
    expect(allowed.classification.decision).toBe('ALLOW')
    expect(allowed.effectiveEffect.decision).toBe('ALLOW')

    const expected: readonly [ScratchFacts, string][] = [
      [authorizedWrite({ taskGrant: 'unauthorized' }), 'STOP'],
      [authorizedWrite({ taskGrant: 'unauthorized', owner: 'unknown' }), 'STOP'],
      [authorizedWrite({ taskGrant: 'unknown', hostPermission: 'unknown', owner: 'unknown' }), 'HOLD'],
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
