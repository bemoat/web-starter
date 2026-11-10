import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { lstatSync, readSync, readdirSync, realpathSync } from 'node:fs'
import { TextDecoder } from 'node:util'
import { join, resolve } from 'node:path'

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
  rootEnvSafe: boolean
}

export type GitFlowAdmissionDependencies = {
  readRemoteRef?: (canonicalOrigin: string, ref: string) => string | null
}

type GitFlowAdmissionReadOptions = {
  dependencies?: GitFlowAdmissionDependencies
  proof?: PublishProof
}

const expectedOrigin = 'https://github.com/bemoat/web-starter-v2.git'
const maximumProofBytes = 32 * 1024
const preservedUntrackedWip = new Set(['AGENTS.md', 'CLAUDE.md'])
const preservedIgnoredWip = new Set([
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
])

const runGit = (cwd: string, args: string[]) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
    maxBuffer: 50 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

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

const hasSafeRootEnvMetadata = (workspace: string, cwd: string): boolean => {
  if (workspace !== cwd || typeof process.getuid !== 'function') return false

  try {
    const envPath = join(workspace, '.env')
    const ownerUid = BigInt(process.getuid())
    const first = lstatSync(envPath, { bigint: true })

    if (
      !first.isFile() ||
      first.isSymbolicLink() ||
      first.uid !== ownerUid ||
      first.nlink !== 1n ||
      (first.mode & 0o022n) !== 0n
    ) {
      return false
    }

    if (realpathSync(workspace) !== workspace || realpathSync(envPath) !== envPath) {
      return false
    }

    const second = lstatSync(envPath, { bigint: true })
    return (
      first.dev === second.dev &&
      first.ino === second.ino &&
      first.size === second.size &&
      first.mtimeNs === second.mtimeNs &&
      first.ctimeNs === second.ctimeNs &&
      first.uid === second.uid &&
      first.gid === second.gid &&
      first.nlink === second.nlink &&
      first.mode === second.mode
    )
  } catch {
    return false
  }
}

const targetBaseBranch = (kind: GitFlowKind): 'dev' | 'main' =>
  kind === 'feature' ? 'dev' : 'main'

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

