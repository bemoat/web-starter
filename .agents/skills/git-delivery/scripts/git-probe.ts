import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const oid = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/
const digestPattern = /^[a-f0-9]{64}$/
const operationMarkers = new Set([
  'MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'REBASE_HEAD', 'BISECT_START',
  'rebase-apply', 'rebase-merge', 'sequencer',
])

type GateInput = {
  digest: string
  custody: 'writer-release' | 'founder-quiescence' | 'missing' | 'competing'
  dispatch: 'clear' | 'pending' | 'unknown'
}

type ProbeRequest =
  | { verb: 'snapshot' }
  | { verb: 'ancestry'; before: string; after: string }
  | { verb: 'changed-paths'; before: string; after: string }
  | ({ verb: 'check' } & GateInput)
  | ({ verb: 'release-step'; merge: string; ancestry: 'local' | 'remote-verified' } & GateInput)

function parseArguments([verb, ...args]: string[]): ProbeRequest {
  if (verb === 'snapshot' && args.length === 0) return { verb }
  if ((verb === 'ancestry' || verb === 'changed-paths') &&
      args.length === 2 && oid.test(args[0]) && oid.test(args[1])) {
    return { verb, before: args[0], after: args[1] }
  }
  if ((verb === 'check' && args.length === 3) ||
      (verb === 'release-step' && args.length === 5)) {
    const [digest, custody, dispatch, merge, ancestry] = args
    if (digestPattern.test(digest) &&
        (custody === 'writer-release' || custody === 'founder-quiescence' ||
         custody === 'missing' || custody === 'competing') &&
        (dispatch === 'clear' || dispatch === 'pending' || dispatch === 'unknown')) {
      if (verb === 'check') return { verb, digest, custody, dispatch }
      if (oid.test(merge) && (ancestry === 'local' || ancestry === 'remote-verified')) {
        return { verb, digest, custody, dispatch, merge, ancestry }
      }
    }
  }
  throw new Error('unsupported probe or arguments')
}

function createGitReader(root: string) {
  return (args: string[], allowedStatuses = [0]) => {
    const result = spawnSync('git', [
      '-c', 'core.fsmonitor=false',
      '-c', 'core.hooksPath=/dev/null',
      '-c', 'maintenance.auto=false',
      ...args,
    ], {
      cwd: root,
      env: {
        PATH: process.env.PATH,
        LC_ALL: 'C',
        GIT_OPTIONAL_LOCKS: '0',
        GIT_CONFIG_NOSYSTEM: '1',
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_ATTR_NOSYSTEM: '1',
        GIT_CEILING_DIRECTORIES: dirname(root),
        GIT_NO_LAZY_FETCH: '1',
        GIT_NO_REPLACE_OBJECTS: '1',
        GIT_ALLOW_PROTOCOL: '',
        GIT_TERMINAL_PROMPT: '0',
      },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      maxBuffer: 4 * 1024 * 1024,
      timeout: 10_000,
    })
    if (result.error || result.status === null || !allowedStatuses.includes(result.status)) {
      throw new Error(`git ${args[0]} observation failed`)
    }
    if (result.stderr) throw new Error(`git ${args[0]} observation produced diagnostics`)
    if (result.stdout.includes('\ufffd')) throw new Error('unsupported Git output encoding')
    return { status: result.status, output: result.stdout }
  }
}

type GitReader = ReturnType<typeof createGitReader>

type RefEntry = {
  name: string
  object: string
  objectType: string
  symbolicTarget: string | null
  chain: string[]
}

type RefInventory = {
  entries: RefEntry[]
  formatted: string
  dependedRefs: Set<string>
}

const nulRecords = (value: string) => value.split('\0').filter(Boolean)

