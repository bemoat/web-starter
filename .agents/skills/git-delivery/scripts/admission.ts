import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { lstatSync, readFileSync, readSync, readdirSync, realpathSync, type BigIntStats } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { TextDecoder } from 'node:util'
import { runInThisContext } from 'node:vm'
import { dirname, join, resolve } from 'node:path'

import type { PolicyFacts, ValidatedPolicy } from '../../../harness-policy'

export type GitFlowAction = 'start' | 'publish' | 'push'
export type GitFlowKind = 'feature' | 'release' | 'hotfix'
type TaskMode = 'PR_FIRST_FINAL_HEAD' | 'PRE_PUBLISH_CANDIDATE_PILOT' | 'MANDATORY_PRE_PUBLISH'
type TaskScope = 'SOURCE' | 'NON_SOURCE'
type ReviewerVerdict = 'LEGACY_PR_FIRST_AUTHORIZED' | 'PRE_PR_REVIEW_PASS'

type PublishProof = {
  schema_version: 1
  issue: string
  work_order_url: string
  founder_attestation_url: string
  task_scope: TaskScope
  mode: TaskMode
  kind: GitFlowKind
  action: 'publish' | 'push'
  origin: string
  ref: string
  upstream: string
  head: string
  tree: string
  reviewed_base: string
  merge_base: string
  diff_fingerprint: string
  material_inputs: string
  writer_child: string
  reviewer_child: string
  host: string
  permissions: string
  reviewer_verdict: ReviewerVerdict
  findings: string
  no_mutation: string
  root_readback: string
  root_provenance: 'ROOT_PROVENANCE_VERIFIED'
  remote_ref: string
  current_base: string
  observed_at: string
}

type GitFlowBinding = Pick<PublishProof,
  'origin' | 'ref' | 'upstream' | 'head' | 'tree' | 'reviewed_base' | 'current_base' |
  'merge_base' | 'diff_fingerprint' | 'remote_ref'
>

export type GitFlowAdmissionState = {
  origin: string
  originUrls: string[]
  pushOrigins: string[]
  effectiveFetchUrls: string[]
  effectivePushUrls: string[]
  pushConfigurationViolations: string[]
  branch: string
  head: string
  upstream: { remote: string; ref: string } | null
  remoteBranchHead: string | null
  liveRemoteBranchHead: string | null
  liveBaseHead: string | null
  tree: string | null
  mergeBase: string | null
  diffFingerprint: string | null
  remoteHeadIsAncestor: boolean | null
  status: string
  workspace: string
  cwd: string
  worktrees: string[]
  gitLocks: string[]
  rootEnv: PolicyFacts['git']['env']
}

export type GitFlowAdmissionDependencies = {
  readRemoteRef?: (canonicalOrigin: string, ref: string) => string | null
}

type GitFlowAdmissionReadOptions = {
  dependencies?: GitFlowAdmissionDependencies
  proof?: GitFlowBinding
  policy: ValidatedPolicy
  baseRef: string
}

const expectedPolicyBlob = 'ab3e6af363e33d9aca20ce8369847e76e8956cb7'
const expectedAdapterBlob = '7b98bb1becf3472254254370f1b5080f6a977dfc'
const moduleDirectory = dirname(fileURLToPath(import.meta.url))
const repositoryRoot = resolve(moduleDirectory, '../../../..')
const policyJsonPath = resolve(moduleDirectory, '../../../harness-policy.json')
const policyAdapterPath = resolve(moduleDirectory, '../../../harness-policy.ts')
const maximumProofBytes = 32 * 1024

const runGit = (cwd: string, args: string[]) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_NO_REPLACE_OBJECTS: '1', GIT_NO_LAZY_FETCH: '1' },
    maxBuffer: 50 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

const samePolicyFileSnapshot = (left: BigIntStats, right: BigIntStats): boolean =>
  left.dev === right.dev &&
  left.ino === right.ino &&
  left.size === right.size &&
  left.mtimeNs === right.mtimeNs &&
  left.ctimeNs === right.ctimeNs &&
  left.uid === right.uid &&
  left.gid === right.gid &&
  left.nlink === right.nlink &&
  left.mode === right.mode

const isCanonicalRegularFile = (path: string, metadata: BigIntStats): boolean => {
  if (!metadata.isFile() || metadata.isSymbolicLink()) return false
  try {
    return realpathSync(path) === path
  } catch {
    return false
  }
}

const gitBlobId = (bytes: Buffer): string =>
  createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')

export const assertPolicyBlobProvenance = (bytes: Buffer | undefined, expectedBlob: string): Buffer => {
  if (!bytes || gitBlobId(bytes) !== expectedBlob) {
    throw new Error('STOP: POLICY_PROVENANCE_MISMATCH')
  }
  return bytes
}

export const readVerifiedPolicyBlob = (path: string, expectedBlob: string): Buffer => {
  let before: BigIntStats
  try {
    before = lstatSync(path, { bigint: true })
  } catch {
    throw new Error('STOP: POLICY_PROVENANCE_MISMATCH')
  }
  if (!isCanonicalRegularFile(path, before)) {
    throw new Error('STOP: POLICY_PROVENANCE_MISMATCH')
  }
  let bytes: Buffer
  let after: BigIntStats
  try {
    bytes = readFileSync(path)
    after = lstatSync(path, { bigint: true })
  } catch {
    throw new Error('STOP: POLICY_PROVENANCE_MISMATCH')
  }
  const verifiedBytes = assertPolicyBlobProvenance(bytes, expectedBlob)
  if (
    !samePolicyFileSnapshot(before, after) ||
    !isCanonicalRegularFile(path, after)
  ) {
    throw new Error('STOP: POLICY_PROVENANCE_MISMATCH')
  }
  return verifiedBytes
}

type PolicyAdapter = typeof import('../../../harness-policy')
let trustedAdapter: PolicyAdapter | undefined

type AdapterModuleFactory = (
  exports: Record<string, unknown>,
  module: { exports: unknown },
) => unknown

const isAdapterModuleFactory = (value: unknown): value is AdapterModuleFactory =>
  typeof value === 'function'

const isPolicyAdapter = (value: unknown): value is PolicyAdapter => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  if (!('evaluatePolicy' in value) || !('parseAndValidatePolicy' in value)) return false
  const names = Object.keys(value).sort()
  return names.length === 2 &&
    names[0] === 'evaluatePolicy' &&
    names[1] === 'parseAndValidatePolicy' &&
    typeof value.evaluatePolicy === 'function' &&
    typeof value.parseAndValidatePolicy === 'function'
}

