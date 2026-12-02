import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  chmodSync,
  existsSync,
  lstatSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  renameSync,
  rmdirSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, relative, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  assertGitFlowAdmission as assertAdmissionWithPolicy,
  assertPolicyBlobProvenance,
  loadRecoveryPolicy,
  parsePublishProof as parseProofWithPolicy,
  parseRecoveryProof,
  readVerifiedPolicyBlob,
  readGitFlowAdmissionState as readStateWithPolicy,
  runGitFlowAdmissionInput as runInputWithPolicy,
} from '../../.agents/skills/git-delivery/scripts/admission'

const parsePublishProof = (source: string, action: 'publish' | 'push', kind: Parameters<typeof parseProofWithPolicy>[2]) =>
  parseProofWithPolicy(source, action, kind, loadRecoveryPolicy())
const readGitFlowAdmissionState = (
  cwd: string, action: Parameters<typeof readStateWithPolicy>[1], kind: Parameters<typeof readStateWithPolicy>[2],
  options: Omit<Parameters<typeof readStateWithPolicy>[3], 'policy' | 'baseRef'> = {},
) => readStateWithPolicy(cwd, action, kind, { ...options, policy: loadRecoveryPolicy(), baseRef: kind === 'hotfix' || (kind === 'release' && action !== 'start') ? 'refs/heads/main' : 'refs/heads/dev' })
const assertGitFlowAdmission = (
  action: Parameters<typeof assertAdmissionWithPolicy>[0], kind: Parameters<typeof assertAdmissionWithPolicy>[1],
  cwd: string, proof?: Parameters<typeof assertAdmissionWithPolicy>[5], dependencies?: Parameters<typeof assertAdmissionWithPolicy>[6],
) => assertAdmissionWithPolicy(action, kind, cwd, loadRecoveryPolicy(), kind === 'hotfix' || (kind === 'release' && action !== 'start') ? 'refs/heads/main' : 'refs/heads/dev', proof, dependencies)
const runGitFlowAdmissionInput = (
  action: Parameters<typeof runInputWithPolicy>[0], kind: Parameters<typeof runInputWithPolicy>[1],
  cwd: string, proof?: string, dependencies?: Parameters<typeof runInputWithPolicy>[6],
) => runInputWithPolicy(action, kind, cwd, loadRecoveryPolicy(), kind === 'hotfix' || (kind === 'release' && action !== 'start') ? 'refs/heads/main' : 'refs/heads/dev', proof, dependencies)

const skillPath = resolve('.agents/skills/git-delivery/SKILL.md')
const admissionGuardPath = resolve('.agents/skills/git-delivery/scripts/admission.ts')
const probePath = '.agents/skills/git-delivery/scripts/git-probe.ts'
const workflowPath = resolve('.github/workflows/ci.yml')
const deliveryPath = resolve('docs/engineering/executor/delivery.md')
const vitestConfigPath = resolve('vitest.config.mts')
const vitestSetupPath = resolve('vitest.setup.ts')
const dotenvOverrideKeys = [
  'DOTENV_CONFIG_PATH',
  'DOTENV_CONFIG_ENCODING',
  'DOTENV_CONFIG_DEBUG',
  'DOTENV_CONFIG_OVERRIDE',
  'DOTENV_CONFIG_PROCESS_ENV',
  'DOTENV_CONFIG_PROCESSENV',
  'DOTENV_CONFIG_QUIET',
  'DOTENV_CONFIG_DOTENV_KEY',
  'dotenv_config_path',
  'dotenv_config_encoding',
  'dotenv_config_debug',
  'dotenv_config_override',
  'dotenv_config_process_env',
  'dotenv_config_processenv',
  'dotenv_config_quiet',
  'dotenv_config_DOTENV_KEY',
  'DOTENV_KEY',
]

const nativeGitFlowPath = process.env.GIT_FLOW_BIN?.trim()
const nativeGitFlowVersion = nativeGitFlowPath
  ? execFileSync(nativeGitFlowPath, ['version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  : ''
const hasPinnedNativeGitFlow = nativeGitFlowVersion.trim() === '2.1.0 (git-flow-next)'

const runGit = (cwd: string, args: string[]) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })

const runGitFlow = (cwd: string, args: string[], rewriteOriginTo?: string) => {
  if (!nativeGitFlowPath)
    throw new Error('GIT_FLOW_BIN must point to the pinned git-flow-next binary')
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_OPTIONAL_LOCKS: '0' }
  if (rewriteOriginTo) {
    env.GIT_CONFIG_COUNT = '1'
    env.GIT_CONFIG_KEY_0 = `url.${rewriteOriginTo}.insteadOf`
    env.GIT_CONFIG_VALUE_0 = 'https://github.com/bemoat/web-starter-v2.git'
  }
  return execFileSync(nativeGitFlowPath, args, {
    cwd,
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

const configureIdentity = (cwd: string) => {
  runGit(cwd, ['config', 'user.name', 'Git Flow fixture'])
  runGit(cwd, ['config', 'user.email', 'git-flow-fixture@example.invalid'])
}

const configureOriginRewrite = (cwd: string, remote: string) =>
  runGit(cwd, ['config', `url.${remote}.insteadOf`, 'https://github.com/bemoat/web-starter-v2.git'])

const fixtureTransport = (cwd: string, remote: string) => ({
  readRemoteRef: (canonicalOrigin: string, ref: string) => {
    if (canonicalOrigin !== 'https://github.com/bemoat/web-starter-v2.git') {
      throw new Error('fixture transport received a noncanonical origin')
    }
    const result = runGit(cwd, ['ls-remote', '--heads', remote, ref]).trim()
    if (!result) return null
    const rows = result.split(/\r?\n/)
    if (rows.length !== 1) throw new Error(`fixture remote ref read was ambiguous: ${ref}`)
    const [sha, returnedRef] = rows[0].split(/\s+/)
    if (
      typeof sha !== 'string' ||
      returnedRef !== ref ||
      !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(sha)
    ) {
      throw new Error(`fixture remote ref read was invalid: ${ref}`)
    }
    return sha
  },
})

const readFixtureRemoteRefs = (_cwd: string, remote: string) => {
  const output = runGit(remote, ['for-each-ref', '--format=%(objectname) %(refname)']).trim()
  if (!output) return new Map<string, string>()
  const refs = new Map<string, string>()
  for (const line of output.split(/\r?\n/)) {
    const [sha, ref] = line.split(/\s+/)
    if (!sha || !ref) throw new Error('fixture remote ref snapshot was invalid')
    refs.set(ref, sha)
  }
  return refs
}

const fixturePrefix = 'web-starter-v2-git-flow-'
const ownedFixtureRoots = new Map<string, Readonly<{ device: bigint; inode: bigint }>>()

const createFixtureRoot = () => {
  const parent = realpathSync(tmpdir())
  const fixtureRoot = mkdtempSync(join(parent, fixturePrefix))
  const metadata = lstatSync(fixtureRoot, { bigint: true })
  ownedFixtureRoots.set(fixtureRoot, { device: metadata.dev, inode: metadata.ino })
  if (
    !metadata.isDirectory() ||
    metadata.isSymbolicLink() ||
    dirname(fixtureRoot) !== parent ||
    !fixtureRoot.startsWith(join(parent, fixturePrefix)) ||
    realpathSync(fixtureRoot) !== fixtureRoot
  ) {
    const identityFailure = new Error('fixture root identity is not canonical')
    try {
      removeOwnedFixtureRoot(fixtureRoot)
    } catch (cleanupError) {
      throw new AggregateError(
        [identityFailure, cleanupError],
        'fixture root failed identity and safe cleanup checks',
      )
    }
    throw identityFailure
  }
  return fixtureRoot
}

const removeOwnedFixtureRoot = (fixtureRoot: string) => {
  const expectedIdentity = ownedFixtureRoots.get(fixtureRoot)
  if (!expectedIdentity) throw new Error('fixture cleanup refused an unowned root')

  const metadata = lstatSync(fixtureRoot, { bigint: true })
  const parent = realpathSync(tmpdir())
  if (
    !metadata.isDirectory() ||
    metadata.isSymbolicLink() ||
    metadata.dev !== expectedIdentity.device ||
    metadata.ino !== expectedIdentity.inode ||
    dirname(fixtureRoot) !== parent ||
    !fixtureRoot.startsWith(join(parent, fixturePrefix)) ||
    realpathSync(fixtureRoot) !== fixtureRoot
  ) {
    throw new Error('fixture cleanup refused a changed or noncanonical root')
  }

  rmSync(fixtureRoot, { recursive: true, force: false })
  ownedFixtureRoots.delete(fixtureRoot)
}

const snapshotFixtureFiles = (root: string) => {
  const entries: Array<[string, Record<string, string | number>]> = []
  const visit = (path: string) => {
    const metadata = lstatSync(path)
    const relativePath = relative(root, path) || '.'
    const mode = metadata.mode & 0o7777

    if (metadata.isSymbolicLink()) {
      entries.push([
        relativePath,
        { type: 'symlink', mode, size: metadata.size, target: readlinkSync(path) },
      ])
      return
    }
    if (metadata.isDirectory()) {
      entries.push([relativePath, { type: 'directory', mode, size: metadata.size }])
      for (const child of readdirSync(path).sort()) visit(join(path, child))
      return
    }
    if (metadata.isFile()) {
      const contents = readFileSync(path)
      entries.push([
        relativePath,
        {
          type: 'file',
          mode,
          size: metadata.size,
          sha256: createHash('sha256').update(contents).digest('hex'),
        },
      ])
      return
    }
    entries.push([relativePath, { type: 'other', mode, size: metadata.size }])
  }

  visit(root)
  return entries.sort(([left], [right]) => left.localeCompare(right))
}

const readFixtureRemoteIdentity = (remote: string) => {
  const remoteSymrefs = runGit(remote, [
    'for-each-ref',
    '--format=%(refname) %(objectname) %(symref)',
  ]).trim()
  const remoteRefs = new Map<string, string>()
  if (remoteSymrefs) {
    for (const line of remoteSymrefs.split(/\r?\n/)) {
      const [ref, sha] = line.split(/\s+/)
      if (!sha || !ref) throw new Error('fixture remote ref snapshot was invalid')
      remoteRefs.set(ref, sha)
    }
  }

  return {
    remoteRefs: [...remoteRefs.entries()].sort(([left], [right]) => left.localeCompare(right)),
    remoteSymrefs,
  }
}

const readFixtureIdentity = (cwd: string, remote: string) => ({
  branch: runGit(cwd, ['branch', '--show-current']).trim(),
  head: runGit(cwd, ['rev-parse', 'HEAD']).trim(),
  headTarget: runGit(cwd, ['symbolic-ref', '--quiet', 'HEAD']).trim(),
  localRefs: runGit(cwd, ['for-each-ref', '--format=%(refname) %(objectname) %(symref)']).trim(),
  status: runGit(cwd, ['status', '--porcelain', '--ignored=matching', '--untracked-files=all']),
  ...readFixtureRemoteIdentity(remote),
  remoteHeadTarget: runGit(remote, ['symbolic-ref', '--quiet', 'HEAD']).trim(),
  fixtureFiles: snapshotFixtureFiles(dirname(remote)),
})

const expectGuardDenialBeforeFixtureEffect = ({
  cwd,
  remote,
  guard,
  effect,
  expectedError,
}: {
  cwd: string
  remote: string
  guard: () => unknown
  effect: () => unknown
  expectedError: string
}) => {
  const before = readFixtureIdentity(cwd, remote)
  let effectDispatched = false

  expect(() => {
    guard()
    effectDispatched = true
    effect()
  }).toThrow(expectedError)

  expect(effectDispatched).toBe(false)
  expect(readFixtureIdentity(cwd, remote)).toEqual(before)
}

const createProofInput = (
  cwd: string,
  remote: string,
  action: 'publish' | 'push',
  kind: 'feature' | 'release' | 'hotfix',
  overrides: Record<string, string> = {},
) => {
  const dependencies = fixtureTransport(cwd, remote)
  const state = readGitFlowAdmissionState(cwd, action, kind, { dependencies })
  if (!state.tree || !state.liveBaseHead || !state.mergeBase || !state.diffFingerprint) {
    throw new Error('fixture did not produce a complete publish state')
  }
  const remoteRef = action === 'publish' ? 'ABSENT' : state.liveRemoteBranchHead
  if (!remoteRef) throw new Error('push fixture requires a live remote topic ref')

  return JSON.stringify({
    schema_version: 1,
    issue: '70',
    work_order_url: 'https://github.com/bemoat/web-starter-v2/issues/70#issuecomment-6758876689',
    founder_attestation_url:
      'https://github.com/bemoat/web-starter-v2/issues/70#issuecomment-6758919005',
    task_scope: 'SOURCE',
    mode: 'PR_FIRST_FINAL_HEAD',
    kind,
    action,
    origin: state.origin,
    ref: `refs/heads/${state.branch}`,
    upstream: `origin/${state.branch}`,
    head: state.head,
    tree: state.tree,
    reviewed_base: state.liveBaseHead,
    merge_base: state.mergeBase,
    diff_fingerprint: state.diffFingerprint,
    material_inputs: 'fixture-only',
    writer_child: 'writer-fixture',
    reviewer_child: 'NOT_REQUIRED_LEGACY_MODE',
    host: 'fixture workspace-write',
    permissions: 'fixture auto_review',
    reviewer_verdict: 'LEGACY_PR_FIRST_AUTHORIZED',
    findings: 'NOT_APPLICABLE_LEGACY_PR_FIRST',
    no_mutation: 'NOT_APPLICABLE_LEGACY_PR_FIRST',
    root_readback: 'fixture root readback',
    root_provenance: 'ROOT_PROVENANCE_VERIFIED',
    remote_ref: remoteRef,
    current_base: state.liveBaseHead,
    observed_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  })
}

const createCandidateProofInput = (
  cwd: string,
  remote: string,
  action: 'publish' | 'push',
  kind: 'feature' | 'release' | 'hotfix',
  overrides: Record<string, string> = {},
) => createProofInput(cwd, remote, action, kind, {
  issue: '91',
  work_order_url:
    'https://github.com/bemoat/web-starter-v2/issues/91#issuecomment-7091922119',
  founder_attestation_url:
    'https://github.com/bemoat/web-starter-v2/issues/91#issuecomment-7091932715',
  mode: 'MANDATORY_PRE_PUBLISH',
  reviewer_child: 'reviewer-fixture',
  reviewer_verdict: 'PRE_PR_REVIEW_PASS',
  findings: 'full fixture diff reviewed',
  no_mutation: 'fixture state unchanged before and after review',
  root_readback: 'Root verified H2 authority and candidate bindings',
  material_inputs: 'isolated fixture only',
  ...overrides,
})

const withProofOverrides = (proof: string, overrides: Record<string, string>) => {
  const parsed: unknown = JSON.parse(proof)
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('fixture proof was not a JSON object')
  }
  return JSON.stringify({ ...parsed, ...overrides })
}

const createProof = (
  cwd: string,
  remote: string,
  action: 'publish' | 'push',
  kind: 'feature' | 'release' | 'hotfix',
  overrides: Record<string, string> = {},
) => parsePublishProof(createProofInput(cwd, remote, action, kind, overrides), action, kind)

const assertFixtureAdmission = (
  action: 'start' | 'publish' | 'push',
  kind: 'feature' | 'release' | 'hotfix',
  cwd: string,
  remote: string,
  proof?: ReturnType<typeof createProof>,
) => assertGitFlowAdmission(action, kind, cwd, proof, fixtureTransport(cwd, remote))

const createFixture = (
  initializeGitFlow: boolean,
  beforeReturn?: (fixtureRoot: string) => void,
) => {
  const fixtureRoot = createFixtureRoot()
  const remote = join(fixtureRoot, 'remote.git')
  const seed = join(fixtureRoot, 'seed')
  const work = join(fixtureRoot, 'work')

  try {
    runGit(fixtureRoot, ['init', '--bare', remote])
    runGit(fixtureRoot, ['init', '--initial-branch=main', seed])
    configureIdentity(seed)
    writeFileSync(join(seed, 'tracked.txt'), 'fixture tracked content\n')
    runGit(seed, ['add', 'tracked.txt'])
    runGit(seed, ['commit', '--allow-empty', '-m', 'fixture main'])
    runGit(seed, ['remote', 'add', 'origin', remote])
    runGit(seed, ['push', 'origin', 'main'])
    runGit(seed, ['switch', '-c', 'dev'])
    runGit(seed, ['commit', '--allow-empty', '-m', 'fixture dev'])
    runGit(seed, ['push', '--set-upstream', 'origin', 'dev'])
    runGit(fixtureRoot, ['clone', remote, work])
    configureIdentity(work)
    runGit(work, ['switch', 'dev'])
    if (initializeGitFlow) {
      runGitFlow(work, [
        'init',
        '--local',
        '--main=main',
        '--develop=dev',
        '--no-create-branches',
        '--defaults',
      ])
    }
    beforeReturn?.(fixtureRoot)
    return { fixtureRoot, remote, work }
  } catch (error) {
    try {
      removeOwnedFixtureRoot(fixtureRoot)
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        'fixture setup failed and owned cleanup could not be verified',
      )
    }
    throw error
  }
}

const canonicalFixtureOrigin = 'https://github.com/bemoat/web-starter-v2.git'

describe('Recovery proof boundary without native Git Flow', () => {
  it('accepts only a bounded matching operation and rejects conflicting or consumed authority', () => {
    const proof = {
      operation: 'PUSH_FEATURE', phase: 'effect', topic: 'feature/115-fixture', parent: 'a'.repeat(40),
      manifest: [] as string[], patch_fingerprint: 'NOT_APPLICABLE', writer_ref: 'writer', reviewer_ref: 'reviewer',
      grant_ref: 'issue/115/grant', operation_ref: 'op/one', dispatch_ref: 'dispatch/one',
      known_consumed: [] as string[], dispatch: 'COMMITTED', commitment: 'b'.repeat(64), observed_commitment: 'b'.repeat(64),
      transition_commitment: 'NOT_APPLICABLE',
    }
    expect(parseRecoveryProof(JSON.stringify(proof), 'PUSH_FEATURE').operation).toBe('PUSH_FEATURE')
    for (const change of [
      { reviewer_ref: 'writer' }, { known_consumed: ['issue/115/grant'] },
      { known_consumed: ['op/one'] }, { dispatch: 'UNKNOWN' }, { operation: 'START_FEATURE' },
      { unexpected: true },
    ]) {
      expect(() => parseRecoveryProof(JSON.stringify({ ...proof, ...change }), 'PUSH_FEATURE')).toThrow()
    }
  })
})