function readRefInventory(git: GitReader, gitDir: string): RefInventory {
  const stored = new Set<string>()
  function readLooseRefs(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      const metadata = lstatSync(path)
      if (metadata.isSymbolicLink()) throw new Error('unsupported ref storage')
      if (metadata.isDirectory()) readLooseRefs(path)
      else if (metadata.isFile()) {
        if (!entry.name.endsWith('.lock')) stored.add(relative(gitDir, path))
      } else throw new Error('unsupported ref storage')
    }
  }
  readLooseRefs(join(gitDir, 'refs'))
  const packed = join(gitDir, 'packed-refs')
  const packedMetadata = lstatSync(packed, { throwIfNoEntry: false })
  if (packedMetadata) {
    if (!packedMetadata.isFile() || packedMetadata.isSymbolicLink()) {
      throw new Error('unsupported ref storage')
    }
    for (const line of readFileSync(packed, 'utf8').split('\n')) {
      if (!line || line.startsWith('#')) continue
      if (line.startsWith('^')) {
        if (!oid.test(line.slice(1))) throw new Error('unsupported ref storage')
        continue
      }
      const match = line.match(/^([a-f0-9]{40}|[a-f0-9]{64}) (refs\/[^\s]+)$/)
      if (!match) throw new Error('unsupported ref storage')
      stored.add(match[2])
    }
  }
  const output = git([
    'for-each-ref', '--format=%(refname) %(objectname) %(objecttype) %(symref)',
  ]).output.trimEnd()
  const entries: RefEntry[] = output ? output.split('\n').map((line) => {
    const [name, object, objectType, symbolic] = line.split(' ')
    if (!name || !oid.test(object ?? '') || !objectType || !/^(?:blob|tree|commit|tag)$/.test(objectType)) {
      throw new Error('unsupported ref inventory entry')
    }
    if (symbolic && !symbolic.startsWith('refs/')) throw new Error('unsupported symbolic ref target')
    const symbolicTarget = symbolic
      ? git(['symbolic-ref', '--quiet', '--no-recurse', '--', name]).output.trim()
      : ''
    if (symbolic && (!symbolicTarget || !symbolicTarget.startsWith('refs/'))) {
      throw new Error('unresolved symbolic ref target')
    }
    return { name, object, objectType, symbolicTarget: symbolicTarget || null, chain: [name] }
  }) : []
  const byName = new Map(entries.map((entry) => [entry.name, entry]))
  if (byName.size !== entries.length) throw new Error('duplicate ref inventory entry')
  if (stored.size !== byName.size || [...stored].some((name) => !byName.has(name))) {
    throw new Error('unresolved ref inventory')
  }

  const dependedRefs = new Set<string>()
  for (const entry of entries) {
    const seen = new Set([entry.name])
    let current = entry
    while (current.symbolicTarget) {
      const targetName = current.symbolicTarget
      if (seen.has(targetName)) throw new Error('symbolic ref cycle')
      const target = byName.get(targetName)
      if (!target) throw new Error('unresolved symbolic ref target')
      dependedRefs.add(targetName)
      seen.add(targetName)
      entry.chain.push(targetName)
      current = target
    }
  }

  const formatted = entries.map(({ name, object, objectType, chain }) =>
    [name, object, objectType, chain.length > 1 ? JSON.stringify(chain.slice(1)) : '']
      .filter(Boolean).join(' '),
  ).join('\n')
  return { entries, formatted, dependedRefs }
}

function configValues(git: GitReader, key: string) {
  const { output } = git(['config', '--local', '--null', '--get-all', key], [0, 1])
  return output ? output.split('\0').slice(0, -1) : []
}

function readUpstream(git: GitReader, branch: string) {
  if (!branch.startsWith('refs/heads/')) {
    return { branch, remote: [], merge: [], fetch: [], ref: '' }
  }
  const shortBranch = branch.slice('refs/heads/'.length)
  const remote = configValues(git, `branch.${shortBranch}.remote`)
  const merge = configValues(git, `branch.${shortBranch}.merge`)
  const fetch = remote.map((name) => ({
    remote: name,
    refspecs: name === '.' ? [] : configValues(git, `remote.${name}.fetch`),
  }))
  const ref = git(['for-each-ref', '--format=%(upstream)', '--', branch]).output.trim()
  return { branch, remote, merge, fetch, ref }
}