const evaluateVerifiedAdapter = (source: Buffer): PolicyAdapter => {
  let strippedSource: string
  try {
    strippedSource = stripTypeScriptTypes(source.toString('utf8'), { mode: 'strip' })
  } catch {
    throw new Error('STOP: POLICY_ADAPTER_PARSE_FAILED')
  }
  const moduleStatements = strippedSource.match(/^\s*(?:import|export)\b[^\r\n]*/gm) ?? []
  const exportNames = moduleStatements.map((statement) =>
    /^export\s+const\s+([A-Za-z_$][\w$]*)\b/.exec(statement.trim())?.[1],
  )
  if (
    moduleStatements.length !== 2 ||
    exportNames.some((name) => typeof name !== 'string') ||
    [...exportNames].sort().join(',') !== 'evaluatePolicy,parseAndValidatePolicy' ||
    /\b(?:require\s*\(|import\s*\()/.test(strippedSource)
  ) {
    throw new Error('STOP: POLICY_IMPORT_CLOSURE_MISMATCH')
  }
  const executableSource = strippedSource.replace(
    /^export\s+const\s+(parseAndValidatePolicy|evaluatePolicy)\b/gm,
    'const $1',
  )
  const wrappedSource = `(function (exports, module) {\n${executableSource}\nmodule.exports = { parseAndValidatePolicy, evaluatePolicy }\n})`

  const adapterExports: Record<string, unknown> = {}
  const moduleRecord: { exports: unknown } = { exports: adapterExports }
  const moduleFactory: unknown = runInThisContext(wrappedSource)
  if (!isAdapterModuleFactory(moduleFactory)) throw new Error('STOP: POLICY_ADAPTER_FACTORY_INVALID')
  moduleFactory(adapterExports, moduleRecord)
  if (!isPolicyAdapter(moduleRecord.exports)) throw new Error('STOP: POLICY_ADAPTER_EXPORTS_INVALID')
  return moduleRecord.exports
}

const loadTrustedAdapter = (): PolicyAdapter => {
  const adapterBytes = readVerifiedPolicyBlob(policyAdapterPath, expectedAdapterBlob)
  trustedAdapter ??= evaluateVerifiedAdapter(adapterBytes)
  return trustedAdapter
}

export const loadRecoveryPolicy = (): ValidatedPolicy => {
  if (realpathSync(repositoryRoot) !== repositoryRoot) throw new Error('STOP: POLICY_PROVENANCE_MISMATCH')
  const registryBytes = readVerifiedPolicyBlob(policyJsonPath, expectedPolicyBlob)
  return loadTrustedAdapter().parseAndValidatePolicy(registryBytes.toString('utf8'))
}

const loadNormalPolicy = (cwd: string, kind: GitFlowKind, action: GitFlowAction): { policy: ValidatedPolicy; base: string; baseRef: string } => {
  const { NMPH_REPOSITORY_ID: repositoryId, NMPH_ORIGIN: origin, NMPH_BASE_SHA: base,
    NMPH_REGISTRY_BLOB: blob, NMPH_BASE_REF: baseRef } = process.env
  if (!repositoryId || !/^[1-9]\d*$/.test(repositoryId) || !origin ||
      !base || !/^[0-9a-f]{40}$/.test(base) || !blob || !/^[0-9a-f]{40}$/.test(blob) ||
      !baseRef || !baseRef.startsWith('refs/heads/')) {
    throw new Error('STOP: NORMAL_PROVENANCE_MISSING')
  }
  runGit(cwd, ['check-ref-format', baseRef])
  const target = baseRef.slice('refs/heads/'.length)
  const flowBase = readGitConfig(cwd, `gitflow.branch.${kind}.${action === 'start' ? 'startpoint' : 'parent'}`)
  if (flowBase !== target ||
      JSON.stringify(readGitConfigValues(cwd, `branch.${target}.remote`)) !== JSON.stringify(['origin']) ||
      JSON.stringify(readGitConfigValues(cwd, `branch.${target}.merge`)) !== JSON.stringify([baseRef]) ||
      readRef(cwd, `refs/remotes/origin/${target}`) !== base) {
    throw new Error('STOP: NORMAL_PROTECTED_REF_MISMATCH')
  }
  const localObject = runGit(cwd, ['cat-file', '-t', base]).trim()
  if (localObject !== 'commit') throw new Error('STOP: NORMAL_BASE_MISMATCH')
  const entry = runGit(cwd, ['ls-tree', base, '--', '.agents/harness-policy.json']).trim()
  if (entry !== `100644 blob ${blob}\t.agents/harness-policy.json`) {
    throw new Error('STOP: NORMAL_REGISTRY_MISMATCH')
  }
  const object = runGit(cwd, ['cat-file', 'blob', blob])
  if (gitBlobId(Buffer.from(object)) !== blob) throw new Error('STOP: NORMAL_REGISTRY_MISMATCH')
  const registry = readVerifiedPolicyBlob(policyJsonPath, blob)
  if (!registry.equals(Buffer.from(object))) throw new Error('STOP: NORMAL_REGISTRY_MISMATCH')
  const policy = loadTrustedAdapter().parseAndValidatePolicy(object)
  const local = readLocalAdmissionState(cwd, 'start', policy)
  if (canonicalOrigin(policy) !== origin || local.originUrls.length !== 1 || local.originUrls[0] !== origin ||
      local.pushOrigins.length !== 1 || local.pushOrigins[0] !== origin ||
      effectiveOriginViolations(local, policy).length > 0 || local.pushConfigurationViolations.length > 0) {
    throw new Error('STOP: NORMAL_PROVENANCE_MISMATCH')
  }
  if (readRemoteRef(cwd, origin, `refs/heads/${target}`) !== base) {
    throw new Error('STOP: NORMAL_PROVENANCE_MISMATCH')
  }
  return { policy, base, baseRef }
}

const policyRule = (policy: ValidatedPolicy, id: string, predicate: string) => {
  const rule = policy.rules.find((candidate) => candidate.id === id && candidate.predicate === predicate)
  if (!rule) throw new Error('STOP: INVALID_POLICY_INSTANCE')
  return rule
}

const stringParameter = (policy: ValidatedPolicy, id: string, predicate: string, key: string): string => {
  const value = policyRule(policy, id, predicate).parameters[key]
  if (typeof value !== 'string') throw new Error('STOP: INVALID_POLICY_INSTANCE')
  return value
}

const stringArrayParameter = (policy: ValidatedPolicy, id: string, predicate: string, key: string): readonly string[] => {
  const value = policyRule(policy, id, predicate).parameters[key]
  if (!Array.isArray(value) || !value.every((entry): entry is string => typeof entry === 'string')) {
    throw new Error('STOP: INVALID_POLICY_INSTANCE')
  }
  return value
}

const canonicalOrigin = (policy: ValidatedPolicy): string =>
  stringParameter(policy, 'HP-GIT-001', 'canonical_origin', 'canonical_url')

const readGitConfig = (cwd: string, key: string) => {
  try {
    return runGit(cwd, ['config', '--get-all', key]).trim()
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && error.status === 1) return ''
    throw error
  }
}

const readGitConfigValues = (cwd: string, key: string): string[] => {
  try {
    return runGit(cwd, ['config', '--get-all', key])
      .split(/\r?\n/)
      .map((value) => value.trim())
      .filter(Boolean)
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && error.status === 1) return []
    throw error
  }
}

const readRef = (cwd: string, ref: string) => {
  try {
    return runGit(cwd, ['rev-parse', '--verify', ref]).trim()
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && error.status === 128) return null
    throw error
  }
}

const readRemoteUrls = (cwd: string, push: boolean): string[] => {
  try {
    return runGit(
      cwd,
      ['remote', 'get-url', '--all', ...(push ? ['--push'] : []), 'origin'],
    )
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean)
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && error.status === 2) return []
    throw error
  }
}

const readRemoteRef = (cwd: string, remoteUrl: string, ref: string): string | null => {
  const result = runGit(cwd, ['ls-remote', '--heads', remoteUrl, ref]).trim()
  if (!result) return null

  const rows = result.split(/\r?\n/)
  if (rows.length !== 1) throw new Error(`remote ref read was ambiguous: ${ref}`)
  const [sha, returnedRef] = rows[0].split(/\s+/)
  if (
    typeof sha !== 'string' ||
    returnedRef !== ref ||
    !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(sha)
  ) {
    throw new Error(`remote ref read was invalid: ${ref}`)
  }
  return sha
}

const isAncestor = (cwd: string, ancestor: string, descendant: string): boolean => {
  try {
    runGit(cwd, ['merge-base', '--is-ancestor', ancestor, descendant])
    return true
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && error.status === 1) return false
    throw error
  }
}

const readWorktrees = (cwd: string) =>
  runGit(cwd, ['worktree', 'list', '--porcelain'])
    .split('\n')
    .filter((line) => line.startsWith('worktree '))
    .map((line) => realpathSync(line.slice('worktree '.length)))

const readGitLocksOnce = (cwd: string) => {
  const gitDirs = [
    runGit(cwd, ['rev-parse', '--git-dir']).trim(),
    runGit(cwd, ['rev-parse', '--git-common-dir']).trim(),
  ].map((path) => resolve(cwd, path))
  const visited = new Set<string>()
  const locks = new Set<string>()

  const scan = (directory: string, recursive: boolean) => {
    if (visited.has(directory)) return
    visited.add(directory)

    let entries
    try {
      entries = readdirSync(directory, { withFileTypes: true })
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') return
      throw error
    }

    for (const entry of entries) {
      const path = join(directory, entry.name)
      if (entry.isFile() && entry.name.endsWith('.lock')) locks.add(path)
      else if (recursive && entry.isDirectory()) scan(path, true)
    }
  }

  for (const gitDir of new Set(gitDirs)) {
    scan(gitDir, false)
    scan(join(gitDir, 'refs'), true)
    scan(join(gitDir, 'worktrees'), true)
  }

  return [...locks]
}

const readGitLocks = (cwd: string) => {
  const locks = readGitLocksOnce(cwd)
  if (locks.length === 0) return locks

  const recheckedLocks = readGitLocksOnce(cwd)
  return recheckedLocks.length > 0 ? recheckedLocks : locks
}

const emptyEnvMetadata: PolicyFacts['git']['env']['before'] = {
  device: '',
  inode: '',
  size: '',
  mtime_ns: '',
  ctime_ns: '',
  uid: '',
  gid: '',
  links: '',
  mode: '',
}

const envMetadata = (metadata: BigIntStats): PolicyFacts['git']['env']['before'] => ({
  device: String(metadata.dev),
  inode: String(metadata.ino),
  size: String(metadata.size),
  mtime_ns: String(metadata.mtimeNs),
  ctime_ns: String(metadata.ctimeNs),
  uid: String(metadata.uid),
  gid: String(metadata.gid),
  links: String(metadata.nlink),
  mode: String(metadata.mode),
})

const readRootEnvFacts = (
  workspace: string,
  cwd: string,
  statusEntry: string | null,
  path: string,
): PolicyFacts['git']['env'] => {
  const defaultFacts: PolicyFacts['git']['env'] = {
    statusEntry,
    path,
    regularFile: false,
    symlink: false,
    canonicalPath: false,
    uidMatchesCurrent: false,
    hardLinkCount: 0,
    groupOrOtherWritable: true,
    before: emptyEnvMetadata,
    after: emptyEnvMetadata,
  }
  if (statusEntry === null) return defaultFacts

  const envPath = join(workspace, path)
  let first: BigIntStats | undefined
  let second: BigIntStats | undefined
  try {
    first = lstatSync(envPath, { bigint: true })
    second = lstatSync(envPath, { bigint: true })
  } catch {
    return defaultFacts
  }

  let canonicalPath = false
  try {
    canonicalPath =
      realpathSync(workspace) === workspace && realpathSync(envPath) === envPath && workspace === cwd
  } catch {
    canonicalPath = false
  }

  const uidMatchesCurrent =
    typeof process.getuid === 'function' && first.uid === BigInt(process.getuid())
  return {
    statusEntry,
    path,
    regularFile: first.isFile(),
    symlink: first.isSymbolicLink(),
    canonicalPath,
    uidMatchesCurrent,
    hardLinkCount: Number(first.nlink),
    groupOrOtherWritable: (first.mode & 0o022n) !== 0n,
    before: envMetadata(first),
    after: envMetadata(second),
  }
}