const gitFlowLocalAdmissionViolations = (
  cwd: string,
  action: GitFlowAction,
  kind: GitFlowKind,
  state: GitFlowAdmissionState,
): string[] => {
  const violations: string[] = []
  if (state.origin !== expectedOrigin) violations.push('origin is not canonical')
  if (state.originUrls.length !== 1 || state.originUrls[0] !== expectedOrigin) {
    violations.push('origin fetch URL is not canonical and singular')
  }
  if (state.pushOrigins.length === 0 || state.pushOrigins.length > 1 || state.pushOrigins.some((url) => url !== expectedOrigin)) {
    violations.push('origin push URL is not canonical and singular')
  }
  if (state.effectiveFetchUrls.length !== 1 || state.effectiveFetchUrls[0] !== expectedOrigin) {
    violations.push('effective origin fetch URL is not canonical and singular')
  }
  if (state.effectivePushUrls.length !== 1 || state.effectivePushUrls[0] !== expectedOrigin) {
    violations.push('effective origin push URL is not canonical and singular')
  }
  violations.push(...state.pushConfigurationViolations)
  if (state.workspace !== state.cwd) violations.push('cwd is not the repository root')
  const unownedWip = state.status
    .split('\n')
    .filter(Boolean)
    .filter((line) => {
      const path = line.slice(3).replace(/^"(.*)"$/, '$1')
      const root = path.split('/')[0]
      const preserved = line.startsWith('?? ')
        ? preservedUntrackedWip.has(path)
        : line.startsWith('!! ') &&
          (preservedIgnoredWip.has(root) || (line === '!! .env' && state.rootEnvSafe))
      return !preserved
    })
  if (unownedWip.length > 0) violations.push('tracked or unowned WIP is present')
  if (state.worktrees.length !== 1 || state.worktrees[0] !== state.workspace) {
    violations.push('exactly one canonical worktree is required')
  }
  if (state.gitLocks.length > 0) violations.push('Git lock files are present')

  if (action === 'start') {
    const requiredBase = kind === 'hotfix' ? 'main' : 'dev'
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
  proof: PublishProof,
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

export const readGitFlowAdmissionState = (
  cwd: string,
  action: GitFlowAction = 'start',
  kind: GitFlowKind = 'feature',
  options: GitFlowAdmissionReadOptions = {},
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
  const rootEnvSafe = status.split('\n').includes('!! .env')
    ? hasSafeRootEnvMetadata(workspace, resolvedCwd)
    : false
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
    rootEnvSafe,
    worktrees: readWorktrees(cwd),
    gitLocks: readGitLocks(cwd),
  }

  const localViolations = gitFlowLocalAdmissionViolations(cwd, action, kind, localState)
  if (localViolations.length > 0) throw new Error(localViolations.join('; '))
  const proofLocalViolations = options.proof
    ? gitFlowProofLocalViolations(action, localState, options.proof)
    : []
  if (proofLocalViolations.length > 0) throw new Error(proofLocalViolations.join('; '))
  if (action === 'start') return localState

  const remoteReader = options.dependencies?.readRemoteRef ?? ((url, ref) => readRemoteRef(cwd, url, ref))
  const targetBase = targetBaseBranch(kind)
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

export const parsePublishProof = (source: string, action: 'publish' | 'push', kind: GitFlowKind): PublishProof => {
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
  const commentUrl = new RegExp(`^https://github\\.com/bemoat/web-starter-v2/issues/${issue}#issuecomment-\\d+$`)
  if (!commentUrl.test(work_order_url) || !commentUrl.test(founder_attestation_url)) {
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
  if (origin !== expectedOrigin) throw new Error('proof origin is not canonical')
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
  proof?: PublishProof,
): string[] => {
  const violations: string[] = []

  if (state.origin !== expectedOrigin) violations.push('origin is not canonical')
  if (state.originUrls.length !== 1 || state.originUrls[0] !== expectedOrigin) {
    violations.push('origin fetch URL is not canonical and singular')
  }
  if (state.effectiveFetchUrls.length !== 1 || state.effectiveFetchUrls[0] !== expectedOrigin) {
    violations.push('effective origin fetch URL is not canonical and singular')
  }
  if (state.effectivePushUrls.length !== 1 || state.effectivePushUrls[0] !== expectedOrigin) {
    violations.push('effective origin push URL is not canonical and singular')
  }
  if (state.pushOrigins.length === 0 || state.pushOrigins.some((url) => url !== expectedOrigin)) {
    violations.push('origin push URL is not canonical')
  }
  violations.push(...state.pushConfigurationViolations)
  if (state.workspace !== state.cwd) violations.push('cwd is not the repository root')
  const unownedWip = state.status
    .split('\n')
    .filter(Boolean)
    .filter((line) => {
      const path = line.slice(3).replace(/^"(.*)"$/, '$1')
      const root = path.split('/')[0]
      const preserved = line.startsWith('?? ')
        ? preservedUntrackedWip.has(path)
        : line.startsWith('!! ') &&
          (preservedIgnoredWip.has(root) || (line === '!! .env' && state.rootEnvSafe))
      return !preserved
    })
  if (unownedWip.length > 0) violations.push('tracked or unowned WIP is present')
  if (state.worktrees.length !== 1 || state.worktrees[0] !== state.workspace) {
    violations.push('exactly one canonical worktree is required')
  }
  if (state.gitLocks.length > 0) violations.push('Git lock files are present')

  if (action === 'start') {
    const requiredBase = kind === 'hotfix' ? 'main' : 'dev'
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
  proof?: PublishProof,
  dependencies: GitFlowAdmissionDependencies = {},
): GitFlowAdmissionState => {
  if (action !== 'start' && !proof) throw new Error('publish/push proof is required')
  const state = readGitFlowAdmissionState(cwd, action, kind, { dependencies, proof })
  const violations = gitFlowAdmissionViolations(action, kind, state, proof)

  if (violations.length > 0) throw new Error(violations.join('; '))
  return state
}

export const runGitFlowAdmissionInput = (
  action: GitFlowAction,
  kind: GitFlowKind,
  cwd: string,
  proofInput?: string,
  dependencies: GitFlowAdmissionDependencies = {},
): GitFlowAdmissionState => {
  const proof = action === 'start'
    ? undefined
    : parsePublishProof(proofInput ?? '', action, kind)
  return assertGitFlowAdmission(action, kind, cwd, proof, dependencies)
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

  if (
    (action !== 'start' && action !== 'publish' && action !== 'push') ||
    (kind !== 'feature' && kind !== 'release' && kind !== 'hotfix')
  ) {
    console.error('usage: admission.ts <start|publish|push> <feature|release|hotfix>')
    process.exitCode = 2
  } else {
    try {
      const proofInput = action === 'start' ? undefined : readProofInputFromStdin()
      runGitFlowAdmissionInput(action, kind, process.cwd(), proofInput)
      console.log(`Git Flow ${kind} ${action} admission passed.`)
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error))
      process.exitCode = 1
    }
  }
}