const codexTreeRef = /^refs\/codex\/turn-diffs\/(?:captures\/[0-9]+\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/base|checkpoints\/[0-9a-f]{32}\/[0-9a-f]{32}\/[0-9]+\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/

function safetyRelevantRefs(inventory: RefInventory, actionRefs: Set<string>) {
  return inventory.entries.filter((entry) =>
    !(
      codexTreeRef.test(entry.name) &&
      entry.objectType === 'tree' &&
      !entry.symbolicTarget &&
      !inventory.dependedRefs.has(entry.name) &&
      !actionRefs.has(entry.name)
    ),
  ).map(({ name, object, objectType, chain }) =>
    [name, object, objectType, chain.length > 1 ? JSON.stringify(chain.slice(1)) : '']
      .filter(Boolean).join(' '),
  ).join('\n')
}

function checkout() {
  const script = fileURLToPath(import.meta.url)
  const root = resolve(dirname(script), '../../../..')
  if (script !== join(root, '.agents/skills/git-delivery/scripts/git-probe.ts') ||
      realpathSync(script) !== script || realpathSync(root) !== root || process.cwd() !== root) {
    throw new Error('run the checked-in probe from its canonical checkout root')
  }

  const gitDir = join(root, '.git')
  for (const name of ['', 'config', 'HEAD', 'objects', 'objects/info', 'refs', 'info',
    'index', 'packed-refs', 'info/exclude', 'info/attributes', 'worktrees', 'reftable']) {
    const entry = join(gitDir, name)
    if (lstatSync(entry, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error('Git administrative path is a symlink')
    }
  }
  if (!lstatSync(gitDir).isDirectory() ||
      ['commondir', 'config.worktree', 'objects/info/alternates', 'objects/info/http-alternates']
        .some((name) => lstatSync(join(gitDir, name), { throwIfNoEntry: false }))) {
    throw new Error('unsupported Git administrative layout')
  }
  if (!lstatSync(join(gitDir, 'config')).isFile() ||
      !lstatSync(join(gitDir, 'HEAD')).isFile()) {
    throw new Error('unsupported Git administrative files')
  }

  // Git refreshes shared-index timestamps on read even when optional locks are disabled.
  if (readdirSync(gitDir).some((name) => /^sharedindex\.[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(name))) {
    throw new Error('split index is unsupported for bounded probes')
  }

  const git = createGitReader(root)
  const keys = nulRecords(git([
    'config', '--local', '--no-includes', '--null', '--name-only', '--list',
  ]).output).map((key) => key.toLowerCase())
  if (keys.some((key) => /^(?:include\.path|includeif\..*\.path|filter\..*\.(?:clean|process)|core\.(?:worktree|attributesfile|excludesfile)|extensions\.worktreeconfig)$/.test(key))) {
    throw new Error('unsupported checkout configuration for bounded probes')
  }
  const actual = git([
    'rev-parse', '--path-format=absolute', '--show-toplevel', '--absolute-git-dir', '--git-common-dir',
  ]).output.trimEnd()
  if (actual !== [root, gitDir, gitDir].join('\n')) {
    throw new Error('Git resolved a different checkout or administrative directory')
  }
  return { git, gitDir }
}

function scanLocks(gitDir: string) {
  const locks: string[] = []
  const operations: string[] = []
  function scan(dir: string, recursive: boolean) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name)
      const name = relative(gitDir, path)
      if (entry.name.endsWith('.lock')) locks.push(name)
      if (dir === gitDir && operationMarkers.has(entry.name)) operations.push(name)
      if (recursive && entry.isDirectory()) scan(path, true)
    }
  }
  scan(gitDir, false)
  for (const name of ['refs', 'worktrees', 'reftable']) {
    const path = join(gitDir, name)
    if (existsSync(path)) scan(path, true)
  }
  return { locks: locks.sort(), operations: operations.sort() }
}