const policyGitFailures = (state: GitFlowAdmissionState, policy: ValidatedPolicy): string[] => {
  const untrackedPaths = stringArrayParameter(policy, 'HP-GIT-003', 'preserved_wip', 'allowed_untracked_exact')
  const ignoredRoots = stringArrayParameter(policy, 'HP-GIT-003', 'preserved_wip', 'allowed_ignored_roots')
  const envPath = stringParameter(policy, 'HP-GIT-005', 'root_env_metadata_exception', 'path')
  const envStatusEntry = stringParameter(policy, 'HP-GIT-005', 'root_env_metadata_exception', 'status_entry')
  const untracked: Array<{ path: string; owned: boolean }> = []
  const ignored: Array<{ path: string; owned: boolean }> = []

  for (const line of state.status.split(/\r?\n/).filter(Boolean)) {
    const path = line.slice(3).replace(/^"(.*)"$/, '$1')
    if (line.startsWith('?? ')) {
      untracked.push({ path, owned: untrackedPaths.includes(path) })
    } else if (line.startsWith('!! ')) {
      if (path !== envPath) {
        const owned = ignoredRoots.some((root) => path === root || path.startsWith(`${root}/`))
        ignored.push({ path, owned })
      }
    } else {
      untracked.push({ path, owned: false })
    }
  }

  const facts: PolicyFacts = {
    git: {
      origin: { fetchUrls: state.originUrls, pushUrls: state.pushOrigins },
      worktree: {
        count: state.worktrees.length,
        canonicalRoot: state.worktrees.length === 1 && state.worktrees[0] === state.workspace,
        canonicalCwd: state.workspace === state.cwd,
      },
      wip: { untracked, ignored },
      lockCount: state.gitLocks.length,
      env: {
        ...state.rootEnv,
        statusEntry: state.status.split(/\r?\n/).includes(envStatusEntry) ? envStatusEntry : null,
      },
    },
    scratch: {
      operation: 'read_only',
      target: 'none',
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
    },
  }
  const evaluation = loadTrustedAdapter().evaluatePolicy(policy, facts)
  const policyRuleIds = policy.rules.filter(({ id }) => id.startsWith('HP-GIT-')).map(({ id }) => id)
  const results = evaluation.rules.filter(({ ruleId }) => ruleId.startsWith('HP-GIT-'))
  if (
    evaluation.classification.decision !== 'ALLOW' ||
    policyRuleIds.length === 0 ||
    results.length !== policyRuleIds.length
  ) {
    const failedRules = results.filter(({ decision }) => decision !== 'ALLOW')
    if (failedRules.length === 0) throw new Error('STOP: POLICY_EVALUATION_FAILED')
    const url = canonicalOrigin(policy)
    return failedRules.map(({ ruleId }) => {
      if (ruleId === 'HP-GIT-001') {
        if (state.originUrls.length > 1) return 'origin fetch URL is not canonical and singular'
        if (state.origin !== url) return 'origin is not canonical'
        if (state.originUrls.length !== 1 || state.originUrls[0] !== url) {
          return 'origin fetch URL is not canonical and singular'
        }
        return 'origin push URL is not canonical and singular'
      }
      if (ruleId === 'HP-GIT-002') {
        return state.workspace !== state.cwd
          ? 'cwd is not the repository root'
          : 'exactly one canonical worktree is required'
      }
      if (ruleId === 'HP-GIT-003' || ruleId === 'HP-GIT-005') {
        return 'tracked or unowned WIP is present'
      }
      if (ruleId === 'HP-GIT-004') return 'Git lock files are present'
      return 'STOP: POLICY_EVALUATION_FAILED'
    })
  }
  return []
}

const configValues = (value: string) => value.split('\n').map((item) => item.trim()).filter(Boolean)

const readGitBooleanConfig = (cwd: string, key: string) => {
  try {
    const values = configValues(runGit(cwd, ['config', '--type=bool', '--get-all', key]))
    const invalid = values.some((value) => value !== 'true' && value !== 'false')
    return { values, invalid }
  } catch (error) {
    if (error && typeof error === 'object' && 'status' in error && error.status === 1) {
      return { values: [] as string[], invalid: false }
    }
    return { values: [] as string[], invalid: true }
  }
}

const readPushConfigurationViolations = (cwd: string, branch: string): string[] => {
  const violations: string[] = []
  if (configValues(readGitConfig(cwd, 'remote.origin.push')).length > 0) {
    violations.push('remote.origin.push refspecs are not permitted')
  }
  const mirror = readGitBooleanConfig(cwd, 'remote.origin.mirror')
  if (mirror.invalid) {
    violations.push('remote.origin.mirror must be a valid Git boolean')
  } else if (mirror.values.some((value) => value === 'true')) {
    violations.push('remote.origin.mirror must not widen pushes')
  }
  if (configValues(readGitConfig(cwd, `branch.${branch}.pushRemote`)).length > 0) {
    violations.push('branch-specific pushRemote is not permitted')
  }
  if (configValues(readGitConfig(cwd, 'remote.pushDefault')).length > 0) {
    violations.push('remote.pushDefault is not permitted')
  }
  const followTags = readGitBooleanConfig(cwd, 'push.followTags')
  if (followTags.invalid) {
    violations.push('push.followTags must be a valid Git boolean')
  } else if (followTags.values.some((value) => value === 'true')) {
    violations.push('push.followTags must not widen pushes')
  }
  const recurseSubmodules = configValues(readGitConfig(cwd, 'push.recurseSubmodules'))
  if (recurseSubmodules.some((value) => value.toLowerCase() !== 'no')) {
    violations.push('push.recurseSubmodules must be unset or no')
  }
  return violations
}

const effectiveOriginViolations = (state: GitFlowAdmissionState, policy: ValidatedPolicy): string[] => {
  const origin = canonicalOrigin(policy)
  const violations: string[] = []
  if (state.effectiveFetchUrls.length !== 1 || state.effectiveFetchUrls[0] !== origin) {
    violations.push('effective origin fetch URL is not canonical and singular')
  }
  if (state.effectivePushUrls.length !== 1 || state.effectivePushUrls[0] !== origin) {
    violations.push('effective origin push URL is not canonical and singular')
  }
  return violations
}

const gitFlowLocalAdmissionViolations = (
  cwd: string,
  action: GitFlowAction,
  kind: GitFlowKind,
  state: GitFlowAdmissionState,
  policy: ValidatedPolicy,
  baseRef: string,
): string[] => {
  const violations = effectiveOriginViolations(state, policy)
  violations.push(...state.pushConfigurationViolations)

  if (action === 'start') {
    const requiredBase = baseRef.slice('refs/heads/'.length)
    if (state.branch !== requiredBase) {
      violations.push(`${kind} start requires ${requiredBase}`)
    } else {
      if (
        state.upstream?.remote !== 'origin' ||
        state.upstream.ref !== `refs/heads/${requiredBase}`
      ) {
        violations.push(`${kind} start requires origin/${requiredBase} upstream`)
      }
      if (state.remoteBranchHead === null || state.head !== state.remoteBranchHead) {
        violations.push(`${kind} start requires local ${requiredBase} to match origin/${requiredBase}`)
      }
    }
    return violations
  }

  if (!new RegExp(`^${kind}\/[^/]+$`).test(state.branch)) {
    violations.push(`${kind} ${action} requires a ${kind} branch`)
  }
  if (action === 'publish') {
    if (state.upstream !== null) violations.push('first publish requires no existing branch upstream')
    if (state.remoteBranchHead !== null) violations.push('first publish requires the remote topic ref to be absent')
  } else {
    if (state.upstream?.remote !== 'origin' || state.upstream.ref !== `refs/heads/${state.branch}`) {
      violations.push(`push requires origin/${state.branch} upstream`)
    }
    if (state.remoteBranchHead === null) violations.push('push requires a local remote-tracking topic ref')
    else if (!isAncestor(cwd, state.remoteBranchHead, state.head)) {
      violations.push('remote topic ref is not an ancestor of local HEAD')
    }
  }
  return violations
}

const gitFlowProofLocalViolations = (
  action: GitFlowAction,
  state: GitFlowAdmissionState,
  proof: GitFlowBinding,
): string[] => {
  if (action === 'start') return []
  const violations: string[] = []
  const expectedRef = `refs/heads/${state.branch}`
  if (proof.origin !== state.origin || proof.ref !== expectedRef) {
    violations.push('proof origin/ref does not match checkout')
  }
  if (proof.upstream !== `origin/${state.branch}`) {
    violations.push('proof upstream does not match branch')
  }
  if (proof.head !== state.head) violations.push('proof H does not match current HEAD')
  if (proof.tree !== state.tree) violations.push('proof tree does not match current HEAD')
  return violations
}