describe.skipIf(!hasPinnedNativeGitFlow)('Recovery fixed-operation runner with pinned Git Flow', () => {
  it('uses a reviewed patch and fixed effects against a disposable local remote', () => {
    if (!nativeGitFlowPath) throw new Error('pinned Git Flow is required')
    const { fixtureRoot, remote, work } = createFixture(true)
    try {
      runGit(work, ['remote', 'set-url', 'origin', canonicalFixtureOrigin])
      const bin = join(fixtureRoot, 'runner-bin')
      mkdirSync(bin)
      const actualGit = realpathSync(execFileSync('which', ['git'], { encoding: 'utf8' }).trim())
      const shim = join(bin, 'git')
      writeFileSync(shim, `#!${process.execPath}\n` +
        "const { spawnSync } = require('node:child_process'); const { existsSync } = require('node:fs')\n" +
        `const args = process.argv.slice(2); const origin = ${JSON.stringify(canonicalFixtureOrigin)}; const remote = ${JSON.stringify(remote)}\n` +
        `const failFetch = ${JSON.stringify(join(fixtureRoot, 'fail-fetch'))}; const tamperStage = ${JSON.stringify(join(fixtureRoot, 'tamper-stage'))}\n` +
        "if (args[0] === 'ls-remote') { if (![3, 4].includes(args.length) || args[1] !== '--heads' || ![origin, 'origin'].includes(args[2]) || (args.length === 4 && !/^refs\\/heads\\/(dev|feature\\/115-recovery-(fixture|failure))$/.test(args[3]))) process.exit(88); args[2] = remote }\n" +
        "if (['clone', 'pull', 'submodule'].includes(args[0]) || args[0]?.startsWith('remote-') || (args[0]?.startsWith('-') && args[0] !== '--version')) process.exit(88)\n" +
        "if (args[0] === 'fetch') { if (JSON.stringify(args) !== JSON.stringify(['fetch', 'origin'])) process.exit(88); if (existsSync(failFetch)) process.exit(87); args.unshift('-c', `url.${remote}.insteadOf=${origin}`) }\n" +
        "if (args[0] === 'push') { const allowed = ['fixture', 'failure'].flatMap(x => [['push', '-u', 'origin', `feature/115-recovery-${x}`], ['push', '--no-follow-tags', '--recurse-submodules=no', 'origin', `HEAD:refs/heads/feature/115-recovery-${x}`]]); if (!allowed.some(x => JSON.stringify(x) === JSON.stringify(args))) process.exit(88); args.unshift('-c', `url.${remote}.insteadOf=${origin}`) }\n" +
        `const child = spawnSync(${JSON.stringify(actualGit)}, args, { stdio: 'inherit', env: process.env })\n` +
        `if (args[0] === 'add' && child.status === 0 && existsSync(tamperStage)) { const change = spawnSync(${JSON.stringify(actualGit)}, ['config', 'branch.feature/115-recovery-fixture.remote', 'other'], { stdio: 'inherit', env: process.env }); if (change.status !== 0) process.exit(89) }\n` +
        'process.exit(child.status ?? 1)\n')
      chmodSync(shim, 0o755)
      symlinkSync(nativeGitFlowPath, join(bin, 'git-flow'))
      const env: NodeJS.ProcessEnv = {
        PATH: `${bin}${delimiter}${dirname(process.execPath)}${delimiter}/usr/bin${delimiter}/bin`,
        HOME: fixtureRoot, TMPDIR: fixtureRoot, NODE_ENV: 'test', LC_ALL: 'C',
        GIT_OPTIONAL_LOCKS: '0', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_TERMINAL_PROMPT: '0', GIT_NO_REPLACE_OBJECTS: '1', GIT_NO_LAZY_FETCH: '1',
        GIT_ATTR_NOSYSTEM: '1', GIT_ALLOW_PROTOCOL: 'file',
      }
      const runner = resolve('.agents/skills/git-delivery/scripts/git-effect-runner.ts')
      const nodeHash = createHash('sha256').update(readFileSync(process.execPath)).digest('hex')
      const gitHash = createHash('sha256').update(readFileSync(shim)).digest('hex')
      const flowHash = createHash('sha256').update(readFileSync(nativeGitFlowPath)).digest('hex')
      const blobId = (path: string) => {
        const bytes = readFileSync(path)
        return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
      }
      let topic = 'feature/115-recovery-fixture'
      let lastRequest: Record<string, unknown> = {}
      const invoke = (operation: 'START_FEATURE' | 'STAGE_COMMIT' | 'PUBLISH_FEATURE' | 'PUSH_FEATURE',
        parent: string, manifest: string[] = [], fingerprint = 'NOT_APPLICABLE',
        overrides: Record<string, unknown> = {}, beforeRun?: () => void, suffix = '') => {
        const common = {
          operation, phase: operation === 'STAGE_COMMIT' ? 'before-stage' : 'effect', topic, parent,
          manifest, patch_fingerprint: fingerprint, writer_ref: 'writer-child', reviewer_ref: 'reviewer-child',
          grant_ref: 'issue/115/grant', operation_ref: `op/${operation}${suffix}`, dispatch_ref: `dispatch/${operation}${suffix}`,
          known_consumed: [] as string[], dispatch: 'COMMITTED', commitment: '0'.repeat(64),
          observed_commitment: '0'.repeat(64), transition_commitment: operation === 'STAGE_COMMIT' ? '0'.repeat(64) : 'NOT_APPLICABLE',
        }
        const observer = spawnSync(process.execPath, ['--input-type=module', '-e',
          `import { readFileSync } from 'node:fs'; const m = await import(${JSON.stringify(new URL('../../.agents/skills/git-delivery/scripts/admission.ts', import.meta.url).href)}); const p = JSON.parse(readFileSync(0, 'utf8')); process.stdout.write(m.readRecoveryCommitment(process.cwd(), p))`,
        ], { cwd: work, env, input: JSON.stringify(common), encoding: 'utf8', timeout: 60_000 })
        expect(observer.error).toBeUndefined()
        expect(observer.status, observer.stderr).toBe(0)
        const request = {
          operation, topic, manifest, parent, patch_fingerprint: fingerprint, expected_commitment: observer.stdout,
          writer_ref: common.writer_ref, reviewer_ref: common.reviewer_ref, grant_ref: common.grant_ref,
          operation_ref: common.operation_ref, dispatch_ref: common.dispatch_ref, known_consumed: [] as string[],
          guard_blob: blobId(admissionGuardPath), runner_blob: blobId(runner), node_sha256: nodeHash,
          git_sha256: gitHash, flow_sha256: flowHash, ...overrides,
        }
        lastRequest = request
        beforeRun?.()
        return spawnSync(process.execPath, [runner], {
          cwd: work, env, input: JSON.stringify(request), encoding: 'utf8', timeout: 120_000,
        })
      }
      const base = runGit(work, ['rev-parse', 'HEAD']).trim()
      for (const overrides of [
        { expected_commitment: '0'.repeat(64) },
        { reviewer_ref: 'writer-child' },
        { known_consumed: ['op/START_FEATURE'] },
        { known_consumed: ['issue/115/grant'] },
        { operation: 'ARBITRARY_COMMAND' },
        { guard_blob: '0'.repeat(40) },
      ]) {
        const before = readFixtureIdentity(work, remote)
        const refused = invoke('START_FEATURE', base, [], 'NOT_APPLICABLE', overrides)
        expect(refused.status).not.toBe(0)
        expect(refused.stdout).not.toContain('DISPATCH_COMMITTED')
        expect(readFixtureIdentity(work, remote)).toEqual(before)
      }
      const denyAfterChange = (change: () => void, restore: () => void) => {
        let before: ReturnType<typeof readFixtureIdentity> | undefined
        const result = invoke('START_FEATURE', base, [], 'NOT_APPLICABLE', {}, () => {
          change()
          before = readFixtureIdentity(work, remote)
        })
        expect(result.status).not.toBe(0)
        expect(result.stdout).not.toContain('DISPATCH_COMMITTED')
        expect(readFixtureIdentity(work, remote)).toEqual(before)
        restore()
      }
      denyAfterChange(
        () => runGit(work, ['switch', 'main']),
        () => runGit(work, ['switch', 'dev']),
      )
      denyAfterChange(
        () => runGit(work, ['remote', 'set-url', 'origin', 'https://example.invalid/unsafe.git']),
        () => runGit(work, ['remote', 'set-url', 'origin', canonicalFixtureOrigin]),
      )
      denyAfterChange(
        () => runGit(remote, ['update-ref', `refs/heads/${topic}`, base]),
        () => runGit(remote, ['update-ref', '-d', `refs/heads/${topic}`]),
      )
      denyAfterChange(
        () => writeFileSync(join(work, '.git/index.lock'), 'fixture lock'),
        () => rmSync(join(work, '.git/index.lock')),
      )
      denyAfterChange(
        () => writeFileSync(join(work, 'unowned.txt'), 'unowned fixture change'),
        () => rmSync(join(work, 'unowned.txt')),
      )
      const otherWorktree = join(fixtureRoot, 'other-worktree')
      denyAfterChange(
        () => runGit(work, ['worktree', 'add', '--detach', otherWorktree, 'HEAD']),
        () => runGit(work, ['worktree', 'remove', otherWorktree]),
      )
      const start = invoke('START_FEATURE', base)
      expect(start.status, start.stderr).toBe(0)
      expect(runGit(work, ['branch', '--show-current']).trim()).toBe(topic)
      const beforeReuse = readFixtureIdentity(work, remote)
      const reused = invoke('START_FEATURE', base, [], 'NOT_APPLICABLE', {}, undefined, '/reuse')
      expect(reused.status, reused.stderr).toBe(0)
      expect(reused.stdout).not.toContain('DISPATCH_COMMITTED')
      expect(readFixtureIdentity(work, remote)).toEqual(beforeReuse)
      writeFileSync(join(work, 'tracked.txt'), 'reviewed change\n')
      writeFileSync(join(work, 'new.txt'), 'reviewed new file\n')
      const manifest = ['new.txt', 'tracked.txt']
      const entries = manifest.map((path) => ({ path, mode: '100644', blob: blobId(join(work, path)) }))
      const fingerprint = createHash('sha256').update(JSON.stringify({ parent: base, entries })).digest('hex')
      for (const overrides of [
        { expected_commitment: '0'.repeat(64) },
        { parent: '0'.repeat(40) },
        { manifest: ['.ENV.local'] },
        { manifest: ['.git/config'] },
        { patch_fingerprint: '0'.repeat(64) },
      ]) {
        const before = readFixtureIdentity(work, remote)
        const refused = invoke('STAGE_COMMIT', base, manifest, fingerprint, overrides)
        expect(refused.status).not.toBe(0)
        expect(refused.stdout).not.toContain('DISPATCH_COMMITTED')
        expect(readFixtureIdentity(work, remote)).toEqual(before)
      }
      let changedPatch: ReturnType<typeof readFixtureIdentity> | undefined
      const changed = invoke('STAGE_COMMIT', base, manifest, fingerprint, {}, () => {
        writeFileSync(join(work, 'tracked.txt'), 'changed after review\n')
        changedPatch = readFixtureIdentity(work, remote)
      })
      expect(changed.status).not.toBe(0)
      expect(changed.stdout).not.toContain('DISPATCH_COMMITTED')
      expect(readFixtureIdentity(work, remote)).toEqual(changedPatch)
      writeFileSync(join(work, 'tracked.txt'), 'reviewed change\n')
      let stagedMismatch: ReturnType<typeof readFixtureIdentity> | undefined
      const mismatch = invoke('STAGE_COMMIT', base, manifest, fingerprint, {}, () => {
        runGit(work, ['add', 'tracked.txt'])
        stagedMismatch = readFixtureIdentity(work, remote)
      })
      expect(mismatch.status).not.toBe(0)
      expect(mismatch.stdout).not.toContain('DISPATCH_COMMITTED')
      expect(readFixtureIdentity(work, remote)).toEqual(stagedMismatch)
      runGit(work, ['restore', '--staged', 'tracked.txt'])
      const staged = invoke('STAGE_COMMIT', base, manifest, fingerprint)
      expect(staged.status, staged.stderr).toBe(0)
      const head = runGit(work, ['rev-parse', 'HEAD']).trim()
      expect(runGit(work, ['rev-parse', 'HEAD^']).trim()).toBe(base)
      expect(runGit(work, ['show', 'HEAD:new.txt'])).toBe('reviewed new file\n')
      const publish = invoke('PUBLISH_FEATURE', head)
      expect(publish.status, publish.stderr).toBe(0)
      expect(runGit(work, ['ls-remote', '--heads', remote, `refs/heads/${topic}`])).toContain(head)
      const publishedRequest = lastRequest
      for (const replayRequest of [publishedRequest, { ...publishedRequest, known_consumed: ['op/PUBLISH_FEATURE'] }]) {
        const before = readFixtureIdentity(work, remote)
        const replay = spawnSync(process.execPath, [runner], {
          cwd: work, env, input: JSON.stringify(replayRequest), encoding: 'utf8', timeout: 120_000,
        })
        expect(replay.status).not.toBe(0)
        expect(replay.stdout).not.toContain('DISPATCH_COMMITTED')
        expect(readFixtureIdentity(work, remote)).toEqual(before)
      }
      writeFileSync(join(work, 'tracked.txt'), 'subsequent change\n')
      runGit(work, ['add', 'tracked.txt'])
      runGit(work, ['commit', '-m', 'fixture follow-up'])
      const later = runGit(work, ['rev-parse', 'HEAD']).trim()
      const push = invoke('PUSH_FEATURE', later)
      expect(push.status, push.stderr).toBe(0)
      expect(runGit(work, ['ls-remote', '--heads', remote, `refs/heads/${topic}`])).toContain(later)

      writeFileSync(join(work, 'tracked.txt'), 'reviewed interference fixture\n')
      const interferenceEntries = [{ path: 'tracked.txt', mode: '100644', blob: blobId(join(work, 'tracked.txt')) }]
      const interferenceFingerprint = createHash('sha256')
        .update(JSON.stringify({ parent: later, entries: interferenceEntries })).digest('hex')
      writeFileSync(join(fixtureRoot, 'tamper-stage'), 'fixture')
      const interrupted = invoke('STAGE_COMMIT', later, ['tracked.txt'], interferenceFingerprint, {}, undefined, '/interference')
      expect(interrupted.status).not.toBe(0)
      expect(interrupted.stdout).toContain('DISPATCH_COMMITTED')
      expect(interrupted.stdout).not.toContain('RECOVERY_EFFECT_READBACK_PASS')
      expect(interrupted.stderr).toContain('partial or unknown')
      expect(runGit(work, ['rev-parse', 'HEAD']).trim()).toBe(later)
      expect(runGit(work, ['status', '--porcelain'])).toContain('M  tracked.txt')
      expect(runGit(work, ['diff', '--cached', '--', 'tracked.txt'])).toContain('reviewed interference fixture')
      expect(runGit(work, ['config', '--get', `branch.${topic}.remote`]).trim()).toBe('other')
      runGit(work, ['config', `branch.${topic}.remote`, 'origin'])
      runGit(work, ['restore', '--staged', '--worktree', 'tracked.txt'])
      rmSync(join(fixtureRoot, 'tamper-stage'))

      runGit(work, ['switch', 'dev'])
      topic = 'feature/115-recovery-failure'
      runGit(work, ['switch', '-c', topic])
      runGit(work, ['commit', '--allow-empty', '-m', 'fixture failed fetch candidate'])
      const failureHead = runGit(work, ['rev-parse', 'HEAD']).trim()
      const oldHeads = runGit(work, ['ls-remote', '--heads', remote]).trim().split('\n')
      const oldFetchHead = oldHeads.map((line) => {
        const [oid, ref] = line.split(/\s+/)
        return `${oid}\tnot-for-merge\tbranch '${ref.slice('refs/heads/'.length)}' of ${remote}\n`
      }).join('')
      writeFileSync(join(work, '.git/FETCH_HEAD'), oldFetchHead)
      writeFileSync(join(fixtureRoot, 'fail-fetch'), 'fixture')
      const failedFetch = invoke('PUBLISH_FEATURE', failureHead, [], 'NOT_APPLICABLE', {}, undefined, '/fetch-failure')
      expect(failedFetch.status).not.toBe(0)
      expect(failedFetch.stdout).toContain('DISPATCH_COMMITTED')
      expect(failedFetch.stdout).not.toContain('RECOVERY_EFFECT_READBACK_PASS')
      expect(failedFetch.stderr).toContain('partial or unknown')
      expect(readFileSync(join(work, '.git/FETCH_HEAD'), 'utf8')).toBe(oldFetchHead)
      expect(runGit(work, ['rev-parse', 'HEAD']).trim()).toBe(failureHead)
      expect(runGit(work, ['ls-remote', '--heads', remote, `refs/heads/${topic}`])).toContain(failureHead)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  }, 300_000)
})

const installAdmissionCliGitShim = (fixtureRoot: string, remote: string, origin = canonicalFixtureOrigin, guardPath = admissionGuardPath, baseName = 'dev') => {
  const wrapper = join(fixtureRoot, 'admission-git-bin')
  const inventory = join(fixtureRoot, 'admission-git-commands.log')
  const shim = join(wrapper, 'git')
  const realGit = realpathSync(execFileSync('which', ['git'], { encoding: 'utf8' }).trim())
  mkdirSync(wrapper)
  writeFileSync(
    shim,
    [
      `#!${process.execPath}`,
      "import { appendFileSync, existsSync, writeFileSync } from 'node:fs'",
      "import { spawnSync } from 'node:child_process'",
      'const args = process.argv.slice(2)',
      "const command = args[0] ?? ''",
      "const subcommand = args[1] ?? ''",
      "appendFileSync(process.env.GIT_FIXTURE_INVENTORY, `${command} ${subcommand} ${process.env.GIT_OPTIONAL_LOCKS ?? 'unset'}\\n`)",
      "const remoteRead = command === 'ls-remote' && subcommand === '--heads' && args.length === 4 && args[2] === process.env.GIT_FIXTURE_ORIGIN && /^refs\\/heads\\/(dev|integration|main|feature\\/[^/]+)$/.test(args[3])",
      `const firstBaseMarker = ${JSON.stringify(join(fixtureRoot, 'first-base-read'))}`,
      "if (remoteRead && args[3] === 'refs/heads/dev' && process.env.GIT_FIXTURE_FIRST_BASE && !existsSync(firstBaseMarker)) { writeFileSync(firstBaseMarker, 'seen'); process.stdout.write(`${process.env.GIT_FIXTURE_FIRST_BASE}\trefs/heads/dev\n`); process.exit(0) }",
      "const diffRead = command === 'diff' && args[1] === '--raw' && args[2] === '--no-abbrev' && args[3] === '--no-ext-diff' && args[4] === '--no-renames' && args[5] === '-z' && /^([0-9a-f]{40}|[0-9a-f]{64})\\.\\.\\.([0-9a-f]{40}|[0-9a-f]{64})$/.test(args[6] ?? '')",
      "const safeRead = remoteRead || diffRead || (command === 'remote' && subcommand === 'get-url') || (command === 'config' && (subcommand === '--get-all' || subcommand === '--type=bool')) || (command === 'branch' && subcommand === '--show-current') || command === 'rev-parse' || command === 'status' || (command === 'worktree' && subcommand === 'list') || command === 'merge-base' || command === 'cat-file' || command === 'ls-tree' || command === 'check-ref-format'",
      "if (!safeRead) { process.stderr.write('fixture Git command refused\\n'); process.exitCode = 97 }",
      'else {',
      `  const delegatedArgs = remoteRead ? ['ls-remote', '--heads', ${JSON.stringify(remote)}, args[3]] : args`,
      `  const result = spawnSync(${JSON.stringify(realGit)}, delegatedArgs, { stdio: 'inherit', env: process.env })`,
      "  if (result.error) { process.stderr.write('fixture Git subprocess failed\\n'); process.exitCode = 98 }",
      '  else process.exitCode = result.status ?? 99',
      '}',
      '',
    ].join('\n'),
    { mode: 0o755 },
  )

  return {
    inventory,
    run: (cwd: string, proof?: string, action: 'start' | 'push' = 'push', selectors: Record<string, string> = {}) =>
      spawnSync(
        process.execPath,
        [
          '--experimental-strip-types',
          '--no-warnings',
          guardPath,
          action,
          'feature',
        ],
        {
          cwd,
          env: {
            NODE_ENV: 'test',
            PATH: `${wrapper}${delimiter}/usr/bin:/bin`,
            HOME: fixtureRoot,
            TMPDIR: fixtureRoot,
            GIT_OPTIONAL_LOCKS: '0',
            GIT_ALLOW_PROTOCOL: 'file',
            GIT_CONFIG_NOSYSTEM: '1',
            GIT_CONFIG_GLOBAL: '/dev/null',
            GIT_TERMINAL_PROMPT: '0',
            GIT_FIXTURE_INVENTORY: inventory,
            GIT_FIXTURE_ORIGIN: origin,
            NMPH_REPOSITORY_ID: '12345',
            NMPH_ORIGIN: origin,
            NMPH_BASE_REF: `refs/heads/${baseName}`,
            NMPH_BASE_SHA: fixtureHead(cwd, `refs/remotes/origin/${baseName}`),
            NMPH_REGISTRY_BLOB: runGit(cwd, ['rev-parse', `refs/remotes/origin/${baseName}:.agents/harness-policy.json`]).trim(),
            ...selectors,
          },
          input: proof,
          encoding: 'utf8',
          timeout: 10_000,
        },
      ),
  }
}


function installFixtureProbe(work: string) {
  const script = join(work, probePath)
  mkdirSync(dirname(script), { recursive: true })
  writeFileSync(script, readFileSync(resolve(probePath)))
  writeFileSync(join(work, '.git', 'info', 'exclude'), '\n/.agents/\n', { flag: 'a' })
  return (
    args: string[],
    {
      cwd = work,
      env = {},
    }: {
      cwd?: string
      env?: Record<string, string>
    } = {},
  ) =>
    spawnSync(process.execPath, [script, ...args], {
      cwd,
      env: { ...process.env, NMPH_BASE_REF: 'refs/heads/dev', ...env },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
}

type FixtureProbe = ReturnType<typeof installFixtureProbe>

function probeResult(probe: FixtureProbe, args: string[]) {
  const result = probe(args)
  expect(result.error).toBeUndefined()
  expect(result.stderr).toBe('')
  expect(result.status).toBe(0)
  const value: unknown = JSON.parse(result.stdout)
  return value
}

function probeDigest(probe: FixtureProbe) {
  const observed = probeResult(probe, ['snapshot'])
  if (
    typeof observed !== 'object' ||
    observed === null ||
    !('digest' in observed) ||
    typeof observed.digest !== 'string'
  ) {
    throw new Error('fixture probe did not return a digest')
  }
  return observed.digest
}

function expectProbeRefusal(result: ReturnType<FixtureProbe>, reason: string) {
  expect(result.error).toBeUndefined()
  expect(result.stdout).toBe('')
  expect(result.status).toBe(1)
  expect(result.stderr).toContain(reason)
}

function releaseProbe(
  digest: string,
  merge: string,
  custody = 'writer-release',
  dispatch = 'clear',
  ancestry = 'local',
) {
  return ['release-step', digest, custody, dispatch, merge, ancestry]
}

const fixtureHead = (work: string, ref = 'HEAD') =>
  runGit(work, ['rev-parse', '--verify', ref]).trim()

function advanceFixtureDev(fixtureRoot: string, path: string) {
  const seed = join(fixtureRoot, 'seed')
  mkdirSync(dirname(join(seed, path)), { recursive: true })
  writeFileSync(join(seed, path), 'incoming fixture file\n')
  runGit(seed, ['add', '--', path])
  runGit(seed, ['commit', '-m', 'fixture merge'])
  runGit(seed, ['push', 'origin', 'dev'])
  return fixtureHead(seed)
}

describe('Recovery Git probe and checkout release', () => {
  it('scopes Git commands and the optional-lock environment to the bound checkout', () => {
    const { fixtureRoot, work, remote } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const oid = fixtureHead(work)
      const symbolic = 'refs/probe/inventory'
      runGit(work, ['symbolic-ref', symbolic, 'refs/heads/dev'])
      runGit(work, ['symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/dev'])
      const wrapper = join(fixtureRoot, 'probe-bin')
      const inventory = join(fixtureRoot, 'probe-commands.jsonl')
      const actualGit = execFileSync('which', ['git'], { encoding: 'utf8' }).trim()
      mkdirSync(wrapper)
      writeFileSync(
        join(wrapper, 'git'),
        [
          `#!${process.execPath}`,
          "import { appendFileSync } from 'node:fs'",
          "import { spawnSync } from 'node:child_process'",
          `appendFileSync(${JSON.stringify(inventory)}, JSON.stringify({
          cwd: process.cwd(),
          args: process.argv.slice(2),
          locks: process.env.GIT_OPTIONAL_LOCKS,
          redirected: ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_CONFIG_COUNT', 'GIT_TRACE']
            .some((key) => process.env[key] !== undefined),
          protocols: process.env.GIT_ALLOW_PROTOCOL,
          noSystemConfig: process.env.GIT_CONFIG_NOSYSTEM,
          globalConfig: process.env.GIT_CONFIG_GLOBAL,
          noSystemAttributes: process.env.GIT_ATTR_NOSYSTEM,
          ceiling: process.env.GIT_CEILING_DIRECTORIES,
          noLazyFetch: process.env.GIT_NO_LAZY_FETCH,
          noReplace: process.env.GIT_NO_REPLACE_OBJECTS,
          terminalPrompt: process.env.GIT_TERMINAL_PROMPT,
          locale: process.env.LC_ALL,
        }) + '\\n')`,
          `const result = spawnSync(${JSON.stringify(actualGit)}, process.argv.slice(2), { stdio: 'inherit' })`,
          'process.exit(result.status ?? 1)',
          '',
        ].join('\n'),
        { mode: 0o755 },
      )
      const env = {
        PATH: `${wrapper}${delimiter}${process.env.PATH ?? ''}`,
        GIT_OPTIONAL_LOCKS: '1',
        GIT_DIR: remote,
        GIT_WORK_TREE: fixtureRoot,
        GIT_INDEX_FILE: join(fixtureRoot, 'redirected-index'),
        GIT_CONFIG_COUNT: '0',
        GIT_TRACE: join(fixtureRoot, 'redirected-trace'),
      }
      const before = snapshotFixtureFiles(work)
      const remoteBefore = snapshotFixtureFiles(remote)

      for (const args of [
        ['fetch', 'origin'],
        ['switch', 'dev'],
        ['commit'],
        ['push'],
        ['merge'],
        ['clean', '-fd'],
        ['--git-dir', remote, 'status'],
        ['snapshot', '-C', remote],
        ['snapshot', '--help'],
        ['changed-paths', oid, '--output=redirected-trace'],
        ['ancestry', 'HEAD', oid],
      ]) {
        expectProbeRefusal(probe(args, { env }), 'unsupported probe or arguments')
      }
      expectProbeRefusal(probe(['snapshot'], { cwd: remote, env }), 'canonical checkout root')
      expect(existsSync(inventory)).toBe(false)

      for (const args of [['snapshot'], ['ancestry', oid, oid], ['changed-paths', oid, oid]]) {
        const result = probe(args, { env })
        expect(result.status, result.stderr).toBe(0)
        expect(result.stderr).toBe('')
      }
      const calls = readFileSync(inventory, 'utf8')
        .trim()
        .split('\n')
        .map((line) => JSON.parse(line))
      const allowedCommands = [
        ['check-ref-format', 'refs/heads/dev'],
        ['config', '--local', '--no-includes', '--null', '--name-only', '--list'],
        ['rev-parse', '--path-format=absolute', '--show-toplevel', '--absolute-git-dir', '--git-common-dir'],
        ['symbolic-ref', '--quiet', 'HEAD'],
        ['symbolic-ref', '--quiet', '--no-recurse', 'HEAD'],
        ['rev-parse', '--verify', 'HEAD'],
        ['for-each-ref', '--format=%(refname) %(objectname) %(objecttype) %(symref)'],
        ['symbolic-ref', '--quiet', '--no-recurse', '--', symbolic],
        ['symbolic-ref', '--quiet', '--no-recurse', '--', 'refs/remotes/origin/HEAD'],
        ['config', '--local', '--null', '--get-all', 'branch.dev.remote'],
        ['config', '--local', '--null', '--get-all', 'branch.dev.merge'],
        ['config', '--local', '--null', '--get-all', 'remote.origin.fetch'],
        ['for-each-ref', '--format=%(upstream)', '--', 'refs/heads/dev'],
        ['worktree', 'list', '--porcelain'],
        ['ls-files', '-v', '--stage', '-z'],
        ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignored=matching', '--ignore-submodules=all', '--no-renames'],
        ['merge-base', '--is-ancestor', oid, oid],
        ['diff', '--name-only', '-z', '--no-ext-diff', '--no-textconv', '--no-renames', '--ignore-submodules=none', '--submodule=short', oid, oid, '--'],
      ]
      const observedCommands = calls.map(({ args }) => args.slice(6))
      expect(observedCommands).toEqual(expect.arrayContaining(allowedCommands))
      const statusIndex = observedCommands.findIndex((args) => args[0] === 'status')
      for (const command of [
        ['for-each-ref', '--format=%(refname) %(objectname) %(objecttype) %(symref)'],
        ['symbolic-ref', '--quiet', 'HEAD'],
        ['symbolic-ref', '--quiet', '--no-recurse', 'HEAD'],
        ['rev-parse', '--verify', 'HEAD'],
        ['for-each-ref', '--format=%(upstream)', '--', 'refs/heads/dev'],
      ]) {
        const matches = observedCommands.flatMap((args, index) =>
          JSON.stringify(args) === JSON.stringify(command) ? [index] : [],
        )
        expect(matches.some((index) => index < statusIndex)).toBe(true)
        expect(matches.some((index) => index > statusIndex)).toBe(true)
      }
      for (const call of calls) {
        expect(allowedCommands).toContainEqual(call.args.slice(6))
        expect(call.args.slice(0, 6)).toEqual([
          '-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null', '-c', 'maintenance.auto=false',
        ])
        expect(call).toMatchObject({
          cwd: work, locks: '0', redirected: false, protocols: '', noSystemConfig: '1',
          globalConfig: '/dev/null', noSystemAttributes: '1', ceiling: dirname(work),
          noLazyFetch: '1', noReplace: '1', terminalPrompt: '0', locale: 'C',
        })
      }
      expect(snapshotFixtureFiles(work)).toEqual(before)
      expect(snapshotFixtureFiles(remote)).toEqual(remoteBefore)
      expect(existsSync(env.GIT_TRACE)).toBe(false)
      expect(existsSync(env.GIT_INDEX_FILE)).toBe(false)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('refuses checkout configuration that could invoke an external clean filter', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const marker = join(fixtureRoot, 'filter-ran')
      runGit(work, ['config', 'filter.fixture.clean', `touch "${marker}"`])
      writeFileSync(join(work, '.gitattributes'), 'tracked.txt filter=fixture\n')
      writeFileSync(join(work, 'tracked.txt'), 'changed fixture content\n')
      const before = snapshotFixtureFiles(work)
      expectProbeRefusal(probe(['snapshot']), 'unsupported checkout configuration')
      expect(existsSync(marker)).toBe(false)
      expect(snapshotFixtureFiles(work)).toEqual(before)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('accepts directory mtime churn and stops on locks, ownership, ref or index drift and pending effects', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const opening = probeDigest(probe)
      const check = (custody = 'founder-quiescence', dispatch = 'clear', digest = opening) => [
        'check',
        digest,
        custody,
        dispatch,
      ]
      const admin = join(work, '.git')
      const oldTime = lstatSync(admin).mtimeMs
      const changedTime = (oldTime - 60_000) / 1_000
      utimesSync(admin, changedTime, changedTime)
      expect(lstatSync(admin).mtimeMs).not.toBe(oldTime)
      expect(probeResult(probe, check())).toEqual({ observation: 'STABLE' })

      expectProbeRefusal(probe(check('competing')), 'custody: competing')
      expectProbeRefusal(probe(check('founder-quiescence', 'pending')), 'dispatch: pending')
      const lock = join(admin, 'index.lock')
      writeFileSync(lock, 'fixture lock')
      const locked = probeDigest(probe)
      expectProbeRefusal(probe(check()), 'Git lock or operation in progress')
      rmSync(lock)
      expectProbeRefusal(
        probe(check('founder-quiescence', 'clear', locked)),
        'checkout evidence changed',
      )
      expect(probeResult(probe, check())).toEqual({ observation: 'STABLE' })

      runGit(work, ['update-index', '--assume-unchanged', 'tracked.txt'])
      expectProbeRefusal(probe(check()), 'checkout evidence changed')
      const postIndex = probeDigest(probe)
      expectProbeRefusal(
        probe(check('founder-quiescence', 'clear', postIndex)),
        'index entries prevent complete WIP inspection',
      )
      expectProbeRefusal(
        probe(releaseProbe(postIndex, fixtureHead(work))),
        'index entries prevent complete WIP inspection',
      )
      runGit(work, ['update-index', '--no-assume-unchanged', 'tracked.txt'])
      runGit(work, ['update-index', '--skip-worktree', 'tracked.txt'])
      expect(runGit(work, ['ls-files', '-v', 'tracked.txt'])).toBe('S tracked.txt\n')
      const skipWorktreeIndex = probeDigest(probe)
      expectProbeRefusal(
        probe(check('founder-quiescence', 'clear', skipWorktreeIndex)),
        'index entries prevent complete WIP inspection',
      )
      runGit(work, ['update-index', '--no-skip-worktree', 'tracked.txt'])
      const beforeRefChange = probeDigest(probe)
      runGit(work, ['branch', 'unexplained-ref'])
      expectProbeRefusal(
        probe(check('founder-quiescence', 'clear', beforeRefChange)),
        'checkout evidence changed',
      )
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('keeps upstream fetch mapping and required tracking refs inside the stability boundary', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const check = (digest: string) => ['check', digest, 'founder-quiescence', 'clear']

      let opening = probeDigest(probe)
      runGit(work, ['config', '--replace-all', 'remote.origin.fetch', '+refs/heads/*:refs/remotes/changed/*'])
      expectProbeRefusal(probe(check(opening)), 'checkout evidence changed')

      runGit(work, ['config', '--replace-all', 'remote.origin.fetch', '+refs/heads/*:refs/remotes/origin/*'])
      const tracking = 'refs/remotes/origin/dev'
      const branch = 'refs/heads/dev'
      const tip = fixtureHead(work, tracking)
      opening = probeDigest(probe)
      runGit(work, ['symbolic-ref', tracking, branch])
      expect(fixtureHead(work, tracking)).toBe(tip)
      expectProbeRefusal(probe(check(opening)), 'checkout evidence changed')

      runGit(work, ['update-ref', '--no-deref', tracking, tip])
      opening = probeDigest(probe)
      runGit(work, ['update-ref', '-d', tracking])
      expectProbeRefusal(probe(check(opening)), 'checkout evidence changed')
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('refuses a split index before Git can refresh its shared index metadata', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const wrapper = join(fixtureRoot, 'split-index-probe-bin')
      const marker = join(fixtureRoot, 'split-index-probe-invoked-git')
      const actualGit = execFileSync('which', ['git'], { encoding: 'utf8' }).trim()
      mkdirSync(wrapper)
      writeFileSync(
        join(wrapper, 'git'),
        [
          `#!${process.execPath}`,
          "import { writeFileSync } from 'node:fs'",
          "import { spawnSync } from 'node:child_process'",
          `writeFileSync(${JSON.stringify(marker)}, process.argv.slice(2).join(' '))`,
          `const result = spawnSync(${JSON.stringify(actualGit)}, process.argv.slice(2), { stdio: 'inherit' })`,
          'process.exit(result.status ?? 1)',
          '',
        ].join('\n'),
        { mode: 0o755 },
      )

      runGit(work, ['update-index', '--split-index'])
      const shared = runGit(work, ['rev-parse', '--shared-index-path']).trim()
      expect(shared).toMatch(/^\.git\/sharedindex\.[0-9a-f]{40,64}$/)
      const sharedIndex = join(work, shared)
      const oldTime = new Date('2020-01-01T00:00:00Z')
      utimesSync(sharedIndex, oldTime, oldTime)
      const { dev, ino, mtimeNs, ctimeNs } = lstatSync(sharedIndex, { bigint: true })

      const result = probe(['snapshot'], { env: { PATH: `${wrapper}${delimiter}${process.env.PATH ?? ''}` } })

      expect(lstatSync(sharedIndex, { bigint: true })).toMatchObject({ dev, ino, mtimeNs, ctimeNs })
      expect(existsSync(marker)).toBe(false)
      expectProbeRefusal(result, 'split index')
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('rejects same-commit symbolic ref retargets, including through a chain', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const watched = 'refs/probe/watched'
      const first = 'refs/heads/dev'
      const second = 'refs/heads/same-commit'
      const alias = 'refs/probe/alias'
      runGit(work, ['branch', 'same-commit'])
      runGit(work, ['symbolic-ref', alias, second])

      for (const [before, after] of [[first, second], [second, alias]]) {
        runGit(work, ['symbolic-ref', watched, before])
        const oid = fixtureHead(work, watched)
        const check = ['check', probeDigest(probe), 'founder-quiescence', 'clear']
        expect(probeResult(probe, check)).toEqual({ observation: 'STABLE' })

        runGit(work, ['symbolic-ref', watched, after])
        expect(fixtureHead(work, watched)).toBe(oid)
        expect(runGit(work, ['symbolic-ref', '--no-recurse', watched]).trim()).toBe(after)
        expectProbeRefusal(probe(check), 'checkout evidence changed')
      }

      runGit(work, ['symbolic-ref', watched, alias])
      const chainedTarget = fixtureHead(work, watched)
      const chainedCheck = ['check', probeDigest(probe), 'founder-quiescence', 'clear']
      runGit(work, ['symbolic-ref', alias, first])
      expect(fixtureHead(work, watched)).toBe(chainedTarget)
      expectProbeRefusal(probe(chainedCheck), 'checkout evidence changed')
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('refuses a dangling symbolic ref introduced after the opening snapshot', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const check = ['check', probeDigest(probe), 'founder-quiescence', 'clear']
      expect(probeResult(probe, check)).toEqual({ observation: 'STABLE' })

      const ref = 'refs/heads/probe-dangling'
      const missing = 'refs/heads/probe-missing'
      runGit(work, ['symbolic-ref', ref, missing])
      expect(runGit(work, ['symbolic-ref', '--no-recurse', ref]).trim()).toBe(missing)
      expect(spawnSync('git', ['show-ref', '--verify', '--quiet', missing], {
        cwd: work, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
      }).status).toBe(1)
      expectProbeRefusal(probe(check), 'unresolved ref inventory')
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('checks loose overrides of packed refs and rejects symlinked ref storage', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const watched = 'refs/heads/probe-packed'
      runGit(work, ['branch', 'probe-packed'])
      runGit(work, ['pack-refs', '--all'])
      const check = ['check', probeDigest(probe), 'founder-quiescence', 'clear']
      expect(probeResult(probe, check)).toEqual({ observation: 'STABLE' })

      runGit(work, ['symbolic-ref', watched, 'refs/heads/probe-missing'])
      expect(runGit(work, ['symbolic-ref', '--no-recurse', watched]).trim()).toBe('refs/heads/probe-missing')
      expectProbeRefusal(probe(check), 'unresolved ref inventory')
      rmSync(join(work, '.git', watched))
      expect(probeResult(probe, check)).toEqual({ observation: 'STABLE' })

      symlinkSync(join(fixtureRoot, 'remote.git'), join(work, '.git', 'refs', 'unsafe-link'))
      expectProbeRefusal(probe(check), 'unsupported ref storage')
      rmSync(join(work, '.git', 'refs', 'unsafe-link'))
      writeFileSync(join(work, '.git', 'packed-refs'), '^invalid\n', { flag: 'a' })
      expectProbeRefusal(probe(check), 'unsupported ref storage')
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('keeps independent direct Codex turn-diff tree churn outside the stability digest', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const opening = probeDigest(probe)
      const tree = fixtureHead(work, 'HEAD^{tree}')
      const capture = 'refs/codex/turn-diffs/captures/1700000000000/01234567-89ab-cdef-0123-456789abcdef/base'
      const checkpoint = 'refs/codex/turn-diffs/checkpoints/0123456789abcdef0123456789abcdef/abcdef0123456789abcdef0123456789/1700000000000/12345678-1234-1234-1234-123456789abc'

      runGit(work, ['update-ref', capture, tree])
      expect(probeResult(probe, ['check', opening, 'founder-quiescence', 'clear'])).toEqual({
        observation: 'STABLE',
      })
      runGit(work, ['update-ref', checkpoint, tree])
      expect(probeResult(probe, ['check', opening, 'founder-quiescence', 'clear'])).toEqual({
        observation: 'STABLE',
      })
      expect(probeResult(probe, releaseProbe(opening, fixtureHead(work)))).toEqual({
        next: 'NO_OP',
      })

      const alias = 'refs/probe/codex-tree-alias'
      runGit(work, ['symbolic-ref', alias, capture])
      expectProbeRefusal(
        probe(['check', opening, 'founder-quiescence', 'clear']),
        'checkout evidence changed',
      )
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('keeps unknown or non-tree Codex refs inside the stability boundary', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const tree = fixtureHead(work, 'HEAD^{tree}')
      const head = fixtureHead(work)
      const cases = [
        ['refs/codex/unclassified/tree', tree],
        ['refs/codex/turn-diffs/captures/1700000000000/fedcba98-7654-3210-fedc-ba9876543210/base', head],
      ]

      for (const [ref, object] of cases) {
        const opening = probeDigest(probe)
        runGit(work, ['update-ref', ref, object])
        expectProbeRefusal(
          probe(['check', opening, 'founder-quiescence', 'clear']),
          'checkout evidence changed',
        )
      }
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('refuses a ref inventory that changes while a snapshot is being collected', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const wrapper = join(fixtureRoot, 'racing-git-bin')
      const marker = join(fixtureRoot, 'racing-ref-injected')
      const realGit = execFileSync('which', ['git'], { encoding: 'utf8' }).trim()
      const changingRef = 'refs/probe/raced-during-snapshot'
      const tree = fixtureHead(work, 'HEAD^{tree}')
      mkdirSync(wrapper)
      writeFileSync(
        join(wrapper, 'git'),
        [
          `#!${process.execPath}`,
          "import { existsSync, writeFileSync } from 'node:fs'",
          "import { spawnSync } from 'node:child_process'",
          `const realGit = ${JSON.stringify(realGit)}`,
          `const marker = ${JSON.stringify(marker)}`,
          `const changingRef = ${JSON.stringify(changingRef)}`,
          `const tree = ${JSON.stringify(tree)}`,
          'const args = process.argv.slice(2)',
          "const result = spawnSync(realGit, args, { encoding: 'utf8', env: process.env })",
          "if (result.status === 0 && args[6] === 'for-each-ref' && !existsSync(marker)) {",
          "  const change = spawnSync(realGit, ['update-ref', changingRef, tree], { encoding: 'utf8', env: process.env })",
          "  if (change.status !== 0) { process.stderr.write('fixture ref mutation failed\\n'); process.exit(98) }",
          "  writeFileSync(marker, 'changed\\n')",
          '}',
          "if (result.stdout) process.stdout.write(result.stdout)",
          "if (result.stderr) process.stderr.write(result.stderr)",
          'process.exit(result.status ?? 99)',
          '',
        ].join('\n'),
        { mode: 0o755 },
      )

      const result = probe(['snapshot'], {
        env: { PATH: `${wrapper}${delimiter}${process.env.PATH ?? ''}` },
      })
      expectProbeRefusal(result, 'ref inventory changed during the probe')
      expect(existsSync(marker)).toBe(true)
      expect(runGit(work, ['cat-file', '-t', changingRef]).trim()).toBe('tree')
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('rejects a HEAD retarget through a branch alias at the same commit', () => {
    const { fixtureRoot, work } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const branch = 'refs/heads/dev'
      const alias = 'refs/heads/probe-head-alias'
      const head = fixtureHead(work)
      runGit(work, ['symbolic-ref', alias, branch])

      const check = ['check', probeDigest(probe), 'founder-quiescence', 'clear']
      expect(probeResult(probe, check)).toEqual({ observation: 'STABLE' })
      runGit(work, ['symbolic-ref', 'HEAD', alias])
      expect(fixtureHead(work)).toBe(head)
      expect(runGit(work, ['symbolic-ref', 'HEAD']).trim()).toBe(branch)
      expect(runGit(work, ['symbolic-ref', '--no-recurse', 'HEAD']).trim()).toBe(alias)
      expectProbeRefusal(probe(check), 'checkout evidence changed')

      runGit(work, ['switch', '--detach', head])
      const detached = ['check', probeDigest(probe), 'founder-quiescence', 'clear']
      expect(probeResult(probe, detached)).toEqual({ observation: 'STABLE' })
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('returns a zero-effect no-op for either positively established custody route', () => {
    const { fixtureRoot, work, remote } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const before = readFixtureIdentity(work, remote)
      const digest = probeDigest(probe)
      for (const custody of ['writer-release', 'founder-quiescence']) {
        expect(probeResult(probe, releaseProbe(digest, before.head, custody))).toEqual({
          next: 'NO_OP',
        })
      }
      expectProbeRefusal(probe(releaseProbe(digest, before.head, 'missing')), 'custody: missing')
      expectProbeRefusal(
        probe(releaseProbe(digest, before.head, 'competing')),
        'custody: competing',
      )
      expectProbeRefusal(
        probe(releaseProbe(digest, before.head, 'founder-quiescence', 'pending')),
        'dispatch: pending',
      )
      expect(readFixtureIdentity(work, remote)).toEqual(before)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('requires exactly one safe switch when both dev tips already equal M', () => {
    const { fixtureRoot, work, remote } = createFixture(false)
    try {
      const merge = fixtureHead(work)
      runGit(work, ['switch', '-c', 'feature/fixture'])
      const feature = fixtureHead(work)
      const probe = installFixtureProbe(work)
      const before = readFixtureRemoteIdentity(remote)
      writeFileSync(join(work, 'untracked.txt'), 'preserve me\n')
      const digest = probeDigest(probe)
      expect(probeResult(probe, releaseProbe(digest, merge))).toEqual({ next: 'SWITCH_DEV' })
      runGit(work, ['switch', '--no-overwrite-ignore', 'dev'])
      expect(probeResult(probe, releaseProbe(probeDigest(probe), merge))).toEqual({ next: 'NO_OP' })
      expect(fixtureHead(work)).toBe(merge)
      expect(fixtureHead(work, 'refs/heads/feature/fixture')).toBe(feature)
      expect(readFileSync(join(work, 'untracked.txt'), 'utf8')).toBe('preserve me\n')
      expect(readFixtureRemoteIdentity(remote)).toEqual(before)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('binds the Probe digest and checkout release to the selected protected ref', () => {
    const { fixtureRoot, work, remote } = createFixture(false)
    try {
      const seed = join(fixtureRoot, 'seed')
      runGit(seed, ['branch', '-m', 'integration'])
      runGit(seed, ['push', 'origin', 'integration'])
      runGit(work, ['fetch', 'origin', 'integration'])
      runGit(work, ['switch', '--track', '-c', 'integration', 'origin/integration'])
      const merge = fixtureHead(work)
      const probe = installFixtureProbe(work)
      const env = { NMPH_BASE_REF: 'refs/heads/integration' }
      const current = probe(['snapshot'], { env })
      expect(current.status, current.stderr).toBe(0)
      const { digest } = JSON.parse(current.stdout)
      const alternate = probe(['snapshot'], { env: { NMPH_BASE_REF: 'refs/heads/dev' } })
      expect(alternate.status, alternate.stderr).toBe(0)
      expect(JSON.parse(alternate.stdout).digest).not.toBe(digest)
      expectProbeRefusal(probe(['check', digest, 'founder-quiescence', 'clear'], { env: { NMPH_BASE_REF: 'refs/heads/dev' } }), 'checkout evidence changed')
      expect(JSON.parse(probe(releaseProbe(digest, merge), { env }).stdout)).toEqual({ next: 'NO_OP' })
      const before = readFixtureRemoteIdentity(remote)
      runGit(work, ['config', 'branch.integration.merge', 'refs/heads/dev'])
      const changed = probe(['snapshot'], { env })
      expect(changed.status, changed.stderr).toBe(0)
      expectProbeRefusal(probe(releaseProbe(JSON.parse(changed.stdout).digest, merge), { env }), 'protected base upstream mismatch')
      expect(readFixtureRemoteIdentity(remote)).toEqual(before)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('fetches missing M and fast-forwards stale dev, and omits fetch once tracking is synchronized', () => {
    const { fixtureRoot, work, remote } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const stale = fixtureHead(work)
      const merge = advanceFixtureDev(fixtureRoot, 'merged.txt')
      const remoteBefore = readFixtureRemoteIdentity(remote)
      const opening = probeDigest(probe)
      const remoteAncestry = spawnSync('git', ['merge-base', '--is-ancestor', stale, merge], {
        cwd: remote,
        env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
      })
      expect(remoteAncestry.status).toBe(0)
      expectProbeRefusal(
        probe(releaseProbe(opening, merge)),
        'remote ancestry evidence unavailable',
      )
      expect(
        probeResult(
          probe,
          releaseProbe(opening, merge, 'founder-quiescence', 'clear', 'remote-verified'),
        ),
      ).toEqual({ next: 'FETCH_DEV' })
      runGit(work, [
        'fetch',
        '--no-tags',
        '--no-prune',
        '--no-recurse-submodules',
        '--no-write-fetch-head',
        '--refmap=',
        'origin',
        `${merge}:refs/remotes/origin/dev`,
      ])
      expect(fixtureHead(work, 'refs/remotes/origin/dev')).toBe(merge)
      expect(fixtureHead(work)).toBe(stale)
      expect(readFixtureRemoteIdentity(remote)).toEqual(remoteBefore)
      expect(probeResult(probe, releaseProbe(probeDigest(probe), merge))).toEqual({
        next: 'FAST_FORWARD_DEV',
      })
      runGit(work, ['merge', '--ff-only', '--no-overwrite-ignore', merge])
      expect(probeResult(probe, releaseProbe(probeDigest(probe), merge))).toEqual({ next: 'NO_OP' })
      expect(fixtureHead(work)).toBe(merge)
      expect(readFileSync(join(work, 'merged.txt'), 'utf8')).toBe('incoming fixture file\n')
      expect(readFixtureRemoteIdentity(remote)).toEqual(remoteBefore)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('stops before release on ignored/untracked collision, a divergent tip and unknown dispatch', () => {
    const { fixtureRoot, work, remote } = createFixture(false)
    try {
      const probe = installFixtureProbe(work)
      const merge = advanceFixtureDev(fixtureRoot, 'generated/incoming.txt')
      runGit(work, ['fetch', '--no-tags', '--no-write-fetch-head', 'origin', 'dev'])
      const ignored = join(work, 'generated')
      mkdirSync(ignored)
      writeFileSync(join(ignored, 'incoming.txt'), 'preserve ignored fixture data\n')
      writeFileSync(join(work, '.git', 'info', 'exclude'), '\n/generated/\n', { flag: 'a' })
      const blocked = readFixtureIdentity(work, remote)
      expectProbeRefusal(
        probe(releaseProbe(probeDigest(probe), merge)),
        'collide with ignored or untracked WIP',
      )
      expect(readFixtureIdentity(work, remote)).toEqual(blocked)

      rmSync(join(ignored, 'incoming.txt'))
      runGit(work, ['commit', '--allow-empty', '-m', 'divergent local dev'])
      const divergent = readFixtureIdentity(work, remote)
      expectProbeRefusal(probe(releaseProbe(probeDigest(probe), merge)), 'non-fast-forward')
      expect(readFixtureIdentity(work, remote)).toEqual(divergent)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }

    const synchronized = createFixture(false)
    try {
      const { work, remote } = synchronized
      const probe = installFixtureProbe(work)
      const before = readFixtureIdentity(work, remote)
      expectProbeRefusal(
        probe(releaseProbe(probeDigest(probe), before.head, 'founder-quiescence', 'unknown')),
        'dispatch: unknown',
      )
      expect(readFixtureIdentity(work, remote)).toEqual(before)
    } finally {
      removeOwnedFixtureRoot(synchronized.fixtureRoot)
    }
  })
})

const rootCliProvenanceRequirements = [
  'Root selects a known/approved absolute Git Flow candidate without broad traversal',
  'canonical realpath, regular non-symlink identity, executable access',
  'exact `<absolute path> version` output `2.1.0 (git-flow-next)`',
  'The Root admission receipt records `CLI_PATH_VERIFIED`, the literal path, and exact version output',
  'on failure, record `CLI_PATH_NOT_VERIFIED`',
  'Root passes the literal path to the Writer',
  'Writer independently verifies the same path/version before Stage B PASS',
  'binds it as `GIT_FLOW_BIN` in its scoped shell',
  'Wrong/missing version, alias, or PATH-only lookup blocks mutation',
]

const writerCliHandoffRequirements = [
  'The Writer independently rechecks the same path and literal version output exactly `2.1.0 (git-flow-next)` before Stage B PASS',
  'records its path and version readback in the Stage B receipt before PASS',
  'An unset or unverified path, wrong version, legacy `git-flow` alias, or PATH-only lookup blocks Stage B and mutation',
  "Set `GIT_FLOW_BIN` to the verified absolute path in the current Child's shell and explicitly include it in each guarded command environment",
  'Do not install or download a CLI or change global `PATH` or configuration',
]

const missingRequirements = (source: string, requirements: string[]) =>
  requirements.filter((requirement) => !source.includes(requirement))

const appearsInOrder = (source: string, requirements: string[]) => {
  let previous = -1
  for (const requirement of requirements) {
    const position = source.indexOf(requirement, previous + 1)
    if (position < 0) return false
    previous = position
  }
  return true
}

describe('Git Flow delivery admission', () => {
  it('fails closed for missing or altered Registry and Adapter fixture sources', () => {
    const fixtureRoot = createFixtureRoot()
    const policySources = [
      { name: 'registry', filename: 'harness-policy.json' },
      { name: 'adapter', filename: 'harness-policy.ts' },
    ]

    try {
      for (const { name, filename } of policySources) {
        const path = join(fixtureRoot, filename)
        const trustedBytes = Buffer.from(`trusted ${name} fixture bytes\n`)
        const expectedBlob = createHash('sha1')
          .update(`blob ${trustedBytes.length}\0`)
          .update(trustedBytes)
          .digest('hex')
        const alteredBytes = Buffer.from(`altered ${name} fixture bytes\n`)

        writeFileSync(path, trustedBytes)
        expect(readVerifiedPolicyBlob(path, expectedBlob)).toEqual(trustedBytes)

        writeFileSync(path, alteredBytes)
        expect(() => readVerifiedPolicyBlob(path, expectedBlob)).toThrow(
          'STOP: POLICY_PROVENANCE_MISMATCH',
        )
        expect(() =>
          readVerifiedPolicyBlob(join(fixtureRoot, `missing-${filename}`), expectedBlob),
        ).toThrow('STOP: POLICY_PROVENANCE_MISMATCH')
      }

      const admissionSource = readFileSync(admissionGuardPath, 'utf8')
      expect(admissionSource).toContain(
        'readVerifiedPolicyBlob(policyJsonPath, expectedPolicyBlob)',
      )
      expect(admissionSource).toContain(
        'readVerifiedPolicyBlob(policyAdapterPath, expectedAdapterBlob)',
      )
      expect(() => assertPolicyBlobProvenance(undefined, '0'.repeat(40))).toThrow(
        'STOP: POLICY_PROVENANCE_MISMATCH',
      )
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('runs without dotenv file or vault overrides and disables Vite env discovery', () => {
    const presentOverrides = dotenvOverrideKeys.filter((key) => process.env[key] !== undefined)
    if (presentOverrides.length > 0) {
      throw new Error(`dotenv override variables were not cleared: ${presentOverrides.join(', ')}`)
    }

    const config = readFileSync(vitestConfigPath, 'utf8')
    const setup = readFileSync(vitestSetupPath, 'utf8')
    expect(config).toMatch(/\benvDir\s*:\s*false\b/)
    expect(setup).toContain("import 'dotenv/config'")
    expect(setup).not.toMatch(/DOTENV_CONFIG_|DOTENV_KEY|\.env\./)
  })

  it('cleans up its recorded fixture root when setup fails before returning', () => {
    let failedRoot: string | undefined
    const setupFailure = new Error('synthetic fixture setup failure')

    expect(() =>
      createFixture(false, (fixtureRoot) => {
        failedRoot = fixtureRoot
        throw setupFailure
      }),
    ).toThrow(setupFailure)

    expect(failedRoot).toBeDefined()
    const fixtureRoot = failedRoot
    if (!fixtureRoot) throw new Error('setup-failure fixture root was not recorded')
    expect(existsSync(fixtureRoot)).toBe(false)
    expect(ownedFixtureRoots.has(fixtureRoot)).toBe(false)
  })

  it('refuses cleanup for a path outside its recorded fixture roots', () => {
    const { fixtureRoot, work } = createFixture(false)
    const unownedPath = join(fixtureRoot, 'work')

    try {
      expect(() => removeOwnedFixtureRoot(unownedPath)).toThrow('unowned root')
      expect(existsSync(unownedPath)).toBe(true)
      expect(runGit(work, ['rev-parse', '--show-toplevel']).trim()).toBe(work)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('refuses cleanup after the registered fixture root is replaced', () => {
    const fixtureRoot = createFixtureRoot()
    const registeredRoot = `${fixtureRoot}-registered`
    const original = lstatSync(fixtureRoot, { bigint: true })
    let originalMoved = false
    let replacement: Readonly<{ device: bigint; inode: bigint }> | undefined

    try {
      if (existsSync(registeredRoot)) throw new Error('replacement fixture path already exists')
      renameSync(fixtureRoot, registeredRoot)
      originalMoved = true
      mkdirSync(fixtureRoot)
      const replacementMetadata = lstatSync(fixtureRoot, { bigint: true })
      replacement = { device: replacementMetadata.dev, inode: replacementMetadata.ino }

      expect(() => removeOwnedFixtureRoot(fixtureRoot)).toThrow('changed or noncanonical root')
      expect(existsSync(fixtureRoot)).toBe(true)
      expect(readdirSync(fixtureRoot)).toEqual([])
    } finally {
      if (replacement && existsSync(fixtureRoot)) {
        const current = lstatSync(fixtureRoot, { bigint: true })
        if (
          !current.isDirectory() ||
          current.isSymbolicLink() ||
          current.dev !== replacement.device ||
          current.ino !== replacement.inode ||
          realpathSync(fixtureRoot) !== fixtureRoot ||
          readdirSync(fixtureRoot).length !== 0
        ) {
          throw new Error('replacement fixture cleanup refused changed or nonempty path')
        }
        rmdirSync(fixtureRoot)
      }

      if (originalMoved) {
        if (existsSync(fixtureRoot))
          throw new Error('fixture replacement remains at the registered path')
        const moved = lstatSync(registeredRoot, { bigint: true })
        if (
          !moved.isDirectory() ||
          moved.isSymbolicLink() ||
          moved.dev !== original.dev ||
          moved.ino !== original.ino ||
          realpathSync(registeredRoot) !== registeredRoot
        ) {
          throw new Error('registered fixture root identity changed while displaced')
        }
        renameSync(registeredRoot, fixtureRoot)
      }
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('keeps the required check on both protected branch paths', () => {
    const workflow = readFileSync(workflowPath, 'utf8')
    const devFilters = workflow.match(/^\s+- dev$/gm) ?? []

    expect(workflow).toMatch(/jobs:\s+check:/)
    expect(devFilters).toHaveLength(2)
    expect(workflow).toContain('pnpm install --frozen-lockfile')
    expect(workflow).toContain('pnpm run check')
  })

  it('documents fail-closed admission and PR-controlled finish', () => {
    const skill = readFileSync(skillPath, 'utf8')

    expect(skill).toContain('wrong ref, wrong origin, dirty unowned WIP')
    expect(skill).toContain('Do not run a Git Flow finish command')
    expect(skill).toContain('bypass any required check')
    expect(skill).toContain('GIT_FLOW_BIN')
    expect(skill).toContain('release/*')
    expect(skill).toContain('hotfix/*')
    expect(skill).toContain('ordinary non-force push')
    expect(skill).toContain('command-order sketch, not a standalone or copy-paste shell script')
    for (const [kind, effect] of [
      ['feature', '"$GIT_FLOW_BIN" feature publish'],
      ['release', '"$GIT_FLOW_BIN" release publish'],
      ['hotfix', '"$GIT_FLOW_BIN" hotfix publish'],
    ]) {
      const guard = `admission.ts publish ${kind} &&`
      expect(skill.indexOf(guard)).toBeGreaterThan(-1)
      expect(skill.indexOf(guard)).toBeLessThan(skill.indexOf(effect))
    }
  })

  it('requires absolute verified CLI provenance from Root through guarded commands', () => {
    const delivery = readFileSync(deliveryPath, 'utf8')
    const skill = readFileSync(skillPath, 'utf8')
    const without = (source: string, required: string, replacement: string) =>
      source.replaceAll(required, replacement)

    expect(missingRequirements(delivery, rootCliProvenanceRequirements)).toEqual([])
    expect(missingRequirements(skill, writerCliHandoffRequirements)).toEqual([])

    const negativeFixtures: Array<[string, string[]]> = [
      [
        without(delivery, 'without broad traversal', 'with broad traversal'),
        rootCliProvenanceRequirements,
      ],
      [
        without(
          delivery,
          'exact `<absolute path> version` output `2.1.0 (git-flow-next)`',
          'a compatible version',
        ),
        rootCliProvenanceRequirements,
      ],
      [
        without(skill, 'An unset or unverified path', 'A missing path'),
        writerCliHandoffRequirements,
      ],
      [
        without(skill, 'exactly `2.1.0 (git-flow-next)`', 'a compatible version'),
        writerCliHandoffRequirements,
      ],
      [without(skill, 'legacy `git-flow` alias', 'legacy alias'), writerCliHandoffRequirements],
      [without(skill, 'or PATH-only lookup', 'or lookup'), writerCliHandoffRequirements],
    ]
    expect(negativeFixtures).toHaveLength(6)
    for (const [fixture, requirements] of negativeFixtures) {
      expect(missingRequirements(fixture, requirements).length).toBeGreaterThan(0)
    }
  })

  it('separates initial publish from PR creation and later non-force pushes', () => {
    const delivery = readFileSync(deliveryPath, 'utf8')
    const initialPublishRequirements = [
      'On an unpublished authorized feature, run the matching publish guard, then one pinned `git-flow feature publish`.',
      'This first publish creates the remote topic ref.',
      'Read back the remote branch, correct `origin` upstream, and pushed immutable H before creating the actual PR',
      'Read back PR number, base, H, required check, and review state after PR creation',
      'Never invoke Git Flow publish again on this already-published branch.',
    ]
    const laterPushRequirements = [
      'For later same-Writer in-scope corrections',
      'run the distinct `push` admission guard with fresh per-H proof, then use the explicit ordinary command `GIT_OPTIONAL_LOCKS=0 git push --no-follow-tags --recurse-submodules=no origin HEAD:refs/heads/<current branch>`',
      'Then read back the existing PR, current H/base, required check, and review.',
      'Any new H invalidates old-H CI, Reviewer, receipt, and current-base evidence',
    ]
    expect(missingRequirements(delivery, initialPublishRequirements)).toEqual([])
    expect(missingRequirements(delivery, laterPushRequirements)).toEqual([])
    expect(appearsInOrder(delivery, initialPublishRequirements)).toBe(true)
    expect(appearsInOrder(delivery, laterPushRequirements)).toBe(true)

    const initialPublish = initialPublishRequirements[0]
    const laterPush = laterPushRequirements[1]
    const invalidFixtures = [
      delivery.replace(initialPublish, initialPublish.replace('one pinned', 'two pinned')),
      delivery.replace(
        laterPush,
        laterPush.replace('explicit ordinary command', 'explicit force command'),
      ),
      delivery.replace('Never invoke Git Flow publish again on this already-published branch.', ''),
      delivery.replace('before creating the actual PR', 'after PR creation'),
      delivery.replace('Any new H invalidates old-H CI', 'Any new H preserves old-H CI'),
      delivery.replace(
        laterPush,
        laterPush.replace(
          'run the distinct `push` admission guard with fresh per-H proof, then ',
          '',
        ),
      ),
    ]
    expect(invalidFixtures).toHaveLength(6)
    for (const fixture of invalidFixtures) {
      expect(
        missingRequirements(fixture, [...initialPublishRequirements, ...laterPushRequirements])
          .length,
      ).toBeGreaterThan(0)
    }

    const firstReadback = initialPublishRequirements[3]
    const outOfOrder = delivery
      .replace(initialPublish, '__INITIAL_PUBLISH__')
      .replace(firstReadback, initialPublish)
      .replace('__INITIAL_PUBLISH__', firstReadback)
    expect(appearsInOrder(outOfOrder, initialPublishRequirements)).toBe(false)
  })

  it('makes native CLI execution or its skip reason visible', () => {
    if (nativeGitFlowPath) {
      expect(nativeGitFlowVersion.trim()).toBe('2.1.0 (git-flow-next)')
    } else {
      expect(nativeGitFlowVersion).toBe('')
    }
  })

  it('rejects unsafe admission before invoking native Git Flow', () => {
    const { fixtureRoot, remote, work } = createFixture(false)
    const expectStartRefusal = (kind: 'feature' | 'release' | 'hotfix', expectedError: string) =>
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertGitFlowAdmission('start', kind, work),
        effect: () => runGit(work, ['switch', '-c', `${kind}/4-refused-start-effect`]),
        expectedError,
      })
    const expectPublishRefusal = (
      kind: 'feature' | 'release' | 'hotfix',
      proof: ReturnType<typeof createProof>,
      ref: string,
      expectedError: string,
    ) =>
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertFixtureAdmission('publish', kind, work, remote, proof),
        effect: () => runGit(work, ['push', remote, `HEAD:${ref}`]),
        expectedError,
      })

    try {
      runGit(work, ['remote', 'set-url', 'origin', join(fixtureRoot, 'wrong-origin.git')])
      expectStartRefusal('feature', 'origin is not canonical')

      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      runGit(work, ['config', 'remote.origin.pushurl', join(fixtureRoot, 'wrong-push-origin.git')])
      expectStartRefusal('feature', 'origin push URL is not canonical')

      runGit(work, ['config', '--unset-all', 'remote.origin.pushurl'])
      runGit(work, [
        'config',
        '--add',
        'remote.origin.pushurl',
        'https://github.com/bemoat/web-starter-v2.git',
      ])
      runGit(work, [
        'config',
        '--add',
        'remote.origin.pushurl',
        join(fixtureRoot, 'second-wrong-push-origin.git'),
      ])
      expectStartRefusal('feature', 'origin push URL is not canonical')

      runGit(work, ['config', '--unset-all', 'remote.origin.pushurl'])
      writeFileSync(join(work, '.git', 'info', 'exclude'), '.next/\n.open-next/\n.wrangler/\n', {
        flag: 'a',
      })
      mkdirSync(join(work, '.next'))
      mkdirSync(join(work, '.open-next'))
      mkdirSync(join(work, '.wrangler'))
      writeFileSync(join(work, '.next', 'generated.txt'), 'preserved generated WIP\n')
      writeFileSync(join(work, '.open-next', 'generated.txt'), 'preserved generated WIP\n')
      writeFileSync(join(work, '.wrangler', 'generated.txt'), 'preserved generated WIP\n')
      expect(() => assertGitFlowAdmission('start', 'feature', work)).not.toThrow()

      writeFileSync(join(work, 'tracked.txt'), 'modified tracked content\n')
      expectStartRefusal('feature', 'tracked or unowned WIP is present')
      writeFileSync(join(work, 'tracked.txt'), 'fixture tracked content\n')

      writeFileSync(join(work, 'unowned-wip.txt'), 'preserve this WIP\n')
      expectStartRefusal('feature', 'tracked or unowned WIP is present')

      rmSync(join(work, 'unowned-wip.txt'))
      writeFileSync(join(work, '.git', 'info', 'exclude'), 'ignored-wip.txt\n', { flag: 'a' })
      writeFileSync(join(work, 'ignored-wip.txt'), 'preserve this ignored WIP\n')
      expectStartRefusal('feature', 'tracked or unowned WIP is present')

      rmSync(join(work, 'ignored-wip.txt'))
      runGit(work, ['switch', '-c', 'feature/4-git-flow-fixture'])
      expectStartRefusal('feature', 'feature start requires dev')
      expectStartRefusal('release', 'release start requires dev')
      expectStartRefusal('hotfix', 'hotfix start requires main')
      expect(() =>
        assertFixtureAdmission(
          'publish',
          'feature',
          work,
          remote,
          createProof(work, remote, 'publish', 'feature'),
        ),
      ).not.toThrow()
      expectPublishRefusal(
        'release',
        createProof(work, remote, 'publish', 'feature'),
        'refs/heads/release/4-refused-publish-effect',
        'release publish requires a release branch',
      )
      const featureProofBeforeUpstream = createProof(work, remote, 'publish', 'feature')
      runGit(work, ['config', 'branch.feature/4-git-flow-fixture.remote', 'other'])
      runGit(work, [
        'config',
        'branch.feature/4-git-flow-fixture.merge',
        'refs/heads/feature/4-git-flow-fixture',
      ])
      expectPublishRefusal(
        'feature',
        featureProofBeforeUpstream,
        'refs/heads/feature/4-refused-upstream-effect',
        'first publish requires no existing branch upstream',
      )
      runGit(work, ['config', '--unset-all', 'branch.feature/4-git-flow-fixture.remote'])
      runGit(work, ['config', '--unset-all', 'branch.feature/4-git-flow-fixture.merge'])
      expect(() =>
        assertFixtureAdmission(
          'publish',
          'feature',
          work,
          remote,
          createProof(work, remote, 'publish', 'feature'),
        ),
      ).not.toThrow()
      runGit(work, ['switch', 'dev'])
      expect(() => assertGitFlowAdmission('start', 'release', work)).not.toThrow()
      expectStartRefusal('hotfix', 'hotfix start requires main')
      expectPublishRefusal(
        'feature',
        featureProofBeforeUpstream,
        'refs/heads/feature/4-refused-wrong-branch-effect',
        'feature publish requires a feature branch',
      )
      runGit(work, ['switch', 'main'])
      expect(() => assertGitFlowAdmission('start', 'hotfix', work)).not.toThrow()
      expectStartRefusal('feature', 'feature start requires dev')
      expectStartRefusal('release', 'release start requires dev')
      runGit(work, ['switch', 'dev'])

      writeFileSync(join(work, '.git', 'refs', 'heads', 'dev.lock'), '')
      expectStartRefusal('feature', 'Git lock files are present')
      rmSync(join(work, '.git', 'refs', 'heads', 'dev.lock'))

      const otherWorktree = join(fixtureRoot, 'other-worktree')
      runGit(work, ['worktree', 'add', '--detach', otherWorktree, 'main'])
      expectStartRefusal('feature', 'exactly one canonical worktree is required')
      runGit(work, ['worktree', 'remove', otherWorktree])

      mkdirSync(join(work, 'nested'))
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertGitFlowAdmission('start', 'feature', join(work, 'nested')),
        effect: () => runGit(work, ['switch', '-c', 'feature/4-refused-nested-cwd-effect']),
        expectedError: 'cwd is not the repository root',
      })
      symlinkSync(work, join(fixtureRoot, 'repository-link'), 'dir')
      expect(() =>
        assertGitFlowAdmission('start', 'feature', join(fixtureRoot, 'repository-link')),
      ).not.toThrow()
      symlinkSync(join(work, 'nested'), join(fixtureRoot, 'nested-link'), 'dir')
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertGitFlowAdmission('start', 'feature', join(fixtureRoot, 'nested-link')),
        effect: () => runGit(work, ['switch', '-c', 'feature/4-refused-symlink-cwd-effect']),
        expectedError: 'cwd is not the repository root',
      })
      expect(runGit(work, ['branch', '--list', 'feature/4-wrong-ref']).trim()).toBe('')
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('requires current, complete publish proof before first remote publication', () => {
    const { fixtureRoot, remote, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      runGit(work, ['switch', '-c', 'feature/70-proof-fixture'])

      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertGitFlowAdmission('publish', 'feature', work),
        effect: () => runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-no-proof-effect']),
        expectedError: 'publish/push proof is required',
      })
      expect(() => parsePublishProof('{', 'publish', 'feature')).toThrow('not valid JSON')
      expect(() =>
        parsePublishProof('{"schema_version":1,"schema_version":1}', 'publish', 'feature'),
      ).toThrow('duplicate keys or noncanonical encoding')

      const proof = createProof(work, remote, 'publish', 'feature')
      expect(() => parsePublishProof(JSON.stringify(proof), 'publish', 'feature')).not.toThrow()
      const untrustedField = 'privateCredentialValue'
      const malformed = JSON.stringify({ ...proof, [untrustedField]: 'field' })
      let unknownFieldError: unknown
      try {
        parsePublishProof(malformed, 'publish', 'feature')
      } catch (error) {
        unknownFieldError = error
      }
      expect(unknownFieldError).toBeInstanceOf(Error)
      expect((unknownFieldError as Error).message).toBe('proof contains an unsupported field')
      expect((unknownFieldError as Error).message).not.toContain(untrustedField)

      const supportedTaskModes = [
        {
          mode: 'PR_FIRST_FINAL_HEAD',
          reviewer_child: 'NOT_REQUIRED_LEGACY_MODE',
          reviewer_verdict: 'LEGACY_PR_FIRST_AUTHORIZED',
        },
        {
          mode: 'PRE_PUBLISH_CANDIDATE_PILOT',
          reviewer_child: 'reviewer-fixture',
          reviewer_verdict: 'PRE_PR_REVIEW_PASS',
        },
        {
          mode: 'MANDATORY_PRE_PUBLISH',
          reviewer_child: 'reviewer-fixture',
          reviewer_verdict: 'PRE_PR_REVIEW_PASS',
        },
      ] as const
      const supportedKinds = ['feature', 'release', 'hotfix'] as const
      const supportedActions = ['publish', 'push'] as const
      for (const taskMode of supportedTaskModes) {
        for (const action of supportedActions) {
          for (const kind of supportedKinds) {
            const fixture = {
              ...proof,
              ...taskMode,
              task_scope: 'SOURCE',
              kind,
              action,
              ref: `refs/heads/${kind}/fixture`,
              upstream: `origin/${kind}/fixture`,
              remote_ref: action === 'publish' ? 'ABSENT' : '1'.repeat(40),
            }
            expect(() => parsePublishProof(JSON.stringify(fixture), action, kind)).not.toThrow()

            const otherAction = action === 'publish' ? 'push' : 'publish'
            expect(() => parsePublishProof(JSON.stringify(fixture), otherAction, kind)).toThrow(
              'proof action or kind does not match Guard',
            )
            const otherKind = kind === 'feature' ? 'release' : 'feature'
            expect(() => parsePublishProof(JSON.stringify(fixture), action, otherKind)).toThrow(
              'proof action or kind does not match Guard',
            )
          }
        }
      }

      // This fixture proves only that authority URLs cannot be rebound to another Issue.
      // It does not model or assert the live historical PR #89 state.
      const crossIssueInput = createProofInput(work, remote, 'publish', 'feature', { issue: '89' })
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => runGitFlowAdmissionInput('publish', 'feature', work, crossIssueInput),
        effect: () =>
          runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-cross-issue-effect']),
        expectedError: 'proof authority URLs must identify exact comments on its Issue',
      })

      const unsupportedModeInput = JSON.stringify({ ...proof, mode: 'UNSELECTED_MODE' })
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => runGitFlowAdmissionInput('publish', 'feature', work, unsupportedModeInput),
        effect: () =>
          runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-unsupported-mode-effect']),
        expectedError: 'proof mode is unsupported',
      })
      const failedReviewInput = JSON.stringify({
        ...proof,
        mode: 'MANDATORY_PRE_PUBLISH',
        reviewer_child: 'reviewer-fixture',
        reviewer_verdict: 'FAIL',
      })
      let failedReviewRemoteReads = 0
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () =>
          runGitFlowAdmissionInput('publish', 'feature', work, failedReviewInput, {
            readRemoteRef: (url, ref) => {
              failedReviewRemoteReads += 1
              return fixtureTransport(work, remote).readRemoteRef(url, ref)
            },
          }),
        effect: () =>
          runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-failed-review-effect']),
        expectedError: 'candidate Reviewer PASS is required',
      })
      expect(failedReviewRemoteReads).toBe(0)
      expect(() =>
        parsePublishProof(JSON.stringify({ ...proof, root_readback: '' }), 'publish', 'feature'),
      ).toThrow('proof evidence fields must not be empty')

      const duplicateField = JSON.stringify(proof).replace(
        '"issue":"70"',
        '"issue":"70","issue":"70"',
      )
      expect(() => parsePublishProof(duplicateField, 'publish', 'feature')).toThrow(
        'duplicate keys or noncanonical encoding',
      )
      expect(() => parsePublishProof(' '.repeat(32 * 1024 + 1), 'publish', 'feature')).toThrow(
        'too large',
      )

      const staleHead = createProof(work, remote, 'publish', 'feature', { head: '0'.repeat(40) })
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertFixtureAdmission('publish', 'feature', work, remote, staleHead),
        effect: () =>
          runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-stale-head-effect']),
        expectedError: 'proof H does not match current HEAD',
      })

      const wrongFingerprint = `${proof.diff_fingerprint.slice(0, -1)}${
        proof.diff_fingerprint.endsWith('0') ? '1' : '0'
      }`
      const staleFingerprint = createProof(work, remote, 'publish', 'feature', {
        diff_fingerprint: wrongFingerprint,
      })
      const wrongTree = createProof(work, remote, 'publish', 'feature', { tree: '0'.repeat(40) })
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertFixtureAdmission('publish', 'feature', work, remote, staleFingerprint),
        effect: () =>
          runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-stale-fingerprint-effect']),
        expectedError: 'proof changed-path/mode/blob fingerprint is stale',
      })
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertFixtureAdmission('publish', 'feature', work, remote, wrongTree),
        effect: () =>
          runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-wrong-tree-effect']),
        expectedError: 'proof tree does not match current HEAD',
      })
      const staleReviewedBase = createProof(work, remote, 'publish', 'feature', {
        reviewed_base: '0'.repeat(40),
      })
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertFixtureAdmission('publish', 'feature', work, remote, staleReviewedBase),
        effect: () =>
          runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-stale-base-effect']),
        expectedError: 'proof reviewed/current base does not match live protected base',
      })
      const staleMergeBase = createProof(work, remote, 'publish', 'feature', {
        merge_base: '0'.repeat(40),
      })
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertFixtureAdmission('publish', 'feature', work, remote, staleMergeBase),
        effect: () =>
          runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-stale-merge-base-effect']),
        expectedError: 'proof merge base is stale',
      })

      const sameReviewer = JSON.stringify({
        ...proof,
        mode: 'MANDATORY_PRE_PUBLISH',
        reviewer_child: proof.writer_child,
        reviewer_verdict: 'PRE_PR_REVIEW_PASS',
      })
      expect(() => parsePublishProof(sameReviewer, 'publish', 'feature')).toThrow(
        'distinct Writer and Reviewer children',
      )

      const existingTopic = `refs/heads/feature/70-proof-fixture`
      runGit(work, ['push', remote, `HEAD:${existingTopic}`])
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () =>
          assertFixtureAdmission(
            'publish',
            'feature',
            work,
            remote,
            createProof(work, remote, 'publish', 'feature'),
          ),
        effect: () => runGit(work, ['push', remote, `HEAD:${existingTopic}`]),
        expectedError: 'first publish requires the remote topic ref to be absent',
      })
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('admits each supported proof mode, kind, and action through disposable guards', () => {
    const taskModes = [
      {
        mode: 'PR_FIRST_FINAL_HEAD',
        reviewer_child: 'NOT_REQUIRED_LEGACY_MODE',
        reviewer_verdict: 'LEGACY_PR_FIRST_AUTHORIZED',
      },
      {
        mode: 'PRE_PUBLISH_CANDIDATE_PILOT',
        reviewer_child: 'reviewer-fixture',
        reviewer_verdict: 'PRE_PR_REVIEW_PASS',
      },
      {
        mode: 'MANDATORY_PRE_PUBLISH',
        reviewer_child: 'reviewer-fixture',
        reviewer_verdict: 'PRE_PR_REVIEW_PASS',
      },
    ] as const
    const kinds = ['feature', 'release', 'hotfix'] as const
    const actions = ['publish', 'push'] as const

    // These synthetic mode values exercise schema and guard fixtures only; none selects a real task mode.
    for (const taskMode of taskModes) {
      for (const kind of kinds) {
        for (const action of actions) {
          const { fixtureRoot, remote, work } = createFixture(false)
          const branch = `${kind}/70-${taskMode.mode.toLowerCase()}-${action}-fixture`
          const topicRef = `refs/heads/${branch}`

          try {
            runGit(work, [
              'remote',
              'set-url',
              'origin',
              'https://github.com/bemoat/web-starter-v2.git',
            ])
            if (kind === 'hotfix') runGit(work, ['switch', '--detach', 'origin/main'])
            else runGit(work, ['switch', 'dev'])
            runGit(work, ['switch', '-c', branch])

            let remoteHead: string | null = null
            if (action === 'push') {
              runGit(work, [
                'commit',
                '--allow-empty',
                '-m',
                `fixture ${kind} ${action} published head`,
              ])
              remoteHead = runGit(work, ['rev-parse', 'HEAD']).trim()
              runGit(work, ['push', remote, `HEAD:${topicRef}`])
              runGit(work, ['update-ref', `refs/remotes/origin/${branch}`, remoteHead])
              runGit(work, ['config', `branch.${branch}.remote`, 'origin'])
              runGit(work, ['config', `branch.${branch}.merge`, topicRef])
              runGit(work, ['commit', '--allow-empty', '-m', `fixture ${kind} ${action} new head`])
            }

            const proofInput = createProofInput(work, remote, action, kind, {
              ...taskMode,
              findings: `synthetic ${taskMode.mode} guard fixture`,
              no_mutation: 'fixture Reviewer state unchanged',
            })
            const state = runGitFlowAdmissionInput(
              action,
              kind,
              work,
              proofInput,
              fixtureTransport(work, remote),
            )

            expect(state.branch).toBe(branch)
            expect(state.liveBaseHead).toBeTruthy()
            if (action === 'publish') {
              expect(state.liveRemoteBranchHead).toBeNull()
              expect(state.upstream).toBeNull()
            } else {
              expect(state.liveRemoteBranchHead).toBe(remoteHead)
              expect(state.remoteHeadIsAncestor).toBe(true)
              expect(state.upstream).toEqual({ remote: 'origin', ref: topicRef })
            }
          } finally {
            removeOwnedFixtureRoot(fixtureRoot)
          }
        }
      }
    }
  }, 30_000)

  it('admits only scoped NON_SOURCE candidate release and hotfix guards', () => {
    const candidateModes = [
      {
        mode: 'PRE_PUBLISH_CANDIDATE_PILOT',
        reviewer_child: 'reviewer-fixture',
        reviewer_verdict: 'PRE_PR_REVIEW_PASS',
      },
      {
        mode: 'MANDATORY_PRE_PUBLISH',
        reviewer_child: 'reviewer-fixture',
        reviewer_verdict: 'PRE_PR_REVIEW_PASS',
      },
    ] as const

    // Synthetic proof values exercise the authorized Work Order §3 schema case only.
    for (const taskMode of candidateModes) {
      for (const kind of ['release', 'hotfix'] as const) {
        for (const action of ['publish', 'push'] as const) {
          const { fixtureRoot, remote, work } = createFixture(false)
          const branch = `${kind}/70-nonsource-${taskMode.mode.toLowerCase()}-${action}-fixture`
          const topicRef = `refs/heads/${branch}`

          try {
            runGit(work, [
              'remote',
              'set-url',
              'origin',
              'https://github.com/bemoat/web-starter-v2.git',
            ])
            if (kind === 'hotfix') runGit(work, ['switch', '--detach', 'origin/main'])
            else runGit(work, ['switch', 'dev'])
            runGit(work, ['switch', '-c', branch])

            let remoteHead: string | null = null
            if (action === 'push') {
              runGit(work, [
                'commit',
                '--allow-empty',
                '-m',
                `fixture NON_SOURCE ${kind} published head`,
              ])
              remoteHead = runGit(work, ['rev-parse', 'HEAD']).trim()
              runGit(work, ['push', remote, `HEAD:${topicRef}`])
              runGit(work, ['update-ref', `refs/remotes/origin/${branch}`, remoteHead])
              runGit(work, ['config', `branch.${branch}.remote`, 'origin'])
              runGit(work, ['config', `branch.${branch}.merge`, topicRef])
              runGit(work, ['commit', '--allow-empty', '-m', `fixture NON_SOURCE ${kind} new head`])
            }

            const proofInput = createProofInput(work, remote, action, kind, {
              ...taskMode,
              task_scope: 'NON_SOURCE',
              findings: `synthetic authorized NON_SOURCE ${kind} candidate fixture`,
              no_mutation: 'fixture Reviewer state unchanged',
            })
            const state = runGitFlowAdmissionInput(
              action,
              kind,
              work,
              proofInput,
              fixtureTransport(work, remote),
            )

            expect(state.branch).toBe(branch)
            expect(state.liveBaseHead).toBeTruthy()
            if (action === 'publish') {
              expect(state.liveRemoteBranchHead).toBeNull()
              expect(state.upstream).toBeNull()
            } else {
              expect(state.liveRemoteBranchHead).toBe(remoteHead)
              expect(state.remoteHeadIsAncestor).toBe(true)
              expect(state.upstream).toEqual({ remote: 'origin', ref: topicRef })
            }
          } finally {
            removeOwnedFixtureRoot(fixtureRoot)
          }
        }
      }
    }

    const { fixtureRoot, remote, work } = createFixture(false)
    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      runGit(work, ['switch', 'dev'])
      runGit(work, ['switch', '-c', 'feature/70-nonsource-candidate-refusal-fixture'])
      const proofInput = createProofInput(work, remote, 'publish', 'feature', {
        mode: 'PRE_PUBLISH_CANDIDATE_PILOT',
        task_scope: 'NON_SOURCE',
        reviewer_child: 'reviewer-fixture',
        reviewer_verdict: 'PRE_PR_REVIEW_PASS',
      })
      const headBefore = runGit(work, ['rev-parse', 'HEAD']).trim()
      const statusBefore = runGit(work, ['status', '--porcelain', '--untracked-files=all'])
      const remoteRefsBefore = readFixtureRemoteRefs(work, remote)
      let remoteReads = 0

      expect(() =>
        runGitFlowAdmissionInput('publish', 'feature', work, proofInput, {
          readRemoteRef: (url, ref) => {
            remoteReads += 1
            return fixtureTransport(work, remote).readRemoteRef(url, ref)
          },
        }),
      ).toThrow('candidate NON_SOURCE mode is limited to release or hotfix')
      expect(remoteReads).toBe(0)
      expect(runGit(work, ['rev-parse', 'HEAD']).trim()).toBe(headBefore)
      expect(runGit(work, ['status', '--porcelain', '--untracked-files=all'])).toBe(statusBefore)
      expect([...readFixtureRemoteRefs(work, remote).entries()].sort()).toEqual(
        [...remoteRefsBefore.entries()].sort(),
      )
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('guards and dispatches only the candidate first-publish ref effect', () => {
    const { fixtureRoot, remote, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      runGit(work, ['switch', '-c', 'feature/70-candidate-publish-fixture'])
      const remoteRef = 'refs/heads/feature/70-candidate-publish-fixture'
      const proofInput = createProofInput(work, remote, 'publish', 'feature', {
        mode: 'MANDATORY_PRE_PUBLISH',
        reviewer_child: 'reviewer-fixture',
        reviewer_verdict: 'PRE_PR_REVIEW_PASS',
        findings: 'candidate review passed on committed fixture H',
        no_mutation: 'fixture Reviewer state unchanged',
      })
      const remoteRefsBefore = readFixtureRemoteRefs(work, remote)
      const remoteBefore = runGit(work, ['ls-remote', '--heads', remote, remoteRef]).trim()
      let remoteReads = 0
      const state = runGitFlowAdmissionInput('publish', 'feature', work, proofInput, {
        readRemoteRef: (url, ref) => {
          remoteReads += 1
          return fixtureTransport(work, remote).readRemoteRef(url, ref)
        },
      })

      expect(state.branch).toBe('feature/70-candidate-publish-fixture')
      expect(state.liveRemoteBranchHead).toBeNull()
      expect(remoteReads).toBe(2)
      expect(runGit(work, ['ls-remote', '--heads', remote, remoteRef]).trim()).toBe(remoteBefore)

      const publishedHead = runGit(work, ['rev-parse', 'HEAD']).trim()
      runGit(work, [
        'push',
        '--no-follow-tags',
        '--recurse-submodules=no',
        remote,
        `HEAD:${remoteRef}`,
      ])
      const expectedRemoteRefs = new Map(remoteRefsBefore)
      expectedRemoteRefs.set(remoteRef, publishedHead)
      expect([...readFixtureRemoteRefs(work, remote).entries()].sort()).toEqual(
        [...expectedRemoteRefs.entries()].sort(),
      )
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('guards and dispatches only the candidate later-push ref effect', () => {
    const { fixtureRoot, remote, work } = createFixture(false)
    const branch = 'feature/70-candidate-push-fixture'
    const remoteRef = `refs/heads/${branch}`

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      runGit(work, ['switch', '-c', branch])
      runGit(work, ['commit', '--allow-empty', '-m', 'fixture candidate push base'])
      const remoteHead = runGit(work, ['rev-parse', 'HEAD']).trim()
      runGit(work, ['push', remote, `HEAD:${remoteRef}`])
      runGit(work, ['update-ref', `refs/remotes/origin/${branch}`, remoteHead])
      runGit(work, ['config', `branch.${branch}.remote`, 'origin'])
      runGit(work, ['config', `branch.${branch}.merge`, remoteRef])
      runGit(work, ['commit', '--allow-empty', '-m', 'fixture candidate push head'])

      const proofInput = createProofInput(work, remote, 'push', 'feature', {
        mode: 'PRE_PUBLISH_CANDIDATE_PILOT',
        reviewer_child: 'reviewer-fixture',
        reviewer_verdict: 'PRE_PR_REVIEW_PASS',
        findings: 'candidate review passed on committed fixture H',
        no_mutation: 'fixture Reviewer state unchanged',
      })
      const remoteRefsBefore = readFixtureRemoteRefs(work, remote)
      const remoteBefore = runGit(work, ['ls-remote', '--heads', remote, remoteRef]).trim()
      const headBefore = runGit(work, ['rev-parse', 'HEAD']).trim()
      const statusBefore = runGit(work, ['status', '--porcelain', '--untracked-files=all'])
      let remoteReads = 0
      const state = runGitFlowAdmissionInput('push', 'feature', work, proofInput, {
        readRemoteRef: (url, ref) => {
          remoteReads += 1
          return fixtureTransport(work, remote).readRemoteRef(url, ref)
        },
      })

      expect(state.remoteHeadIsAncestor).toBe(true)
      expect(state.liveRemoteBranchHead).toBe(remoteHead)
      expect(remoteReads).toBe(2)
      expect(runGit(work, ['rev-parse', 'HEAD']).trim()).toBe(headBefore)
      expect(runGit(work, ['status', '--porcelain', '--untracked-files=all'])).toBe(statusBefore)
      expect(runGit(work, ['ls-remote', '--heads', remote, remoteRef]).trim()).toBe(remoteBefore)

      const pushedHead = runGit(work, ['rev-parse', 'HEAD']).trim()
      runGit(work, [
        'push',
        '--no-follow-tags',
        '--recurse-submodules=no',
        remote,
        `HEAD:refs/heads/${branch}`,
      ])
      const expectedRemoteRefs = new Map(remoteRefsBefore)
      expectedRemoteRefs.set(remoteRef, pushedHead)
      expect([...readFixtureRemoteRefs(work, remote).entries()].sort()).toEqual(
        [...expectedRemoteRefs.entries()].sort(),
      )
      expect(runGit(work, ['rev-parse', 'HEAD']).trim()).toBe(headBefore)
      expect(runGit(work, ['status', '--porcelain', '--untracked-files=all'])).toBe(statusBefore)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('rejects local and effective push hazards before any remote read', () => {
    const { fixtureRoot, remote, work } = createFixture(false)
    const branch = 'feature/70-local-first-fixture'

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      runGit(work, ['switch', '-c', branch])
      const proofInput = createProofInput(work, remote, 'publish', 'feature')
      let remoteReads = 0
      const dependencies = {
        readRemoteRef: (url: string, ref: string) => {
          remoteReads += 1
          return fixtureTransport(work, remote).readRemoteRef(url, ref)
        },
      }
      const attempt = (expected: string) => {
        remoteReads = 0
        expectGuardDenialBeforeFixtureEffect({
          cwd: work,
          remote,
          guard: () =>
            runGitFlowAdmissionInput('publish', 'feature', work, proofInput, dependencies),
          effect: () => runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-hazard-effect']),
          expectedError: expected,
        })
        expect(remoteReads).toBe(0)
      }

      runGit(work, ['config', '--add', 'remote.origin.url', 'https://example.invalid/second.git'])
      attempt('origin fetch URL is not canonical and singular')
      runGit(work, ['config', '--unset-all', 'remote.origin.url'])
      runGit(work, ['config', 'remote.origin.url', 'https://github.com/bemoat/web-starter-v2.git'])

      writeFileSync(join(work, 'unowned-wip.txt'), 'fixture WIP\n')
      attempt('tracked or unowned WIP is present')
      rmSync(join(work, 'unowned-wip.txt'))

      const indexLock = join(work, '.git', 'index.lock')
      writeFileSync(indexLock, 'fixture lock')
      attempt('Git lock files are present')
      rmSync(indexLock)

      const otherWorktree = join(fixtureRoot, 'other-worktree')
      runGit(work, ['worktree', 'add', '--detach', otherWorktree, 'HEAD'])
      attempt('exactly one canonical worktree is required')
      runGit(work, ['worktree', 'remove', otherWorktree])

      configureOriginRewrite(work, remote)
      attempt('effective origin fetch URL is not canonical and singular')
      runGit(work, ['config', '--unset-all', `url.${remote}.insteadOf`])

      runGit(work, [
        'config',
        `url.${remote}.pushInsteadOf`,
        'https://github.com/bemoat/web-starter-v2.git',
      ])
      attempt('effective origin push URL is not canonical and singular')
      runGit(work, ['config', '--unset-all', `url.${remote}.pushInsteadOf`])

      runGit(work, ['config', 'remote.origin.pushurl', remote])
      attempt('origin push URL is not canonical and singular')
      runGit(work, ['config', '--unset-all', 'remote.origin.pushurl'])

      const pushOverrides = [
        [
          'remote.origin.push',
          '+refs/heads/*:refs/heads/*',
          'remote.origin.push refspecs are not permitted',
        ],
        ['remote.origin.mirror', 'true', 'remote.origin.mirror must not widen pushes'],
        [`branch.${branch}.pushRemote`, 'elsewhere', 'branch-specific pushRemote is not permitted'],
        ['remote.pushDefault', 'elsewhere', 'remote.pushDefault is not permitted'],
        ['push.followTags', 'true', 'push.followTags must not widen pushes'],
        ['push.recurseSubmodules', 'on-demand', 'push.recurseSubmodules must be unset or no'],
      ]
      for (const [key, value, expected] of pushOverrides) {
        runGit(work, ['config', key, value])
        attempt(expected)
        runGit(work, ['config', '--unset-all', key])
      }

      const booleanPushOptions = [
        {
          key: 'remote.origin.mirror',
          section: 'remote "origin"',
          name: 'mirror',
          enabledMessage: 'remote.origin.mirror must not widen pushes',
          invalidMessage: 'remote.origin.mirror must be a valid Git boolean',
        },
        {
          key: 'push.followTags',
          section: 'push',
          name: 'followTags',
          enabledMessage: 'push.followTags must not widen pushes',
          invalidMessage: 'push.followTags must be a valid Git boolean',
        },
      ]
      for (const option of booleanPushOptions) {
        writeFileSync(join(work, '.git', 'config'), `\n[${option.section}]\n\t${option.name}\n`, {
          flag: 'a',
        })
        attempt(option.enabledMessage)
        runGit(work, ['config', '--unset-all', option.key])

        runGit(work, ['config', option.key, '2'])
        attempt(option.enabledMessage)
        runGit(work, ['config', '--unset-all', option.key])

        runGit(work, ['config', option.key, 'not-a-git-boolean'])
        attempt(option.invalidMessage)
        runGit(work, ['config', '--unset-all', option.key])
      }
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('invalidates first-publish proof after live protected-base drift', () => {
    const { fixtureRoot, remote, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      runGit(work, ['switch', '-c', 'feature/70-base-drift-fixture'])
      const proof = createProof(work, remote, 'publish', 'feature')
      const featureHead = runGit(work, ['rev-parse', 'HEAD']).trim()

      runGit(work, ['switch', 'dev'])
      runGit(work, ['commit', '--allow-empty', '-m', 'fixture protected base advances'])
      runGit(work, ['push', remote, 'dev'])
      runGit(work, ['switch', 'feature/70-base-drift-fixture'])

      expect(runGit(work, ['rev-parse', 'HEAD']).trim()).toBe(featureHead)
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertFixtureAdmission('publish', 'feature', work, remote, proof),
        effect: () =>
          runGit(work, ['push', remote, 'HEAD:refs/heads/feature/70-base-drift-fixture']),
        expectedError: 'proof reviewed/current base does not match live protected base',
      })
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('rejects stale later-push proof after a new head without changing refs or WIP', () => {
    const { fixtureRoot, remote, work } = createFixture(false)
    const branch = 'feature/70-stale-push-fixture'
    const remoteRef = `refs/heads/${branch}`

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      runGit(work, ['switch', '-c', branch])
      runGit(work, ['commit', '--allow-empty', '-m', 'fixture publish head'])
      const publishedHead = runGit(work, ['rev-parse', 'HEAD']).trim()
      runGit(work, ['push', remote, `HEAD:${remoteRef}`])
      runGit(work, ['update-ref', `refs/remotes/origin/${branch}`, publishedHead])
      runGit(work, ['config', `branch.${branch}.remote`, 'origin'])
      runGit(work, ['config', `branch.${branch}.merge`, remoteRef])
      const proof = createProof(work, remote, 'push', 'feature')

      runGit(work, ['commit', '--allow-empty', '-m', 'fixture later head'])
      expectGuardDenialBeforeFixtureEffect({
        cwd: work,
        remote,
        guard: () => assertFixtureAdmission('push', 'feature', work, remote, proof),
        effect: () => runGit(work, ['push', remote, `HEAD:${remoteRef}`]),
        expectedError: 'proof H does not match current HEAD',
      })
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('fingerprints harmless documentation reflow and rename changes', () => {
    const { fixtureRoot, remote, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      runGit(work, ['switch', '-c', 'feature/70-docs-fingerprint-fixture'])
      mkdirSync(join(work, 'docs'))
      const sourcePath = join(work, 'docs', 'guide.md')
      const renamedPath = join(work, 'docs', 'reference.md')
      const sourceMarkdown =
        '# Fixture Guide\n\nUse this guide for the fixture. It demonstrates the stable link target.\n\n[Home](../tracked.txt)\n'
      writeFileSync(sourcePath, sourceMarkdown)
      runGit(work, ['add', 'docs/guide.md'])
      runGit(work, ['commit', '-m', 'fixture source markdown guide'])
      const proof = createProof(work, remote, 'publish', 'feature')
      const sourceStructure = {
        heading: sourceMarkdown.match(/^# .+$/m)?.[0],
        link: sourceMarkdown.match(/\[Home\]\(([^)]+)\)/)?.[1],
      }

      renameSync(sourcePath, renamedPath)
      const reflowedMarkdown =
        '# Fixture Guide\n\nUse this guide for the\nfixture. It demonstrates the stable link target.\n\n[Home](../tracked.txt)\n'
      writeFileSync(renamedPath, reflowedMarkdown)
      runGit(work, ['add', '--all'])
      runGit(work, ['commit', '-m', 'fixture documentation reflow and rename'])

      const changedStructure = {
        heading: reflowedMarkdown.match(/^# .+$/m)?.[0],
        link: reflowedMarkdown.match(/\[Home\]\(([^)]+)\)/)?.[1],
      }
      expect(changedStructure).toEqual(sourceStructure)
      const changed = readGitFlowAdmissionState(work, 'publish', 'feature', {
        dependencies: fixtureTransport(work, remote),
      })
      expect(changed.diffFingerprint).not.toBe(proof.diff_fingerprint)
      expect(() => assertFixtureAdmission('publish', 'feature', work, remote, proof)).toThrow(
        'proof H does not match current HEAD',
      )
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('stops on a present index.lock and admits only after a fresh lock-free check', () => {
    const { fixtureRoot, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      const indexLock = join(work, '.git', 'index.lock')
      writeFileSync(indexLock, 'fixture lock')
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'Git lock files are present',
      )

      rmSync(indexLock)
      expect(() => assertGitFlowAdmission('start', 'feature', work)).not.toThrow()
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('disables optional Git index refreshes during admission diagnostics', () => {
    const { fixtureRoot, work } = createFixture(false)
    const wrapperDir = join(fixtureRoot, 'git-wrapper')
    const wrapperPath = join(wrapperDir, 'git')
    const environmentLog = join(fixtureRoot, 'git-optional-locks.log')
    const realGit = execFileSync('which', ['git'], { encoding: 'utf8' }).trim()
    const originalPath = process.env.PATH
    const originalOptionalLocks = process.env.GIT_OPTIONAL_LOCKS
    const originalLog = process.env.GIT_OPTIONAL_LOCKS_LOG

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      mkdirSync(wrapperDir)
      writeFileSync(
        wrapperPath,
        `#!/bin/sh\nprintf '%s\\n' "${'${GIT_OPTIONAL_LOCKS-unset}'}" >> "${'${GIT_OPTIONAL_LOCKS_LOG}'}"\nexec "${realGit}" "$@"\n`,
      )
      chmodSync(wrapperPath, 0o755)
      process.env.PATH = `${wrapperDir}${delimiter}${originalPath ?? ''}`
      process.env.GIT_OPTIONAL_LOCKS = '1'
      process.env.GIT_OPTIONAL_LOCKS_LOG = environmentLog

      expect(() => assertGitFlowAdmission('start', 'feature', work)).not.toThrow()
      const observed = readFileSync(environmentLog, 'utf8').trim().split(/\r?\n/)
      expect(observed.length).toBeGreaterThan(0)
      expect(new Set(observed)).toEqual(new Set(['0']))
    } finally {
      if (originalPath === undefined) delete process.env.PATH
      else process.env.PATH = originalPath
      if (originalOptionalLocks === undefined) delete process.env.GIT_OPTIONAL_LOCKS
      else process.env.GIT_OPTIONAL_LOCKS = originalOptionalLocks
      if (originalLog === undefined) delete process.env.GIT_OPTIONAL_LOCKS_LOG
      else process.env.GIT_OPTIONAL_LOCKS_LOG = originalLog
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('admits a safe exact root .env by metadata without a Founder flag', () => {
    const { fixtureRoot, remote, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      writeFileSync(join(work, '.git', 'info', 'exclude'), '\n.env\n.env.*\n', { flag: 'a' })
      writeFileSync(join(work, '.env'), 'synthetic fixture value\n', { mode: 0o600 })

      expect(() => assertGitFlowAdmission('start', 'feature', work)).not.toThrow()
      runGit(work, ['switch', '-c', 'feature/git-flow-env-fixture'])
      expect(() =>
        assertFixtureAdmission(
          'publish',
          'feature',
          work,
          remote,
          createProof(work, remote, 'publish', 'feature'),
        ),
      ).not.toThrow()
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('rejects unsafe root .env metadata and env variants', () => {
    const { fixtureRoot, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      writeFileSync(join(work, '.git', 'info', 'exclude'), '\n.env\n.env.*\n', { flag: 'a' })
      writeFileSync(join(work, '.env'), 'synthetic fixture value\n', { mode: 0o600 })
      expect(() => assertGitFlowAdmission('start', 'feature', work)).not.toThrow()

      chmodSync(join(work, '.env'), 0o666)
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )
      chmodSync(join(work, '.env'), 0o600)

      const hardLink = join(fixtureRoot, 'env-hard-link')
      linkSync(join(work, '.env'), hardLink)
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )
      rmSync(hardLink)

      rmSync(join(work, '.env'))
      const symlinkTarget = join(fixtureRoot, 'env-symlink-target')
      writeFileSync(symlinkTarget, 'synthetic fixture value\n', { mode: 0o600 })
      symlinkSync(symlinkTarget, join(work, '.env'))
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )

      rmSync(join(work, '.env'))
      writeFileSync(join(work, '.env.local'), 'synthetic fixture value\n', { mode: 0o600 })
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )

      rmSync(join(work, '.env.local'))
      mkdirSync(join(work, '.env'))
      writeFileSync(join(work, '.env', 'nested.local'), 'synthetic path fixture\n')
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('requires a protected base upstream and an exact local remote-tracking ref', () => {
    const { fixtureRoot, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      expect(() => assertGitFlowAdmission('start', 'release', work)).not.toThrow()

      runGit(work, ['config', 'branch.dev.remote', 'other'])
      expect(() => assertGitFlowAdmission('start', 'release', work)).toThrow(
        'release start requires origin/dev upstream',
      )
      runGit(work, ['config', 'branch.dev.remote', 'origin'])

      runGit(work, ['commit', '--allow-empty', '-m', 'fixture local dev ahead'])
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'feature start requires local dev to match origin/dev',
      )
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  })

  it('binds proof-free start to each consumer protected Registry and live base', () => {
    for (const origin of ['https://github.com/acme/consumer.git', 'https://github.com/other-org/second.git']) {
      const { fixtureRoot, remote, work } = createFixture(false)
      const seed = join(fixtureRoot, 'seed')
      const baseName = origin.includes('other-org') ? 'integration' : 'dev'
      try {
        if (baseName !== 'dev') {
          runGit(seed, ['branch', '-m', baseName])
          runGit(seed, ['push', 'origin', baseName])
          runGit(work, ['fetch', 'origin', baseName])
          runGit(work, ['switch', '--track', '-c', baseName, `origin/${baseName}`])
        }
        const registry = readFileSync(resolve('.agents/harness-policy.json'), 'utf8')
          .replace(canonicalFixtureOrigin, origin)
        mkdirSync(join(seed, '.agents'), { recursive: true })
        writeFileSync(join(seed, '.agents/harness-policy.json'), registry)
        runGit(seed, ['add', '.agents/harness-policy.json'])
        runGit(seed, ['commit', '-m', 'protected consumer registry'])
        runGit(seed, ['push', 'origin', baseName])
        runGit(work, ['fetch', 'origin', baseName])
        runGit(work, ['merge', '--ff-only', `origin/${baseName}`])
        runGit(work, ['remote', 'set-url', 'origin', origin])
        runGit(work, ['config', 'gitflow.branch.feature.startpoint', baseName])
        runGit(work, ['config', 'gitflow.branch.feature.parent', baseName])
        const closure = join(fixtureRoot, 'guard-closure')
        const guardPath = join(closure, '.agents/skills/git-delivery/scripts/admission.ts')
        const registryPath = join(closure, '.agents/harness-policy.json')
        mkdirSync(dirname(guardPath), { recursive: true })
        writeFileSync(guardPath, readFileSync(admissionGuardPath))
        writeFileSync(join(closure, '.agents/harness-policy.ts'), readFileSync(resolve('.agents/harness-policy.ts')))
        writeFileSync(registryPath, registry)
        expect(readFileSync(guardPath)).toEqual(readFileSync(admissionGuardPath))
        expect(readFileSync(join(closure, '.agents/harness-policy.ts'))).toEqual(readFileSync(resolve('.agents/harness-policy.ts')))
        expect(readFileSync(registryPath)).toEqual(readFileSync(join(work, '.agents/harness-policy.json')))
        const registryBytes = readFileSync(registryPath)
        const registryBlob = createHash('sha1').update(`blob ${registryBytes.length}\0`).update(registryBytes).digest('hex')
        expect(runGit(work, ['rev-parse', `refs/remotes/origin/${baseName}:.agents/harness-policy.json`]).trim()).toBe(registryBlob)
        const guard = installAdmissionCliGitShim(fixtureRoot, remote, origin, guardPath, baseName)
        const before = snapshotFixtureFiles(work)
        const remoteBefore = readFixtureRemoteIdentity(remote)
        const accepted = guard.run(work, undefined, 'start')
        expect(accepted.status, accepted.stderr).toBe(0)
        expect(accepted.stdout).toContain('Git Flow feature start admission passed')
        for (const selectors of [
          { NMPH_BASE_SHA: '0'.repeat(40) },
          { NMPH_REGISTRY_BLOB: '0'.repeat(40) },
          { NMPH_ORIGIN: 'https://github.com/foreign/repo.git' },
          { NMPH_REPOSITORY_ID: '' },
          { NMPH_BASE_REF: baseName === 'dev' ? 'refs/heads/integration' : 'refs/heads/dev' },
        ]) {
          expect(guard.run(work, undefined, 'start', selectors).status).toBe(1)
          expect(snapshotFixtureFiles(work)).toEqual(before)
          expect(readFixtureRemoteIdentity(remote)).toEqual(remoteBefore)
        }
        writeFileSync(registryPath, registry + ' ')
        expect(guard.run(work, undefined, 'start').status).toBe(1)
        writeFileSync(registryPath, registry)
        const heldPath = join(fixtureRoot, 'registry-held')
        renameSync(registryPath, heldPath)
        symlinkSync(heldPath, registryPath)
        expect(guard.run(work, undefined, 'start').status).toBe(1)
        rmSync(registryPath)
        renameSync(heldPath, registryPath)
        const worktreeRegistry = join(work, '.agents/harness-policy.json')
        writeFileSync(worktreeRegistry, registry + ' ')
        runGit(work, ['add', '.agents/harness-policy.json'])
        writeFileSync(worktreeRegistry, registry)
        expect(guard.run(work, undefined, 'start').status).toBe(1)
        runGit(work, ['reset', 'HEAD', '--', '.agents/harness-policy.json'])
        runGit(seed, ['commit', '--allow-empty', '-m', 'advance live base'])
        runGit(seed, ['push', 'origin', baseName])
        const beforeStaleRefusal = snapshotFixtureFiles(work)
        const remoteBeforeStaleRefusal = readFixtureRemoteIdentity(remote)
        expect(guard.run(work, undefined, 'start').status).toBe(1)
        expect(snapshotFixtureFiles(work)).toEqual(beforeStaleRefusal)
        expect(readFixtureRemoteIdentity(remote)).toEqual(remoteBeforeStaleRefusal)

        runGit(work, ['switch', '-c', 'feature/fixture-topic'])
        runGit(work, ['commit', '--allow-empty', '-m', 'topic only'])
        const topic = fixtureHead(work)
        const beforeTopic = snapshotFixtureFiles(work)
        const topicResult = guard.run(work, undefined, 'start', { NMPH_BASE_SHA: topic })
        expect(topicResult.status).toBe(1)
        expect(topicResult.stderr).toContain('NORMAL_PROTECTED_REF_MISMATCH')
        expect(snapshotFixtureFiles(work)).toEqual(beforeTopic)
        runGit(work, ['switch', baseName])

        writeFileSync(join(seed, '.agents/harness-pin.json'), JSON.stringify({ base: topic }))
        runGit(seed, ['add', '.agents/harness-pin.json'])
        runGit(seed, ['commit', '-m', 'consumer pin'])
        runGit(seed, ['push', 'origin', baseName])
        runGit(work, ['fetch', remote, `refs/heads/${baseName}:refs/remotes/origin/${baseName}`])
        runGit(work, ['merge', '--ff-only', `origin/${baseName}`])
        const beforePin = snapshotFixtureFiles(work)
        const remoteBeforePin = readFixtureRemoteIdentity(remote)
        const pinResult = guard.run(work, undefined, 'start', { NMPH_REPOSITORY_ID: '' })
        expect(pinResult.status).toBe(1)
        expect(pinResult.stderr).toContain('NORMAL_PROVENANCE_MISSING')
        expect(snapshotFixtureFiles(work)).toEqual(beforePin)
        expect(readFixtureRemoteIdentity(remote)).toEqual(remoteBeforePin)
      } finally {
        removeOwnedFixtureRoot(fixtureRoot)
      }
    }
  }, 30_000)

  it('passes proof through the actual Guard CLI stdin bridge and leaves fixtures unchanged on refusal', () => {
    const { fixtureRoot, remote, work } = createFixture(false)
    const seed = join(fixtureRoot, 'seed')
    const branch = 'feature/issue91-proof-bridge'
    const unsafeBranch = 'unsafe-issue91-proof-bridge'

    try {
      mkdirSync(join(seed, '.agents'), { recursive: true })
      writeFileSync(join(seed, '.agents/harness-policy.json'), readFileSync(resolve('.agents/harness-policy.json')))
      runGit(seed, ['add', '.agents/harness-policy.json'])
      runGit(seed, ['commit', '-m', 'fixture protected registry'])
      runGit(seed, ['push', 'origin', 'dev'])
      runGit(work, ['fetch', 'origin', 'dev'])
      runGit(work, ['merge', '--ff-only', 'origin/dev'])
      runGit(seed, ['switch', '-c', branch])
      runGit(seed, ['commit', '--allow-empty', '-m', 'fixture H1'])
      runGit(seed, ['push', '--set-upstream', 'origin', branch])
      runGit(seed, ['switch', 'dev'])
      runGit(seed, ['switch', '-c', unsafeBranch])
      runGit(seed, ['commit', '--allow-empty', '-m', 'unsafe branch H1'])
      runGit(seed, ['push', '--set-upstream', 'origin', unsafeBranch])

      runGit(work, ['fetch', 'origin', branch])
      runGit(work, ['switch', '--track', '-c', branch, `origin/${branch}`])
      runGit(work, ['commit', '--allow-empty', '-m', 'fixture H2'])
      runGit(work, ['fetch', 'origin', unsafeBranch])
      runGit(work, ['switch', '--track', '-c', unsafeBranch, `origin/${unsafeBranch}`])
      runGit(work, ['commit', '--allow-empty', '-m', 'unsafe branch H2'])
      runGit(work, ['switch', branch])
      runGit(work, ['remote', 'set-url', 'origin', canonicalFixtureOrigin])
      runGit(work, ['config', 'gitflow.branch.feature.startpoint', 'dev'])
      runGit(work, ['config', 'gitflow.branch.feature.parent', 'dev'])

      const guard = installAdmissionCliGitShim(fixtureRoot, remote)
      const proof = createCandidateProofInput(work, remote, 'push', 'feature')
      const originalWork = snapshotFixtureFiles(work)
      const originalRemote = readFixtureRemoteIdentity(remote)
      const accepted = guard.run(work, proof)

      expect(accepted.error).toBeUndefined()
      expect(accepted.status).toBe(0)
      expect(accepted.stdout.trim()).toBe('Git Flow feature push admission passed.')
      expect(`${accepted.stdout}${accepted.stderr}`.includes(proof)).toBe(false)
      expect(snapshotFixtureFiles(work)).toEqual(originalWork)
      expect(readFixtureRemoteIdentity(remote)).toEqual(originalRemote)

      const refusalCases: Array<{ input: string | undefined; message: string }> = [
        { input: undefined, message: 'proof input is required on stdin' },
        { input: '{', message: 'proof input is not valid JSON' },
        {
          input: proof.replace('"issue":"91"', '"issue":"91","issue":"91"'),
          message: 'proof input has duplicate keys or noncanonical encoding',
        },
        { input: 'x'.repeat(32 * 1024 + 1), message: 'proof input is too large' },
        {
          input: createCandidateProofInput(work, remote, 'push', 'feature', { action: 'publish' }),
          message: 'proof action or kind does not match Guard',
        },
        {
          input: createCandidateProofInput(work, remote, 'push', 'feature', { kind: 'release' }),
          message: 'proof action or kind does not match Guard',
        },
        {
          input: createCandidateProofInput(work, remote, 'push', 'feature', { mode: 'UNKNOWN' }),
          message: 'proof mode is unsupported',
        },
        {
          input: createCandidateProofInput(work, remote, 'push', 'feature', { issue: '92' }),
          message: 'proof authority URLs must identify exact comments on its Issue',
        },
        {
          input: createCandidateProofInput(work, remote, 'push', 'feature', {
            work_order_url: 'https://github.com/foreign/repo/issues/91#issuecomment-7091922119',
          }),
          message: 'proof authority URLs must identify exact comments on its Issue',
        },
        {
          input: createCandidateProofInput(work, remote, 'push', 'feature', { head: '0'.repeat(40) }),
          message: 'proof H does not match current HEAD',
        },
        {
          input: createCandidateProofInput(work, remote, 'push', 'feature', { tree: '0'.repeat(40) }),
          message: 'proof tree does not match current HEAD',
        },
        {
          input: createCandidateProofInput(work, remote, 'push', 'feature', {
            reviewed_base: '0'.repeat(40),
          }),
          message: 'proof reviewed/current base does not match live protected base',
        },
        {
          input: createCandidateProofInput(work, remote, 'push', 'feature', {
            diff_fingerprint: 'stale-diff-fingerprint',
          }),
          message: 'proof changed-path/mode/blob fingerprint is stale',
        },
        {
          input: createCandidateProofInput(work, remote, 'push', 'feature', {
            ref: 'refs/heads/dev',
          }),
          message: 'proof origin/ref does not match checkout',
        },
      ]

      for (const refusal of refusalCases) {
        const beforeWork = snapshotFixtureFiles(work)
        const beforeRemote = readFixtureRemoteIdentity(remote)
        const result = guard.run(work, refusal.input)

        expect(result.error).toBeUndefined()
        expect(result.status).toBe(1)
        expect(result.stdout).toBe('')
        expect(result.stderr).toContain(refusal.message)
        if (refusal.input !== undefined) {
          expect(`${result.stdout}${result.stderr}`.includes(refusal.input)).toBe(false)
        }
        expect(snapshotFixtureFiles(work)).toEqual(beforeWork)
        expect(readFixtureRemoteIdentity(remote)).toEqual(beforeRemote)
      }

      runGit(work, ['switch', unsafeBranch])
      const unsafeHead = fixtureHead(work)
      const unsafeTree = fixtureHead(work, 'HEAD^{tree}')
      const unsafeRemoteRef = fixtureHead(work, `refs/remotes/origin/${unsafeBranch}`)
      const unsafeMergeBase = runGit(work, [
        'merge-base',
        fixtureHead(work, 'refs/remotes/origin/dev'),
        unsafeHead,
      ]).trim()
      const unsafeDiffFingerprint = createHash('sha256')
        .update(runGit(work, [
          'diff',
          '--raw',
          '--no-abbrev',
          '--no-ext-diff',
          '--no-renames',
          '-z',
          `${unsafeMergeBase}...${unsafeHead}`,
        ]))
        .digest('hex')
      const unsafeProof = withProofOverrides(proof, {
        ref: `refs/heads/${unsafeBranch}`,
        upstream: `origin/${unsafeBranch}`,
        head: unsafeHead,
        tree: unsafeTree,
        merge_base: unsafeMergeBase,
        diff_fingerprint: unsafeDiffFingerprint,
        remote_ref: unsafeRemoteRef,
      })
      const beforeUnsafeRefWork = snapshotFixtureFiles(work)
      const beforeUnsafeRefRemote = readFixtureRemoteIdentity(remote)
      const unsafeRef = guard.run(work, unsafeProof)
      expect(unsafeRef.status).toBe(1)
      expect(unsafeRef.stderr).toContain('feature push requires a feature branch')
      expect(`${unsafeRef.stdout}${unsafeRef.stderr}`.includes(unsafeProof)).toBe(false)
      expect(snapshotFixtureFiles(work)).toEqual(beforeUnsafeRefWork)
      expect(readFixtureRemoteIdentity(remote)).toEqual(beforeUnsafeRefRemote)

      runGit(work, ['switch', branch])
      const unexpectedPath = join(work, 'unexpected-wip.txt')
      writeFileSync(unexpectedPath, 'owned fixture WIP\n')
      const beforeWipWork = snapshotFixtureFiles(work)
      const beforeWipRemote = readFixtureRemoteIdentity(remote)
      const wip = guard.run(work, proof)
      expect(wip.status).toBe(1)
      expect(wip.stderr).toContain('tracked or unowned WIP is present')
      expect(snapshotFixtureFiles(work)).toEqual(beforeWipWork)
      expect(readFixtureRemoteIdentity(remote)).toEqual(beforeWipRemote)
      rmSync(unexpectedPath)

      const lockPath = join(work, '.git', 'index.lock')
      writeFileSync(lockPath, 'owned fixture lock\n')
      const beforeLockWork = snapshotFixtureFiles(work)
      const beforeLockRemote = readFixtureRemoteIdentity(remote)
      const locked = guard.run(work, proof)
      expect(locked.status).toBe(1)
      expect(locked.stderr).toContain('Git lock files are present')
      expect(snapshotFixtureFiles(work)).toEqual(beforeLockWork)
      expect(readFixtureRemoteIdentity(remote)).toEqual(beforeLockRemote)
      rmSync(lockPath)

      const priorBase = fixtureHead(work, 'refs/remotes/origin/dev')
      runGit(seed, ['switch', 'dev'])
      runGit(seed, ['commit', '--allow-empty', '-m', 'advance fixture base'])
      runGit(seed, ['push', 'origin', 'dev'])
      runGit(work, ['fetch', remote, 'refs/heads/dev'])
      const changedBaseProof = createCandidateProofInput(work, remote, 'push', 'feature')
      const beforeRace = snapshotFixtureFiles(work)
      const remoteBeforeRace = readFixtureRemoteIdentity(remote)
      const race = guard.run(work, changedBaseProof, 'push', {
        NMPH_BASE_SHA: priorBase,
        GIT_FIXTURE_FIRST_BASE: priorBase,
      })
      expect(race.status).toBe(1)
      expect(race.stderr).toContain('NORMAL_BASE_MISMATCH')
      expect(snapshotFixtureFiles(work)).toEqual(beforeRace)
      expect(readFixtureRemoteIdentity(remote)).toEqual(remoteBeforeRace)

      const gitCalls = readFileSync(guard.inventory, 'utf8').trim().split(/\r?\n/)
      expect(gitCalls.length).toBeGreaterThan(0)
      expect(gitCalls.every((call) => call.endsWith(' 0'))).toBe(true)
      expect(gitCalls.some((call) => /^(push|fetch|commit|reset|clean) /.test(call))).toBe(false)
    } finally {
      removeOwnedFixtureRoot(fixtureRoot)
    }
  }, 30_000)

  describe.skipIf(!hasPinnedNativeGitFlow)(
    hasPinnedNativeGitFlow
      ? 'with git-flow-next 2.1.0'
      : 'SKIPPED native CLI fixtures: set GIT_FLOW_BIN to pinned git-flow-next 2.1.0',
    () => {
      const startAndPublish = (kind: 'feature' | 'release' | 'hotfix', base: 'dev' | 'main') => {
        const { fixtureRoot, remote, work } = createFixture(true)

        try {
          runGit(work, [
            'remote',
            'set-url',
            'origin',
            'https://github.com/bemoat/web-starter-v2.git',
          ])
          if (base === 'main') runGit(work, ['switch', 'main'])
          const baseSha = runGit(work, ['rev-parse', base]).trim()

          expect(() => assertGitFlowAdmission('start', kind, work)).not.toThrow()
          runGitFlow(work, [kind, 'start', '4-git-flow-fixture', '--no-fetch', '--no-worktree'])
          const branch = `${kind}/4-git-flow-fixture`
          expect(runGit(work, ['branch', '--show-current']).trim()).toBe(branch)
          expect(runGit(work, ['rev-parse', 'HEAD']).trim()).toBe(baseSha)
          runGit(work, ['commit', '--allow-empty', '-m', `fixture ${kind}`])
          expect(() =>
            assertFixtureAdmission(
              'publish',
              kind,
              work,
              remote,
              createProof(work, remote, 'publish', kind),
            ),
          ).not.toThrow()
          runGitFlow(work, [kind, 'publish'], remote)

          expect(runGit(work, ['ls-remote', '--heads', remote, `refs/heads/${branch}`])).toContain(
            `refs/heads/${branch}`,
          )
          expect(
            runGit(work, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']).trim(),
          ).toBe(`origin/${branch}`)

          runGit(work, ['fetch', remote, `refs/heads/${branch}:refs/remotes/origin/${branch}`])
          runGit(work, ['commit', '--allow-empty', '-m', `fixture ${kind} follow-up`])
          expect(() =>
            assertFixtureAdmission(
              'push',
              kind,
              work,
              remote,
              createProof(work, remote, 'push', kind),
            ),
          ).not.toThrow()
          runGit(work, [
            'push',
            '--no-follow-tags',
            '--recurse-submodules=no',
            remote,
            `HEAD:refs/heads/${branch}`,
          ])
          expect(runGit(work, ['ls-remote', '--heads', remote, `refs/heads/${branch}`])).toContain(
            runGit(work, ['rev-parse', 'HEAD']).trim(),
          )
        } finally {
          removeOwnedFixtureRoot(fixtureRoot)
        }
      }

      it('starts and publishes feature from dev in a disposable repository', () => {
        startAndPublish('feature', 'dev')
      })

      it('starts and publishes release from dev in a disposable repository', () => {
        startAndPublish('release', 'dev')
      })

      it('starts and publishes hotfix from main in a disposable repository', () => {
        startAndPublish('hotfix', 'main')
      })
    },
  )
})