function snapshot(git: GitReader, gitDir: string, baseRef: string) {
  const firstRefs = readRefInventory(git, gitDir)
  const branch = git(['symbolic-ref', '--quiet', 'HEAD'], [0, 1]).output.trim()
  const headTarget = git(['symbolic-ref', '--quiet', '--no-recurse', 'HEAD'], [0, 1]).output.trim()
  const head = git(['rev-parse', '--verify', 'HEAD']).output.trim()
  if (headTarget) {
    const headRef = firstRefs.entries.find(({ name }) => name === headTarget)
    if (!headRef || headRef.chain.at(-1) !== branch || headRef.object !== head || headRef.objectType !== 'commit') {
      throw new Error('HEAD symbolic ref chain is unresolved')
    }
  } else if (branch) {
    throw new Error('HEAD branch resolution is inconsistent')
  }
  const upstream = readUpstream(git, branch)
  const worktrees = git(['worktree', 'list', '--porcelain']).output
  const indexPath = join(gitDir, 'index')
  const indexFile = lstatSync(indexPath)
  if (!indexFile.isFile() || indexFile.size > 64 * 1024 * 1024) {
    throw new Error('unsupported Git index file')
  }
  // Read the index before status so a changed index cannot be mistaken for ambient directory churn.
  const index = createHash('sha256').update(readFileSync(indexPath)).digest('hex')
  const staged = nulRecords(git(['ls-files', '-v', '--stage', '-z']).output)
  if (staged.some((record) => record.slice(2).startsWith('160000 '))) {
    throw new Error('submodule WIP requires separate inspection')
  }
  const unobservedIndexEntries = staged.filter((record) => !record.startsWith('H ')).length
  const wip = nulRecords(git([
    'status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignored=matching',
    '--ignore-submodules=all', '--no-renames',
  ]).output)
  if (createHash('sha256').update(readFileSync(indexPath)).digest('hex') !== index) {
    throw new Error('index changed during the probe')
  }
  const finalRefs = readRefInventory(git, gitDir)
  const finalBranch = git(['symbolic-ref', '--quiet', 'HEAD'], [0, 1]).output.trim()
  const finalHeadTarget = git(['symbolic-ref', '--quiet', '--no-recurse', 'HEAD'], [0, 1]).output.trim()
  const finalHead = git(['rev-parse', '--verify', 'HEAD']).output.trim()
  const finalUpstream = readUpstream(git, finalBranch)
  if (firstRefs.formatted !== finalRefs.formatted ||
      branch !== finalBranch || headTarget !== finalHeadTarget || head !== finalHead ||
      JSON.stringify(upstream) !== JSON.stringify(finalUpstream)) {
    throw new Error('ref inventory changed during the probe')
  }
  const state = {
    baseRef,
    branch,
    headTarget,
    head,
    refs: firstRefs.formatted,
    upstream,
    worktrees,
    index,
    wip,
    unobservedIndexEntries,
    ...scanLocks(gitDir),
  }
  const trackingBase = `refs/remotes/origin/${baseRef.slice('refs/heads/'.length)}`
  const actionRefs = new Set([baseRef, trackingBase, branch, upstream.ref].filter(Boolean))
  const stableState = { ...state, refs: safetyRelevantRefs(firstRefs, actionRefs) }
  return {
    ...state,
    digest: createHash('sha256').update(JSON.stringify(stableState)).digest('hex'),
  }
}

type Snapshot = ReturnType<typeof snapshot>

function checkSnapshot(state: Snapshot, { digest, custody, dispatch }: GateInput) {
  if (custody === 'missing' || custody === 'competing') throw new Error(`custody: ${custody}`)
  if (dispatch !== 'clear') throw new Error(`dispatch: ${dispatch}`)
  if (state.locks.length || state.operations.length) throw new Error('Git lock or operation in progress')
  if (state.digest !== digest) throw new Error('checkout evidence changed')
  if (state.worktrees.split('\n').filter((line) => line.startsWith('worktree ')).length !== 1) {
    throw new Error('expected one worktree')
  }
  if (state.unobservedIndexEntries) throw new Error('index entries prevent complete WIP inspection')
}

function isAncestor(git: GitReader, before: string, after: string) {
  return git(['merge-base', '--is-ancestor', before, after], [0, 1]).status === 0
}

function changedPaths(git: GitReader, before: string, after: string) {
  return nulRecords(git([
    'diff', '--name-only', '-z', '--no-ext-diff', '--no-textconv', '--no-renames',
    '--ignore-submodules=none', '--submodule=short', before, after, '--',
  ]).output)
}