const readLocalAdmissionState = (
  cwd: string,
  action: GitFlowAction,
  policy: ValidatedPolicy,
): GitFlowAdmissionState => {
  const origin = readGitConfig(cwd, 'remote.origin.url')
  const originUrls = readGitConfigValues(cwd, 'remote.origin.url')
  const configuredPushOrigins = readGitConfigValues(cwd, 'remote.origin.pushurl')
  const branch = runGit(cwd, ['branch', '--show-current']).trim()
  const upstreamRemote = readGitConfig(cwd, `branch.${branch}.remote`)
  const upstreamRef = readGitConfig(cwd, `branch.${branch}.merge`)
  const pushOrigins = configuredPushOrigins.length > 0 ? configuredPushOrigins : originUrls
  const earlyPushConfigurationViolations = action === 'start'
    ? null
    : readPushConfigurationViolations(cwd, branch)
  if (earlyPushConfigurationViolations && earlyPushConfigurationViolations.length > 0) {
    throw new Error(earlyPushConfigurationViolations.join('; '))
  }
  const effectiveFetchUrls = readRemoteUrls(cwd, false)
  const effectivePushUrls = readRemoteUrls(cwd, true)

  const head = runGit(cwd, ['rev-parse', 'HEAD']).trim()
  const status = runGit(cwd, ['status', '--porcelain', '--untracked-files=all', '--ignored'])
  const workspace = realpathSync(runGit(cwd, ['rev-parse', '--show-toplevel']).trim())
  const resolvedCwd = realpathSync(resolve(cwd))
  const envPath = stringParameter(policy, 'HP-GIT-005', 'root_env_metadata_exception', 'path')
  const envStatusEntry = stringParameter(policy, 'HP-GIT-005', 'root_env_metadata_exception', 'status_entry')
  const rootEnv = readRootEnvFacts(
    workspace,
    resolvedCwd,
    status.split(/\r?\n/).includes(envStatusEntry) ? envStatusEntry : null,
    envPath,
  )
  const remoteBranchHead = branch ? readRef(cwd, `refs/remotes/origin/${branch}`) : null

  const tree = action === 'start' ? null : runGit(cwd, ['rev-parse', 'HEAD^{tree}']).trim()
  const localState: GitFlowAdmissionState = {
    origin,
    originUrls,
    pushOrigins,
    effectiveFetchUrls,
    effectivePushUrls,
    pushConfigurationViolations:
      earlyPushConfigurationViolations ?? readPushConfigurationViolations(cwd, branch),
    branch,
    head,
    upstream:
      upstreamRemote || upstreamRef ? { remote: upstreamRemote, ref: upstreamRef } : null,
    remoteBranchHead,
    liveRemoteBranchHead: null,
    liveBaseHead: null,
    tree,
    mergeBase: null,
    diffFingerprint: null,
    remoteHeadIsAncestor: null,
    status,
    workspace,
    cwd: resolvedCwd,
    rootEnv,
    worktrees: readWorktrees(cwd),
    gitLocks: readGitLocks(cwd),
  }

  return localState
}

export const readGitFlowAdmissionState = (
  cwd: string,
  action: GitFlowAction,
  kind: GitFlowKind,
  options: GitFlowAdmissionReadOptions,
): GitFlowAdmissionState => {
  const policy = options.policy
  const expectedOrigin = canonicalOrigin(policy)
  const localState = readLocalAdmissionState(cwd, action, policy)
  const { branch, head } = localState
  const policyViolations = policyGitFailures(localState, policy)
  if (policyViolations.length > 0) throw new Error(policyViolations.join('; '))
  const localViolations = gitFlowLocalAdmissionViolations(cwd, action, kind, localState, policy, options.baseRef)
  if (localViolations.length > 0) throw new Error(localViolations.join('; '))
  const proofLocalViolations = options.proof
    ? gitFlowProofLocalViolations(action, localState, options.proof)
    : []
  if (proofLocalViolations.length > 0) throw new Error(proofLocalViolations.join('; '))
  if (action === 'start') return localState

  const remoteReader = options.dependencies?.readRemoteRef ?? ((url, ref) => readRemoteRef(cwd, url, ref))
  const targetBase = options.baseRef.slice('refs/heads/'.length)
  const liveRemoteBranchHead = remoteReader(expectedOrigin, `refs/heads/${branch}`)
  const liveBaseHead = remoteReader(expectedOrigin, `refs/heads/${targetBase}`)
  let mergeBase: string | null = null
  let diffFingerprint: string | null = null
  let remoteHeadIsAncestor: boolean | null = null
  if (liveBaseHead) {
    mergeBase = runGit(cwd, ['merge-base', liveBaseHead, head]).trim()
    diffFingerprint = createHash('sha256')
      .update(
        runGit(cwd, [
          'diff',
          '--raw',
          '--no-abbrev',
          '--no-ext-diff',
          '--no-renames',
          '-z',
          `${mergeBase}...${head}`,
        ]),
      )
      .digest('hex')
  }
  if (action === 'push' && liveRemoteBranchHead && localState.remoteBranchHead) {
    remoteHeadIsAncestor = isAncestor(cwd, localState.remoteBranchHead, head)
  }

  return {
    ...localState,
    liveRemoteBranchHead,
    liveBaseHead,
    mergeBase,
    diffFingerprint,
    remoteHeadIsAncestor,
  }
}

type RecoveryPatchPhase = 'before-stage' | 'before-commit'

type RecoveryPatchEntry = { path: string; mode: string; blob: string }

const recoveryPathIsSafe = (path: string): boolean =>
  path.length > 0 &&
  path.length <= 1024 &&
  path.split('/').every((part) =>
    part.length > 0 && part !== '.' && part !== '..' &&
    !/^\.git$/i.test(part) && !/^\.env/i.test(part) && /^[A-Za-z0-9_.-]+$/.test(part),
  )

