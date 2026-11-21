import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const oid = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/
const digestPattern = /^[a-f0-9]{64}$/
const dev = 'refs/heads/dev'
const trackingDev = 'refs/remotes/origin/dev'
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
    if (result.stdout.includes('\ufffd')) throw new Error('unsupported Git output encoding')
    return { status: result.status, output: result.stdout }
  }
}

type GitReader = ReturnType<typeof createGitReader>

const nulRecords = (value: string) => value.split('\0').filter(Boolean)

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

function snapshot(git: GitReader, gitDir: string) {
  const branch = git(['symbolic-ref', '--quiet', 'HEAD'], [0, 1]).output.trim()
  const headTarget = git(['symbolic-ref', '--quiet', '--no-recurse', 'HEAD'], [0, 1]).output.trim()
  const head = git(['rev-parse', '--verify', 'HEAD']).output.trim()
  const refs = git(['for-each-ref', '--format=%(refname) %(objectname) %(symref)'])
    .output.trimEnd().split('\n').map((line) => {
      const [name, object, symbolic] = line.split(' ')
      if (!symbolic) return line.trimEnd()
      // A resolved target alone can hide retargeting within a symbolic-ref chain.
      const target = git(['symbolic-ref', '--quiet', '--no-recurse', '--', name]).output.trim()
      return `${name} ${object} ${target}`
    }).join('\n')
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
  const state = {
    branch, headTarget, head, refs, worktrees, index, wip, unobservedIndexEntries, ...scanLocks(gitDir),
  }
  return {
    ...state,
    digest: createHash('sha256').update(JSON.stringify(state)).digest('hex'),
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

function releaseStep(git: GitReader, state: Snapshot, merge: string, remoteAncestry: boolean) {
  if (state.branch !== dev && !state.branch.startsWith('refs/heads/feature/')) {
    throw new Error('expected dev or the authorized feature checkout')
  }
  if (state.wip.some((record) => !record.startsWith('?? ') && !record.startsWith('!! '))) {
    throw new Error('tracked or staged WIP blocks checkout release')
  }
  const refs = new Map(state.refs.split('\n').map((line): [string, string] => {
    const [name, object] = line.split(' ')
    return [name, object]
  }))
  const local = refs.get(dev)
  const tracking = refs.get(trackingDev)
  if (!local || !tracking || !oid.test(local) || !oid.test(tracking)) {
    throw new Error('expected local and tracking dev tips')
  }
  if (refs.get(state.branch) !== state.head) throw new Error('HEAD and branch evidence disagree')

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
  if (state.branch !== dev) return { next: 'SWITCH_DEV' }
  if (local !== merge) return { next: 'FAST_FORWARD_DEV' }
  return { next: 'NO_OP' }
}

function main(args: string[]) {
  const request = parseArguments(args)
  const { git, gitDir } = checkout()
  if (request.verb === 'ancestry') return { ancestor: isAncestor(git, request.before, request.after) }
  if (request.verb === 'changed-paths') return { paths: changedPaths(git, request.before, request.after) }

  const state = snapshot(git, gitDir)
  if (request.verb === 'snapshot') return state
  checkSnapshot(state, request)
  if (request.verb === 'check') return { observation: 'STABLE' }
  return releaseStep(git, state, request.merge, request.ancestry === 'remote-verified')
}

try {
  process.stdout.write(`${JSON.stringify(main(process.argv.slice(2)))}\n`)
} catch (error) {
  process.stderr.write(`Git probe refused: ${error instanceof Error ? error.message : 'unavailable evidence'}\n`)
  process.exitCode = 1
}