function releaseStep(git: GitReader, state: Snapshot, merge: string, remoteAncestry: boolean, baseRef: string) {
  const trackingBase = `refs/remotes/origin/${baseRef.slice('refs/heads/'.length)}`
  const baseName = baseRef.slice('refs/heads/'.length)
  const upstream = git(['for-each-ref', '--format=%(upstream)', '--', baseRef]).output.trim()
  if (JSON.stringify(configValues(git, `branch.${baseName}.remote`)) !== JSON.stringify(['origin']) ||
      JSON.stringify(configValues(git, `branch.${baseName}.merge`)) !== JSON.stringify([baseRef]) ||
      upstream !== trackingBase) {
    throw new Error('protected base upstream mismatch')
  }
  if (state.branch !== baseRef && !state.branch.startsWith('refs/heads/feature/')) {
    throw new Error('expected protected base or the authorized feature checkout')
  }
  if (state.wip.some((record) => !record.startsWith('?? ') && !record.startsWith('!! '))) {
    throw new Error('tracked or staged WIP blocks checkout release')
  }
  const refs = new Map<string, { object: string; objectType: string; symbolicChain: string | undefined }>()
  for (const line of state.refs.split('\n')) {
    const [name, object, objectType, symbolicChain] = line.split(' ')
    if (!name || !object || !objectType) throw new Error('unsupported ref inventory entry')
    refs.set(name, { object, objectType, symbolicChain })
  }
  const requiredCommit = (name: string) => {
    const ref = refs.get(name)
    if (!ref || !oid.test(ref.object ?? '') || ref.objectType !== 'commit' || ref.symbolicChain) {
      throw new Error('expected a direct commit ref for checkout release')
    }
    return ref.object
  }
  const local = requiredCommit(baseRef)
  const tracking = requiredCommit(trackingBase)
  const active = requiredCommit(state.branch)
  if (active !== state.head) throw new Error('HEAD and branch evidence disagree')

  const targetAvailable = git(['rev-parse', '--verify', '--quiet', `${merge}^{commit}`], [0, 1]).status === 0
  if (targetAvailable) {
    if (!isAncestor(git, local, merge) || !isAncestor(git, tracking, merge)) {
      throw new Error('dev or origin/dev would require a non-fast-forward update')
    }
  } else if (tracking === merge || !remoteAncestry) {
    throw new Error('merge or positive remote ancestry evidence unavailable')
  }

  const ignoreCase = git(['config', '--local', '--type=bool', '--get', 'core.ignorecase'], [0, 1])
  const comparable = (path: string) => {
    const normalized = path.replace(/\/$/, '').normalize('NFC')
    return ignoreCase.output.trim() === 'true' ? normalized.toLowerCase() : normalized
  }
  const preserved = state.wip.map((record) => comparable(record.slice(3)))
  const changes = [
    ...changedPaths(git, state.head, local),
    ...(targetAvailable ? changedPaths(git, local, merge) : []),
  ].map(comparable)
  if (changes.some((path) => preserved.some((wip) =>
    path === wip || path.startsWith(`${wip}/`) || wip.startsWith(`${path}/`)))) {
    throw new Error('planned checkout paths collide with ignored or untracked WIP')
  }

  if (tracking !== merge) return { next: 'FETCH_DEV' }
  if (state.branch !== baseRef) return { next: 'SWITCH_DEV' }
  if (local !== merge) return { next: 'FAST_FORWARD_DEV' }
  return { next: 'NO_OP' }
}

function main(args: string[]) {
  const request = parseArguments(args)
  const { git, gitDir } = checkout()
  const baseRef = process.env.NMPH_BASE_REF
  if (!baseRef || !baseRef.startsWith('refs/heads/')) throw new Error('missing protected base ref')
  git(['check-ref-format', baseRef])
  if (request.verb === 'ancestry') return { ancestor: isAncestor(git, request.before, request.after) }
  if (request.verb === 'changed-paths') return { paths: changedPaths(git, request.before, request.after) }

  const state = snapshot(git, gitDir, baseRef)
  if (request.verb === 'snapshot') return state
  checkSnapshot(state, request)
  if (request.verb === 'check') return { observation: 'STABLE' }
  return releaseStep(git, state, request.merge, request.ancestry === 'remote-verified', baseRef)
}

try {
  process.stdout.write(`${JSON.stringify(main(process.argv.slice(2)))}\n`)
} catch (error) {
  process.stderr.write(`Git probe refused: ${error instanceof Error ? error.message : 'unavailable evidence'}\n`)
  process.exitCode = 1
}