export const assertRecoveryGitBoundary = (cwd: string): void => {
  const root = resolve(cwd)
  if (realpathSync(root) !== root) throw new Error('noncanonical Recovery checkout')
  const allowedGitEnvironment = new Set([
    'GIT_OPTIONAL_LOCKS', 'GIT_CONFIG_NOSYSTEM', 'GIT_CONFIG_GLOBAL', 'GIT_TERMINAL_PROMPT',
    'GIT_NO_REPLACE_OBJECTS', 'GIT_NO_LAZY_FETCH', 'GIT_ATTR_NOSYSTEM',
    'GIT_ALLOW_PROTOCOL',
  ])
  if (Object.keys(process.env).some((key) => key.startsWith('GIT_') && !allowedGitEnvironment.has(key)) ||
      Object.keys(process.env).some((key) => /^(?:https?_proxy|all_proxy|no_proxy|ssh_auth_sock|ssh_askpass|curl_home|netrc|node_options)$/i.test(key)) ||
      process.env.GIT_CONFIG_NOSYSTEM !== '1' || process.env.GIT_CONFIG_GLOBAL !== '/dev/null' ||
      process.env.GIT_TERMINAL_PROMPT !== '0' || process.env.GIT_NO_REPLACE_OBJECTS !== '1' ||
      process.env.GIT_NO_LAZY_FETCH !== '1' || process.env.GIT_ATTR_NOSYSTEM !== '1' ||
      process.env.GIT_OPTIONAL_LOCKS !== '0' ||
      (process.env.GIT_ALLOW_PROTOCOL !== 'file' && process.env.GIT_ALLOW_PROTOCOL !== 'https')) {
    throw new Error('unsafe Recovery Git environment')
  }
  const gitDir = join(root, '.git')
  for (const name of ['', 'config', 'HEAD', 'index', 'objects', 'objects/info', 'refs', 'info',
    'info/attributes', 'info/exclude', 'info/grafts', 'objects/pack', 'hooks', 'packed-refs', 'worktrees', 'reftable']) {
    if (lstatSync(join(gitDir, name), { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error('symlinked Git administrative path')
    }
  }
  if (!lstatSync(gitDir).isDirectory() ||
      !lstatSync(join(gitDir, 'config')).isFile() || !lstatSync(join(gitDir, 'HEAD')).isFile() ||
      ['commondir', 'config.worktree', 'objects/info/alternates', 'objects/info/http-alternates', 'info/grafts']
        .some((name) => lstatSync(join(gitDir, name), { throwIfNoEntry: false }))) {
    throw new Error('unsupported Recovery Git layout')
  }
  if (readdirSync(gitDir).some((name) => /^sharedindex\.[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(name))) {
    throw new Error('split index is unsupported')
  }
  if (['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'REBASE_HEAD', 'BISECT_LOG', 'sequencer',
    'rebase-apply', 'rebase-merge'].some((name) => lstatSync(join(gitDir, name), { throwIfNoEntry: false }))) {
    throw new Error('Git operation in progress')
  }
  const packs = join(gitDir, 'objects/pack')
  if (lstatSync(packs, { throwIfNoEntry: false }) && readdirSync(packs).some((name) => name.endsWith('.promisor'))) {
    throw new Error('partial-clone promisor packs are unsupported')
  }
  const hooksPath = join(gitDir, 'hooks')
  if (lstatSync(hooksPath, { throwIfNoEntry: false }) &&
      readdirSync(hooksPath).some((name) => {
        if (name.endsWith('.sample')) return false
        const metadata = lstatSync(join(hooksPath, name))
        return metadata.isSymbolicLink() || (metadata.mode & 0o111) !== 0
      })) throw new Error('executable or symlinked Git hook is unsupported')
  const keys = runGit(root, ['config', '--local', '--no-includes', '--null', '--name-only', '--list'])
    .split('\0').filter(Boolean).map((key) => key.toLowerCase())
  if (keys.some((key) => /^(?:include\.path|includeif\..*\.path|filter\..*|core\.(?:worktree|attributesfile|excludesfile|hookspath|fsmonitor|sshcommand)|gitflow\.path\.hooks|extensions\.(?:worktreeconfig|partialclone)|remote\..*\.promisor|diff\.external|credential\..*|gpg\..*|commit\.gpgsign|tag\.gpgsign|url\..*\.(?:insteadof|pushinsteadof))$/.test(key))) {
    throw new Error('unsupported Recovery Git configuration')
  }
  const actual = runGit(root, [
    'rev-parse', '--path-format=absolute', '--show-toplevel', '--absolute-git-dir', '--git-common-dir',
  ]).trimEnd()
  if (actual !== [root, gitDir, gitDir].join('\n')) throw new Error('unexpected Recovery Git directory')
}

const assertRecoveryFetchConfiguration = (cwd: string): void => {
  const mapping = readGitConfigValues(cwd, 'remote.origin.fetch')
  const tagOption = readGitConfigValues(cwd, 'remote.origin.tagOpt')
  if (mapping.length !== 1 || mapping[0] !== '+refs/heads/*:refs/remotes/origin/*' ||
      tagOption.length > 1 || (tagOption.length === 1 && tagOption[0] !== '--no-tags')) {
    throw new Error('unsupported Recovery fetch mapping or tag option')
  }
  for (const key of ['fetch.prune', 'fetch.pruneTags', 'remote.origin.prune', 'remote.origin.pruneTags',
    'fetch.recurseSubmodules', 'submodule.recurse', 'fetch.writeCommitGraph']) {
    const value = readGitBooleanConfig(cwd, key)
    if (value.invalid || value.values.some((entry) => entry === 'true')) {
      throw new Error(`unsafe Recovery fetch configuration: ${key}`)
    }
  }
  if (readGitConfigValues(cwd, 'remote.origin.uploadpack').length ||
      readGitConfigValues(cwd, 'remote.origin.proxy').length) throw new Error('unsafe origin transport configuration')
}

const assertRecoveryFlowConfiguration = (cwd: string): void => {
  for (const [key, expected] of [
    ['gitflow.version', '1.0'], ['gitflow.branch.feature.type', 'topic'],
    ['gitflow.branch.feature.parent', 'dev'], ['gitflow.branch.feature.startpoint', 'dev'],
    ['gitflow.branch.feature.prefix', 'feature/'], ['gitflow.branch.dev.type', 'base'],
  ]) {
    const values = readGitConfigValues(cwd, key)
    if (values.length !== 1 || values[0] !== expected) throw new Error(`unsupported Git Flow configuration: ${key}`)
  }
  const origin = readGitConfigValues(cwd, 'gitflow.origin')
  if (origin.length > 1 || (origin.length === 1 && origin[0] !== 'origin')) {
    throw new Error('unsupported Git Flow origin')
  }
}

export const readRecoveryFetchInventory = (cwd: string) => {
  const remote = runGit(cwd, ['ls-remote', '--heads', 'origin']).trim()
  const heads = remote ? remote.split('\n').map((line) => {
    const match = /^([0-9a-f]{40})\t(refs\/heads\/\S+)$/.exec(line)
    if (!match || match[2].includes("'")) throw new Error('invalid remote head inventory')
    return { ref: match[2], oid: match[1] }
  }).sort((left, right) => left.ref.localeCompare(right.ref)) : []
  if (new Set(heads.map(({ ref }) => ref)).size !== heads.length) throw new Error('duplicate remote head')
  const rawTracking = runGit(cwd, [
    'for-each-ref', '--format=%(refname) %(objectname) %(symref)', 'refs/remotes/origin/',
  ])
  const tracking = rawTracking.split('\n').filter(Boolean).map((line) => {
    const match = /^(refs\/remotes\/origin\/\S+) ([0-9a-f]{40}) ?(\S*)$/.exec(line)
    if (!match) throw new Error('invalid tracking inventory')
    return { ref: match[1], oid: match[2], symref: match[3] }
  }).sort((left, right) => left.ref.localeCompare(right.ref))
  const fetchPath = join(resolve(cwd), '.git/FETCH_HEAD')
  const metadata = lstatSync(fetchPath, { bigint: true, throwIfNoEntry: false })
  let fetchHead: { digest: string; device: string; inode: string; mtime: string; ctime: string;
    entries: Array<{ ref: string; oid: string }> } | null = null
  if (metadata) {
    if (!isCanonicalRegularFile(fetchPath, metadata)) throw new Error('unsafe FETCH_HEAD')
    const bytes = readFileSync(fetchPath)
    const after = lstatSync(fetchPath, { bigint: true })
    if (!samePolicyFileSnapshot(metadata, after)) throw new Error('FETCH_HEAD changed during observation')
    const lines = bytes.toString('utf8').split('\n')
    if (lines.pop() !== '') throw new Error('invalid FETCH_HEAD termination')
    const entries = lines.map((line) => {
      const match = /^([0-9a-f]{40})\t(?:not-for-merge)?\tbranch '([^']+)' of .+$/.exec(line)
      if (!match) throw new Error('invalid FETCH_HEAD entry')
      return { ref: `refs/heads/${match[2]}`, oid: match[1] }
    }).sort((left, right) => left.ref.localeCompare(right.ref))
    if (new Set(entries.map(({ ref }) => ref)).size !== entries.length) throw new Error('duplicate FETCH_HEAD entry')
    fetchHead = {
      digest: createHash('sha256').update(bytes).digest('hex'), device: String(metadata.dev),
      inode: String(metadata.ino), mtime: String(metadata.mtimeNs), ctime: String(metadata.ctimeNs), entries,
    }
  }
  return { heads, tracking, fetchHead }
}

const parseIndexEntry = (output: string, path: string): { mode: string; blob: string } | null => {
  if (!output) return null
  const records = output.split('\0')
  if (records.length !== 2 || records[1] !== '') throw new Error('ambiguous index entry')
  const match = /^(100644|100755) ([0-9a-f]{40}) 0\t([^\0]+)$/.exec(records[0])
  if (!match || match[3] !== path) throw new Error('unsupported index entry')
  return { mode: match[1], blob: match[2] }
}

const readHeadEntry = (cwd: string, path: string): { mode: string; blob: string } | null => {
  const output = runGit(cwd, ['ls-tree', '-z', 'HEAD', '--', path])
  if (!output) return null
  const records = output.split('\0')
  if (records.length !== 2 || records[1] !== '') throw new Error('ambiguous HEAD entry')
  const match = /^(100644|100755) blob ([0-9a-f]{40})\t([^\0]+)$/.exec(records[0])
  if (!match || match[3] !== path) throw new Error('unsupported HEAD entry')
  return { mode: match[1], blob: match[2] }
}

/** Read-only boundary for a reviewed Recovery patch; this does not authorize an effect. */
export const readRecoveryPatchBoundary = (
  cwd: string,
  options: {
    phase: RecoveryPatchPhase
    branch: string
    parent: string
    manifest: readonly string[]
    fingerprint: string
  },
): { fingerprint: string; entries: RecoveryPatchEntry[] } => {
  const { phase, branch, parent, manifest, fingerprint } = options
  if (phase !== 'before-stage' && phase !== 'before-commit') throw new Error('unsupported patch phase')
  if (!/^feature\/[A-Za-z0-9._-]+$/.test(branch)) throw new Error('invalid Recovery branch')
  if (!/^[0-9a-f]{40}$/.test(parent) || !/^[0-9a-f]{64}$/.test(fingerprint)) {
    throw new Error('invalid patch binding')
  }
  if (!manifest.length || new Set(manifest.map((path) => path.toLowerCase())).size !== manifest.length ||
      !manifest.every(recoveryPathIsSafe)) {
    throw new Error('invalid literal patch manifest')
  }

  assertRecoveryGitBoundary(cwd)
  const policy = loadRecoveryPolicy()
  const state = readLocalAdmissionState(cwd, 'start', policy)
  if (state.branch !== branch || state.head !== parent) throw new Error('Recovery branch or parent changed')
  const originFailures = effectiveOriginViolations(state, policy)
  if (originFailures.length || state.pushConfigurationViolations.length) {
    throw new Error([...originFailures, ...state.pushConfigurationViolations].join('; '))
  }

  const indexFlags = runGit(cwd, ['ls-files', '-v', '-z']).split('\0').filter(Boolean)
  if (indexFlags.some((entry) => !entry.startsWith('H '))) throw new Error('unsupported index flags or entries')
  const rawStatus = runGit(cwd, [
    'status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all', '--ignored',
  ])
  const records = rawStatus.split('\0')
  if (records.pop() !== '') throw new Error('invalid status output')
  const owned = new Map<string, string>()
  const paths = new Set(manifest)
  for (const record of records) {
    if (record.length < 4 || record[2] !== ' ') throw new Error('invalid status record')
    const code = record.slice(0, 2)
    const path = record.slice(3)
    if (!paths.has(path)) continue
    if (owned.has(path)) throw new Error('duplicate manifest status')
    const allowed = phase === 'before-stage' ? [' M', '??'] : ['M ', 'A ']
    if (!allowed.includes(code)) throw new Error('unsupported manifest status')
    owned.set(path, code)
  }
  if (owned.size !== manifest.length) throw new Error('manifest does not match changed paths')

  const remainingStatus = state.status.split(/\r?\n/).filter((line) => {
    const path = line.slice(3)
    return !owned.has(path) || line.slice(0, 2) !== owned.get(path)
  }).join('\n')
  const failures = policyGitFailures({ ...state, status: remainingStatus }, policy)
  if (failures.length) throw new Error(failures.join('; '))

  const entries = [...manifest].sort().map((path): RecoveryPatchEntry => {
    const fullPath = resolve(state.workspace, path)
    const before = lstatSync(fullPath, { bigint: true })
    if (!isCanonicalRegularFile(fullPath, before)) throw new Error('manifest path is not a canonical regular file')
    const bytes = readFileSync(fullPath)
    const after = lstatSync(fullPath, { bigint: true })
    if (!samePolicyFileSnapshot(before, after) || !isCanonicalRegularFile(fullPath, after)) {
      throw new Error('manifest path changed while reading')
    }
    if ((before.mode & 0o011n) !== 0n && (before.mode & 0o100n) === 0n) {
      throw new Error('ambiguous executable mode')
    }
    const mode = (before.mode & 0o100n) === 0n ? '100644' : '100755'
    const blob = gitBlobId(bytes)
    const headEntry = readHeadEntry(cwd, path)
    const indexEntry = parseIndexEntry(runGit(cwd, ['ls-files', '--stage', '-z', '--', path]), path)
    const code = owned.get(path)
    if (code === '??' || code === 'A ') {
      if (headEntry !== null || mode !== '100644') throw new Error('unsupported new file')
      if (phase === 'before-stage' && indexEntry !== null) throw new Error('new file already indexed')
    } else {
      if (!headEntry || headEntry.mode !== mode) throw new Error('unsupported file mode or HEAD entry')
      if (phase === 'before-stage' && (indexEntry?.mode !== headEntry.mode || indexEntry.blob !== headEntry.blob)) {
        throw new Error('index differs from parent')
      }
    }
    if (phase === 'before-commit' && (indexEntry?.mode !== mode || indexEntry.blob !== blob)) {
      throw new Error('staged file differs from reviewed working file')
    }
    return { path, mode, blob }
  })
  const actual = createHash('sha256').update(JSON.stringify({ parent, entries })).digest('hex')
  if (actual !== fingerprint) throw new Error('reviewed patch fingerprint changed')
  const reread = readLocalAdmissionState(cwd, 'start', policy)
  if (reread.head !== state.head || reread.branch !== state.branch || reread.status !== state.status ||
      reread.gitLocks.length || reread.workspace !== state.workspace) {
    throw new Error('checkout changed during Recovery validation')
  }
  return { fingerprint: actual, entries }
}

const proofStringFields = [
  'issue',
  'work_order_url',
  'founder_attestation_url',
  'task_scope',
  'mode',
  'kind',
  'action',
  'origin',
  'ref',
  'upstream',
  'head',
  'tree',
  'reviewed_base',
  'merge_base',
  'diff_fingerprint',
  'material_inputs',
  'writer_child',
  'reviewer_child',
  'host',
  'permissions',
  'reviewer_verdict',
  'findings',
  'no_mutation',
  'root_readback',
  'root_provenance',
  'remote_ref',
  'current_base',
  'observed_at',
]

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const compactJson = (source: string): string => {
  let result = ''
  let insideString = false
  let escaped = false
  for (const character of source) {
    if (insideString) {
      result += character
      if (escaped) escaped = false
      else if (character === '\\') escaped = true
      else if (character === '"') insideString = false
    } else if (character === '"') {
      insideString = true
      result += character
    } else if (!/\s/.test(character)) {
      result += character
    }
  }
  return result
}

const requiredString = (record: Record<string, unknown>, key: (typeof proofStringFields)[number]) => {
  const value = record[key]
  if (typeof value !== 'string' || value.length > 2_048) {
    throw new Error(`proof field is missing or invalid: ${key}`)
  }
  return value
}

export const parsePublishProof = (source: string, action: 'publish' | 'push', kind: GitFlowKind, policy: ValidatedPolicy): PublishProof => {
  if (Buffer.byteLength(source, 'utf8') > maximumProofBytes) throw new Error('proof input is too large')

  let parsed: unknown
  try {
    parsed = JSON.parse(source)
  } catch {
    throw new Error('proof input is not valid JSON')
  }
  if (!isRecord(parsed)) throw new Error('proof input must be one JSON object')
  if (JSON.stringify(parsed) !== compactJson(source)) {
    throw new Error('proof input has duplicate keys or noncanonical encoding')
  }

  const allowedKeys = new Set<string>(['schema_version', ...proofStringFields])
  const keys = Object.keys(parsed)
  const unknown = keys.filter((key) => !allowedKeys.has(key))
  const missing = [...allowedKeys].filter((key) => !Object.hasOwn(parsed, key))
  if (unknown.length > 0) throw new Error('proof contains an unsupported field')
  if (missing.length > 0) throw new Error(`proof is missing field: ${missing[0]}`)
  if (parsed.schema_version !== 1) throw new Error('proof schema_version must be 1')

  const issue = requiredString(parsed, 'issue')
  const work_order_url = requiredString(parsed, 'work_order_url')
  const founder_attestation_url = requiredString(parsed, 'founder_attestation_url')
  const task_scope = requiredString(parsed, 'task_scope')
  const mode = requiredString(parsed, 'mode')
  const proof_kind = requiredString(parsed, 'kind')
  const proof_action = requiredString(parsed, 'action')
  const origin = requiredString(parsed, 'origin')
  const ref = requiredString(parsed, 'ref')
  const upstream = requiredString(parsed, 'upstream')
  const head = requiredString(parsed, 'head')
  const tree = requiredString(parsed, 'tree')
  const reviewed_base = requiredString(parsed, 'reviewed_base')
  const merge_base = requiredString(parsed, 'merge_base')
  const diff_fingerprint = requiredString(parsed, 'diff_fingerprint')
  const material_inputs = requiredString(parsed, 'material_inputs')
  const writer_child = requiredString(parsed, 'writer_child')
  const reviewer_child = requiredString(parsed, 'reviewer_child')
  const host = requiredString(parsed, 'host')
  const permissions = requiredString(parsed, 'permissions')
  const reviewer_verdict = requiredString(parsed, 'reviewer_verdict')
  const findings = requiredString(parsed, 'findings')
  const no_mutation = requiredString(parsed, 'no_mutation')
  const root_readback = requiredString(parsed, 'root_readback')
  const root_provenance = requiredString(parsed, 'root_provenance')
  const remote_ref = requiredString(parsed, 'remote_ref')
  const current_base = requiredString(parsed, 'current_base')
  const observed_at = requiredString(parsed, 'observed_at')

  if (!/^\d+$/.test(issue)) throw new Error('proof issue must be a numeric Issue number')
  const issuePrefix = `${canonicalOrigin(policy).slice(0, -4)}/issues/${issue}#issuecomment-`
  const isIssueComment = (url: string) => url.startsWith(issuePrefix) && /^\d+$/.test(url.slice(issuePrefix.length))
  if (!isIssueComment(work_order_url) || !isIssueComment(founder_attestation_url)) {
    throw new Error('proof authority URLs must identify exact comments on its Issue')
  }
  if (task_scope !== 'SOURCE' && task_scope !== 'NON_SOURCE') throw new Error('proof task_scope is unsupported')
  if (
    mode !== 'PR_FIRST_FINAL_HEAD' &&
    mode !== 'PRE_PUBLISH_CANDIDATE_PILOT' &&
    mode !== 'MANDATORY_PRE_PUBLISH'
  ) throw new Error('proof mode is unsupported')
  if (proof_kind !== 'feature' && proof_kind !== 'release' && proof_kind !== 'hotfix') {
    throw new Error('proof kind is unsupported')
  }
  if (
    mode !== 'PR_FIRST_FINAL_HEAD' &&
    task_scope !== 'SOURCE' &&
    !(task_scope === 'NON_SOURCE' && (proof_kind === 'release' || proof_kind === 'hotfix'))
  ) {
    throw new Error('candidate NON_SOURCE mode is limited to release or hotfix')
  }
  if (proof_action !== 'publish' && proof_action !== 'push') throw new Error('proof action is unsupported')
  if (proof_kind !== kind || proof_action !== action) throw new Error('proof action or kind does not match Guard')
  if (origin !== canonicalOrigin(policy)) throw new Error('proof origin is not canonical')
  if (root_provenance !== 'ROOT_PROVENANCE_VERIFIED') throw new Error('Root provenance is not verified')
  if (mode === 'PR_FIRST_FINAL_HEAD') {
    if (reviewer_verdict !== 'LEGACY_PR_FIRST_AUTHORIZED') throw new Error('legacy task mode is not positively selected')
    if (reviewer_child !== 'NOT_REQUIRED_LEGACY_MODE') throw new Error('legacy proof must not claim a candidate Reviewer')
  } else {
    if (reviewer_verdict !== 'PRE_PR_REVIEW_PASS') throw new Error('candidate Reviewer PASS is required')
    if (!writer_child || !reviewer_child || writer_child === reviewer_child) {
      throw new Error('candidate proof requires distinct Writer and Reviewer children')
    }
  }
  const shaPattern = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i
  for (const [field, value] of [
    ['head', head],
    ['tree', tree],
    ['reviewed_base', reviewed_base],
    ['merge_base', merge_base],
    ['current_base', current_base],
  ] as const) {
    if (!shaPattern.test(value)) throw new Error(`proof ${field} must be a full Git object id`)
  }
  if (action === 'publish' && remote_ref !== 'ABSENT') {
    throw new Error('first-publish proof must state remote_ref=ABSENT')
  }
  if (action === 'push' && !shaPattern.test(remote_ref)) {
    throw new Error('push proof must identify the current remote ref')
  }
  const requiredEvidence = [
    ref,
    upstream,
    diff_fingerprint,
    material_inputs,
    writer_child,
    host,
    permissions,
    findings,
    no_mutation,
    root_readback,
  ]
  if (requiredEvidence.some((value) => value.trim().length === 0)) {
    throw new Error('proof evidence fields must not be empty')
  }
  if (!Number.isFinite(Date.parse(observed_at))) throw new Error('proof observed_at must be a timestamp')

  return {
    schema_version: 1,
    issue,
    work_order_url,
    founder_attestation_url,
    task_scope,
    mode,
    kind: proof_kind,
    action: proof_action,
    origin,
    ref,
    upstream,
    head,
    tree,
    reviewed_base,
    merge_base,
    diff_fingerprint,
    material_inputs,
    writer_child,
    reviewer_child,
    host,
    permissions,
    reviewer_verdict,
    findings,
    no_mutation,
    root_readback,
    root_provenance,
    remote_ref,
    current_base,
    observed_at,
  }
}

export const gitFlowAdmissionViolations = (
  action: GitFlowAction,
  kind: GitFlowKind,
  state: GitFlowAdmissionState,
  policy: ValidatedPolicy,
  baseRef: string,
  proof?: GitFlowBinding,
): string[] => {
  const violations: string[] = []

  violations.push(...effectiveOriginViolations(state, policy))
  violations.push(...state.pushConfigurationViolations)

  if (action === 'start') {
    const requiredBase = baseRef.slice('refs/heads/'.length)
    if (state.branch !== requiredBase) {
      violations.push(`${kind} start requires ${requiredBase}`)
    } else {
      if (
        state.upstream?.remote !== 'origin' ||
        state.upstream.ref !== `refs/heads/${requiredBase}`
      ) {
        violations.push(`${kind} start requires origin/${requiredBase} upstream`)
      }
      if (state.remoteBranchHead === null || state.head !== state.remoteBranchHead) {
        violations.push(`${kind} start requires local ${requiredBase} to match origin/${requiredBase}`)
      }
    }
    return violations
  }

  if (!proof) {
    violations.push('a bounded proof payload is required on stdin')
    return violations
  }
  if (!new RegExp(`^${kind}\/[^/]+$`).test(state.branch)) {
    violations.push(`${kind} ${action} requires a ${kind} branch`)
  }
  const expectedRef = `refs/heads/${state.branch}`
  const expectedUpstream = `origin/${state.branch}`
  if (proof.origin !== state.origin || proof.ref !== expectedRef) violations.push('proof origin/ref does not match checkout')
  if (proof.upstream !== expectedUpstream) violations.push('proof upstream does not match branch')
  if (proof.head !== state.head) violations.push('proof H does not match current HEAD')
  if (proof.tree !== state.tree) violations.push('proof tree does not match current HEAD')
  if (proof.reviewed_base !== state.liveBaseHead || proof.current_base !== state.liveBaseHead) {
    violations.push('proof reviewed/current base does not match live protected base')
  }
  if (proof.merge_base !== state.mergeBase) violations.push('proof merge base is stale')
  if (proof.diff_fingerprint !== state.diffFingerprint) violations.push('proof changed-path/mode/blob fingerprint is stale')

  if (action === 'publish') {
    if (state.upstream !== null) violations.push('first publish requires no existing branch upstream')
    if (state.remoteBranchHead !== null || state.liveRemoteBranchHead !== null) {
      violations.push('first publish requires the remote topic ref to be absent')
    }
    if (proof.remote_ref !== 'ABSENT') violations.push('first-publish proof remote ref is not absent')
  } else {
    if (state.upstream?.remote !== 'origin' || state.upstream.ref !== `refs/heads/${state.branch}`) {
      violations.push(`push requires origin/${state.branch} upstream`)
    }
    if (state.liveRemoteBranchHead === null) violations.push('push requires an existing live remote topic ref')
    if (state.remoteBranchHead !== state.liveRemoteBranchHead) violations.push('local remote-tracking ref differs from live remote')
    if (state.remoteHeadIsAncestor !== true) violations.push('remote topic ref is not an ancestor of local HEAD')
    if (proof.remote_ref !== state.liveRemoteBranchHead) violations.push('push proof remote ref is stale')
  }
  return violations
}

export const assertGitFlowAdmission = (
  action: GitFlowAction,
  kind: GitFlowKind,
  cwd: string,
  policy: ValidatedPolicy,
  baseRef: string,
  proof?: GitFlowBinding,
  dependencies: GitFlowAdmissionDependencies = {},
): GitFlowAdmissionState => {
  if (action !== 'start' && !proof) throw new Error('publish/push proof is required')
  const state = readGitFlowAdmissionState(cwd, action, kind, { dependencies, proof, policy, baseRef })
  const violations = gitFlowAdmissionViolations(action, kind, state, policy, baseRef, proof)

  if (violations.length > 0) throw new Error(violations.join('; '))
  return state
}

export const runGitFlowAdmissionInput = (
  action: GitFlowAction,
  kind: GitFlowKind,
  cwd: string,
  policy: ValidatedPolicy,
  baseRef: string,
  proofInput?: string,
  dependencies: GitFlowAdmissionDependencies = {},
): GitFlowAdmissionState => {
  const proof = action === 'start'
    ? undefined
    : parsePublishProof(proofInput ?? '', action, kind, policy)
  return assertGitFlowAdmission(action, kind, cwd, policy, baseRef, proof, dependencies)
}

type RecoveryOperation = 'START_FEATURE' | 'STAGE_COMMIT' | 'PUBLISH_FEATURE' | 'PUSH_FEATURE'
type RecoveryPhase = 'effect' | RecoveryPatchPhase
export type RecoveryProof = {
  operation: RecoveryOperation
  phase: RecoveryPhase
  topic: string
  parent: string
  manifest: string[]
  patch_fingerprint: string
  writer_ref: string
  reviewer_ref: string
  grant_ref: string
  operation_ref: string
  dispatch_ref: string
  known_consumed: string[]
  dispatch: 'COMMITTED'
  commitment: string
  observed_commitment: string
  transition_commitment: string
}

export const parseRecoveryProof = (source: string, operation: RecoveryOperation): RecoveryProof => {
  if (Buffer.byteLength(source, 'utf8') > maximumProofBytes) throw new Error('Recovery proof is too large')
  let value: unknown
  try { value = JSON.parse(source) } catch { throw new Error('invalid Recovery proof JSON') }
  if (!isRecord(value) || JSON.stringify(value) !== compactJson(source)) {
    throw new Error('invalid or noncanonical Recovery proof')
  }
  const fields = ['operation', 'phase', 'topic', 'parent', 'manifest', 'patch_fingerprint',
    'writer_ref', 'reviewer_ref', 'grant_ref', 'operation_ref', 'dispatch_ref', 'known_consumed', 'dispatch', 'commitment',
    'observed_commitment', 'transition_commitment']
  if (Object.keys(value).length !== fields.length || fields.some((field) => !Object.hasOwn(value, field))) {
    throw new Error('unsupported Recovery proof fields')
  }
  const { phase, topic, parent, manifest, patch_fingerprint, writer_ref, reviewer_ref, grant_ref,
    operation_ref, dispatch_ref, known_consumed, dispatch, commitment, observed_commitment, transition_commitment } = value
  if (value.operation !== operation ||
      !['START_FEATURE', 'STAGE_COMMIT', 'PUBLISH_FEATURE', 'PUSH_FEATURE'].includes(operation)) {
    throw new Error('Recovery operation mismatch')
  }
  if ((operation === 'STAGE_COMMIT' && phase !== 'before-stage' && phase !== 'before-commit') ||
      (operation !== 'STAGE_COMMIT' && phase !== 'effect')) throw new Error('invalid Recovery phase')
  if (typeof topic !== 'string' || !/^feature\/[A-Za-z0-9._-]+$/.test(topic) ||
      typeof parent !== 'string' || !/^[0-9a-f]{40}$/.test(parent) ||
      typeof commitment !== 'string' || !/^[0-9a-f]{64}$/.test(commitment) ||
      typeof observed_commitment !== 'string' || !/^[0-9a-f]{64}$/.test(observed_commitment) ||
      typeof transition_commitment !== 'string' ||
      (operation === 'STAGE_COMMIT' ? !/^[0-9a-f]{64}$/.test(transition_commitment) : transition_commitment !== 'NOT_APPLICABLE')) {
    throw new Error('invalid Recovery target binding')
  }
  if (!Array.isArray(manifest) || !manifest.every((path): path is string => typeof path === 'string') ||
      typeof patch_fingerprint !== 'string' ||
      (operation === 'STAGE_COMMIT'
        ? !manifest.length || !/^[0-9a-f]{64}$/.test(patch_fingerprint)
        : manifest.length !== 0 || patch_fingerprint !== 'NOT_APPLICABLE')) {
    throw new Error('invalid Recovery patch binding')
  }
  if ([writer_ref, reviewer_ref, grant_ref, operation_ref, dispatch_ref].some((ref) =>
    typeof ref !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:/#-]{0,511}$/.test(ref),
  ) || typeof writer_ref !== 'string' || typeof reviewer_ref !== 'string' ||
      typeof grant_ref !== 'string' || typeof operation_ref !== 'string' || typeof dispatch_ref !== 'string' ||
      writer_ref === reviewer_ref) {
    throw new Error('invalid Recovery authority references')
  }
  if (!Array.isArray(known_consumed) ||
      !known_consumed.every((ref): ref is string => typeof ref === 'string' && ref.length > 0 && ref.length <= 512) ||
      (known_consumed.includes(operation_ref) || known_consumed.includes(grant_ref)) || dispatch !== 'COMMITTED') {
    throw new Error('Recovery dispatch is consumed or unresolved')
  }
  if (phase !== 'effect' && phase !== 'before-stage' && phase !== 'before-commit') throw new Error('invalid phase')
  return { operation, phase, topic, parent, manifest, patch_fingerprint, writer_ref, reviewer_ref,
    grant_ref, operation_ref, dispatch_ref, known_consumed, dispatch, commitment, observed_commitment, transition_commitment }
}

export const readRecoveryTransitionCommitment = (cwd: string, proof: RecoveryProof): string => {
  if (proof.operation !== 'STAGE_COMMIT' ||
      (proof.phase !== 'before-stage' && proof.phase !== 'before-commit')) throw new Error('invalid transition phase')
  assertRecoveryGitBoundary(cwd)
  const patch = readRecoveryPatchBoundary(cwd, {
    phase: proof.phase, branch: proof.topic, parent: proof.parent,
    manifest: proof.manifest, fingerprint: proof.patch_fingerprint,
  })
  const state = readLocalAdmissionState(cwd, 'start', loadRecoveryPolicy())
  const owned = new Set(proof.manifest)
  const status = state.status.split(/\r?\n/).filter((line) => !owned.has(line.slice(3))).join('\n')
  const config = [
    'remote.origin.fetch', 'remote.origin.tagOpt', 'remote.origin.prune', 'remote.origin.pruneTags',
    'fetch.prune', 'fetch.pruneTags', 'fetch.recurseSubmodules', 'fetch.writeCommitGraph',
    'submodule.recurse', 'core.filemode', 'core.ignorecase', 'core.symlinks', 'core.autocrlf',
    'core.eol', 'core.safecrlf', 'index.sparse', 'extensions.objectformat',
    'gitflow.version', 'gitflow.origin', 'gitflow.branch.feature.type', 'gitflow.branch.feature.parent',
    'gitflow.branch.feature.startpoint', 'gitflow.branch.feature.prefix', 'gitflow.branch.dev.type',
  ].map((key) => [key, readGitConfigValues(cwd, key)])
  const refs = runGit(cwd, ['for-each-ref', '--format=%(refname) %(objectname) %(symref)'])
  const headTarget = runGit(cwd, ['symbolic-ref', '--quiet', 'HEAD']).trim()
  return createHash('sha256').update(JSON.stringify({ state: { ...state, status }, config, refs, headTarget, patch })).digest('hex')
}

/** The digest binds procedural evidence references to freshly observed Git facts, not actor identity. */
export const readRecoveryCommitment = (
  cwd: string,
  proof: RecoveryProof,
  dependencies: GitFlowAdmissionDependencies = {},
): string => {
  assertRecoveryGitBoundary(cwd)
  runGit(cwd, ['check-ref-format', '--branch', proof.topic])
  const authority = {
    operation: proof.operation, phase: proof.phase, topic: proof.topic, parent: proof.parent,
    writer_ref: proof.writer_ref, reviewer_ref: proof.reviewer_ref, grant_ref: proof.grant_ref,
    operation_ref: proof.operation_ref, dispatch_ref: proof.dispatch_ref, known_consumed: proof.known_consumed,
  }
  let facts: unknown
  if (proof.operation === 'STAGE_COMMIT') {
    if (proof.phase !== 'before-stage' && proof.phase !== 'before-commit') throw new Error('invalid stage phase')
    const patch = readRecoveryPatchBoundary(cwd, {
      phase: proof.phase, branch: proof.topic, parent: proof.parent,
      manifest: proof.manifest, fingerprint: proof.patch_fingerprint,
    })
    const state = readLocalAdmissionState(cwd, 'start', loadRecoveryPolicy())
    const indexPath = join(state.workspace, '.git/index')
    const indexBefore = lstatSync(indexPath, { bigint: true })
    if (!isCanonicalRegularFile(indexPath, indexBefore)) throw new Error('invalid Recovery index')
    const indexBytes = readFileSync(indexPath)
    const indexAfter = lstatSync(indexPath, { bigint: true })
    if (!samePolicyFileSnapshot(indexBefore, indexAfter) || !isCanonicalRegularFile(indexPath, indexAfter)) {
      throw new Error('Recovery index changed during observation')
    }
    const index = createHash('sha256').update(indexBytes).digest('hex')
    facts = { patch, state, index }
  } else if (proof.operation === 'START_FEATURE') {
    assertRecoveryFlowConfiguration(cwd)
    const policy = loadRecoveryPolicy()
    const state = readLocalAdmissionState(cwd, 'start', policy)
    const failures = [
      ...policyGitFailures(state, policy), ...effectiveOriginViolations(state, policy),
      ...state.pushConfigurationViolations,
    ]
    if (failures.length) throw new Error(failures.join('; '))
    if (state.head !== proof.parent) throw new Error('Recovery start parent changed')
    const trackingBase = readRef(cwd, 'refs/remotes/origin/dev')
    const target = readRef(cwd, `refs/heads/${proof.topic}`)
    const remoteReader = dependencies.readRemoteRef ?? ((url, ref) => readRemoteRef(cwd, url, ref))
    const base = remoteReader(canonicalOrigin(policy), 'refs/heads/dev')
    const remoteTarget = remoteReader(canonicalOrigin(policy), `refs/heads/${proof.topic}`)
    if (!base || trackingBase !== base) throw new Error('live protected base is not current')
    if (state.branch === 'dev') {
      if (state.head !== base || state.upstream?.remote !== 'origin' ||
          state.upstream.ref !== 'refs/heads/dev' || target !== null || remoteTarget !== null) {
        throw new Error('Recovery start target is occupied or base is invalid')
      }
    } else if (state.branch === proof.topic) {
      if (target !== state.head || !isAncestor(cwd, base, state.head) ||
          (remoteTarget !== null && remoteTarget !== state.head) ||
          (remoteTarget === null && state.upstream !== null) ||
          (remoteTarget !== null && (state.upstream?.remote !== 'origin' ||
            state.upstream.ref !== `refs/heads/${proof.topic}` || state.remoteBranchHead !== remoteTarget))) {
        throw new Error('Recovery branch reuse is not an exact match')
      }
    } else throw new Error('unexpected Recovery start branch')
    facts = { state, base, target, remoteTarget }
  } else {
    const action = proof.operation === 'PUBLISH_FEATURE' ? 'publish' : 'push'
    if (action === 'publish') {
      assertRecoveryFlowConfiguration(cwd)
      assertRecoveryFetchConfiguration(cwd)
    }
    const policy = loadRecoveryPolicy()
    const state = readGitFlowAdmissionState(cwd, action, 'feature', { dependencies, policy, baseRef: 'refs/heads/dev' })
    if (state.branch !== proof.topic || state.head !== proof.parent || !state.tree || !state.liveBaseHead ||
        !state.mergeBase || !state.diffFingerprint) throw new Error('Recovery delivery state is incomplete')
    const binding: GitFlowBinding = {
      origin: state.origin, ref: `refs/heads/${proof.topic}`, upstream: `origin/${proof.topic}`,
      head: state.head, tree: state.tree, reviewed_base: state.liveBaseHead,
      current_base: state.liveBaseHead, merge_base: state.mergeBase,
      diff_fingerprint: state.diffFingerprint, remote_ref: state.liveRemoteBranchHead ?? 'ABSENT',
    }
    const failures = gitFlowAdmissionViolations(action, 'feature', state, policy, 'refs/heads/dev', binding)
    if (failures.length) throw new Error(failures.join('; '))
    const fetch = action === 'publish' ? readRecoveryFetchInventory(cwd) : null
    facts = { state, binding, fetch }
  }
  return createHash('sha256').update(JSON.stringify({ authority, facts })).digest('hex')
}

export const assertRecoveryAdmission = (
  cwd: string,
  proof: RecoveryProof,
  dependencies: GitFlowAdmissionDependencies = {},
): void => {
  const actual = readRecoveryCommitment(cwd, proof, dependencies)
  if (actual !== proof.commitment || actual !== proof.observed_commitment) {
    throw new Error('Recovery evidence commitment is stale')
  }
  if (proof.operation === 'STAGE_COMMIT' &&
      readRecoveryTransitionCommitment(cwd, proof) !== proof.transition_commitment) {
    throw new Error('Recovery staged transition changed')
  }
}

const readProofInputFromStdin = (): string => {
  const chunks: Buffer[] = []
  const buffer = Buffer.alloc(4_096)
  let total = 0
  while (true) {
    const count = readSync(0, buffer, 0, buffer.length, null)
    if (count === 0) break
    total += count
    if (total > maximumProofBytes) throw new Error('proof input is too large')
    chunks.push(Buffer.from(buffer.subarray(0, count)))
  }
  try {
    const source = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, total))
    if (source.length === 0) throw new Error('proof input is required on stdin')
    return source
  } catch (error) {
    if (error instanceof Error && error.message === 'proof input is required on stdin') throw error
    throw new Error('proof input is not valid UTF-8')
  }
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))

if (isEntrypoint) {
  const action = process.argv[2]
  const kind = process.argv[3]

  if (action === 'recovery' &&
      (kind === 'START_FEATURE' || kind === 'STAGE_COMMIT' ||
       kind === 'PUBLISH_FEATURE' || kind === 'PUSH_FEATURE') && process.argv.length === 4) {
    try {
      const proof = parseRecoveryProof(readProofInputFromStdin(), kind)
      assertRecoveryAdmission(process.cwd(), proof)
      console.log(`Recovery ${kind} admission passed.`)
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error))
      process.exitCode = 1
    }
  } else if (
    (action !== 'start' && action !== 'publish' && action !== 'push') ||
    (kind !== 'feature' && kind !== 'release' && kind !== 'hotfix')
  ) {
    console.error('usage: admission.ts <start|publish|push> <feature|release|hotfix>')
    process.exitCode = 2
  } else {
    try {
      const proofInput = action === 'start' ? undefined : readProofInputFromStdin()
      const { policy, base, baseRef } = loadNormalPolicy(process.cwd(), kind, action)
      const state = runGitFlowAdmissionInput(action, kind, process.cwd(), policy, baseRef, proofInput)
      if ((action === 'start' ? state.head : state.liveBaseHead) !== base) {
        throw new Error('STOP: NORMAL_BASE_MISMATCH')
      }
      console.log(`Git Flow ${kind} ${action} admission passed.`)
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error))
      process.exitCode = 1
    }
  }
}
