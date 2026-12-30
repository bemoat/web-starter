import { createHash, randomUUID } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  accessSync, closeSync, constants, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync,
  readdirSync, readFileSync, readlinkSync, readSync,
  realpathSync, renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs'
import { homedir, tmpdir, release, arch, platform } from 'node:os'
import { delimiter, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

const fail = (message) => { throw new Error(message) }
const run = (command, args, options = {}) => execFileSync(command, args, {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options,
}).trim()
const git = (...args) => run('git', args)
const hash = (value) => createHash('sha256').update(value).digest('hex')
const root = () => git('rev-parse', '--show-toplevel')
const gitPath = (name) => resolve(git('rev-parse', '--git-path', name))
const receiptPath = () => gitPath('local-gate/receipt.json')
const head = () => git('rev-parse', '--verify', 'HEAD^{commit}')
const clean = () => {
  if (git('status', '--porcelain=v1', '--untracked-files=all')) fail('Working tree must be clean')
}
const config = (args) => {
  const result = spawnSync('git', ['config', ...args], { encoding: 'utf8' })
  if (result.status === 1) return ''
  if (result.status !== 0) fail('Cannot inspect Git configuration')
  return result.stdout.trim()
}
const remoteUrl = () => {
  const fetch = git('remote', 'get-url', '--all', 'origin')
  const push = git('remote', 'get-url', '--push', '--all', 'origin')
  if (!fetch || fetch.includes('\n') || push !== fetch) fail('Origin must have one matching fetch and push URL')
  if (isAbsolute(fetch) || /^git@[^:]+:[^\s]+$/.test(fetch)) return fetch
  let url
  try { url = new URL(fetch) } catch { fail('Unsupported origin URL') }
  if (!['https:', 'ssh:'].includes(url.protocol) || url.password || url.search || url.hash ||
      (url.username && !(url.protocol === 'ssh:' && url.username === 'git'))) {
    fail('Origin URL must not contain credentials or query parameters')
  }
  return fetch
}
const liveBase = () => {
  remoteUrl()
  const result = git('ls-remote', '--exit-code', '--refs', 'origin', 'refs/heads/dev')
  const match = /^([a-f0-9]{40})\s+refs\/heads\/dev$/.exec(result)
  if (!match) fail('Cannot verify live origin/dev')
  return match[1]
}

const fixedEnv = {
  CI: 'true',
  CLOUDFLARE_ENV: '',
  PAYLOAD_SECRET: 'local-gate-placeholder',
  PAYLOAD_MIGRATE_REMOTE: 'false',
  BEMOAT_TEST_WRANGLER_PERSIST: '.wrangler-test/state/v3',
  NEXT_TELEMETRY_DISABLED: '1',
  WRANGLER_SEND_METRICS: 'false',
  DOTENV_CONFIG_PATH: '/dev/null',
  COREPACK_ENABLE_NETWORK: '0',
}
const basePath = () => {
  const gitExecPath = git('--exec-path')
  return (process.env.PATH || '').split(delimiter)
    .filter((entry) => entry && entry !== gitExecPath && resolve(entry) !== join(root(), 'node_modules/.bin') &&
      !/\/pnpm\/[^/]+\/dist\/node-gyp-bin$/.test(entry))
    .join(delimiter)
}
const isolatedEnv = (directory) => ({
  ...fixedEnv,
  PATH: basePath(),
  HOME: join(directory, 'home'),
  TMPDIR: join(directory, 'tmp'),
  XDG_CONFIG_HOME: join(directory, 'config'),
  XDG_CACHE_HOME: join(directory, 'cache'),
  npm_config_userconfig: '/dev/null',
  npm_config_globalconfig: '/dev/null',
  COREPACK_HOME: process.env.COREPACK_HOME || join(homedir(), '.cache/node/corepack'),
})
const makeDirectories = (directory) => {
  for (const name of ['home', 'tmp', 'config', 'cache']) mkdirSync(join(directory, name))
}
const executable = (name, path) => {
  for (const directory of (path || '').split(delimiter)) {
    if (!directory || !isAbsolute(directory)) continue
    const candidate = join(directory, name)
    try {
      accessSync(candidate, constants.X_OK)
      if (statSync(candidate).isFile()) return realpathSync(candidate)
    } catch {}
  }
  fail(`Cannot locate ${name} on PATH`)
}
const dependencyDigest = (directory) => {
  const digest = createHash('sha256')
  const buffer = Buffer.allocUnsafe(64 * 1024)
  const visit = (path, name) => {
    const stat = lstatSync(path)
    const mode = stat.mode & 0o7777
    if (stat.isSymbolicLink()) {
      const target = readlinkSync(path)
      const location = relative(directory, resolve(dirname(path), target))
      if (isAbsolute(target) || location === '..' || location.startsWith('..' + sep)) {
        fail('Installed dependencies contain an external symlink')
      }
      digest.update(JSON.stringify(['link', name, mode, target]) + '\0')
    } else if (stat.isDirectory()) {
      digest.update(JSON.stringify(['directory', name, mode]) + '\0')
      for (const entry of readdirSync(path).sort()) visit(join(path, entry), name + '/' + entry)
    } else if (stat.isFile()) {
      digest.update(JSON.stringify(['file', name, mode, stat.size]) + '\0')
      const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW)
      let count = 0
      try {
        let bytes
        while ((bytes = readSync(fd, buffer, 0, buffer.length, null)) > 0) {
          digest.update(buffer.subarray(0, bytes))
          count += bytes
        }
      } finally {
        closeSync(fd)
      }
      if (count !== stat.size) fail('Installed dependency changed during verification')
    } else {
      fail('Installed dependencies contain an unsupported file type')
    }
  }
  visit(directory, '')
  return digest.digest('hex')
}
const material = (env) => {
  const dependencies = join(root(), 'node_modules')
  const lock = readFileSync(join(root(), 'pnpm-lock.yaml'))
  const installedLock = readFileSync(join(dependencies, '.pnpm/lock.yaml'))
  if (!lock.equals(installedLock)) fail('Installed lockfile differs from the committed lockfile')
  return {
    environment: fixedEnv,
    node: process.version,
    nodePathDigest: hash(realpathSync(process.execPath)),
    scriptNodePathDigest: hash(executable('node', env.PATH)),
    pathDigest: hash(env.PATH),
    pnpm: run('pnpm', ['--version'], { env }),
    pnpmPathDigest: hash(executable('pnpm', env.PATH)),
    corepackHomeDigest: hash(env.COREPACK_HOME),
    installedModulesDigest: dependencyDigest(realpathSync(dependencies)),
    lockDigest: hash(lock),
    git: git('--version'),
    platform: platform(),
    release: release(),
    arch: arch(),
  }
}
const checks = ['pnpm run check', 'pnpm exec opennextjs-cloudflare build', 'test -s .open-next/worker.js']
const scope = 'lint, typecheck, isolated integration, gate tests, OpenNext Worker build'
const snapshot = (env) => {
  clean()
  const current = head()
  const base = liveBase()
  if (spawnSync('git', ['merge-base', '--is-ancestor', base, current]).status !== 0) {
    fail('Live origin/dev must be present and an ancestor of HEAD; fetch and integrate dev')
  }
  return { head: current, base, originDigest: hash(remoteUrl()), material: material(env), scope, checks }
}
const runCheck = (command, args, options) => {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options })
  if (result.error || result.status !== 0) fail(`${command} check failed`)
}
const runGate = () => {
  const path = receiptPath()
  rmSync(path, { force: true })
  const directory = mkdtempSync(join(tmpdir(), 'starter-gate-'))
  try {
    makeDirectories(directory)
    const env = isolatedEnv(directory)
    const before = snapshot(env)
    const tracked = git('ls-tree', '-r', '--name-only', before.head).split('\n')
    if (tracked.some((name) => /(^|\/)(\.env(?:\.|$)|\.dev\.vars(?:\.|$))/.test(name) && name !== '.env.example')) {
      fail('Protected environment files cannot be included in the gate snapshot')
    }
    const archive = join(directory, 'source.tar')
    const source = join(directory, 'source')
    mkdirSync(source)
    git('archive', '--format=tar', `--output=${archive}`, before.head)
    run('tar', ['-xf', archive, '-C', source])
    const dependencies = realpathSync(join(root(), 'node_modules'))
    const copied = join(source, 'node_modules')
    if (!statSync(dependencies).isDirectory()) fail('Install locked dependencies before running the gate')
    cpSync(dependencies, copied, {
      recursive: true,
      verbatimSymlinks: true,
      mode: constants.COPYFILE_FICLONE,
      filter: (path) => {
        if (lstatSync(path).isSymbolicLink()) {
          const target = readlinkSync(path)
          const location = relative(dependencies, resolve(dirname(path), target))
          if (isAbsolute(target) || location === '..' || location.startsWith('..' + sep)) {
            fail('Installed dependencies contain an external symlink')
          }
        }
        return true
      },
    })
    if (dependencyDigest(copied) !== before.material.installedModulesDigest) {
      fail('Disposable dependencies differ from the verified installation')
    }
    // pnpm generates shell shims containing absolute NODE_PATH entries.
    const bins = join(copied, '.bin')
    if (existsSync(bins)) {
      for (const name of readdirSync(bins)) {
        const path = join(bins, name)
        if (!lstatSync(path).isFile()) continue
        const contents = readFileSync(path)
        if (contents.includes(Buffer.from(dependencies))) {
          writeFileSync(path, contents.toString('utf8').replaceAll(dependencies, copied))
        }
      }
    }
    runCheck('pnpm', ['run', 'check'], { cwd: source, env })
    runCheck('pnpm', ['exec', 'opennextjs-cloudflare', 'build'], { cwd: source, env })
    const worker = join(source, '.open-next/worker.js')
    if (!existsSync(worker) || !lstatSync(worker).isFile() || statSync(worker).size === 0) fail('Worker artifact missing')
    if (JSON.stringify(snapshot(env)) !== JSON.stringify(before)) fail('HEAD, base or material inputs changed during checks')
    const receipt = { version: 1, ...before, completedAt: new Date().toISOString(), result: 'passed' }
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
    const temporary = `${path}.${randomUUID()}`
    writeFileSync(temporary, JSON.stringify(receipt, null, 2) + '\n', { mode: 0o600, flag: 'wx' })
    renameSync(temporary, path)
    console.log('Local gate passed. Worktree receipt written.')
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

const verify = (remote, location, input) => {
  if (remote !== 'origin' || location !== remoteUrl()) fail('Only the configured origin may be pushed')
  const lines = input.trim().split('\n').filter(Boolean)
  if (lines.length !== 1) fail('Exactly one branch update is supported')
  const fields = lines[0].split(/\s+/)
  if (fields.length !== 4) fail('Invalid push update')
  const [localRef, localOid, remoteRef, remoteOid] = fields
  const branch = git('symbolic-ref', '-q', 'HEAD')
  if (!branch.startsWith('refs/heads/feature/') || localRef !== branch || remoteRef !== branch ||
      localOid !== head() || !/^[a-f0-9]{40}$/.test(remoteOid) || /^0+$/.test(localOid)) {
    fail('Push must update the current feature branch at HEAD without deletion')
  }
  if (!/^0+$/.test(remoteOid)) {
    const ancestor = spawnSync('git', ['merge-base', '--is-ancestor', remoteOid, localOid])
    if (ancestor.status !== 0) fail('Non-fast-forward or unknown remote update')
  }
  const path = receiptPath()
  if (!existsSync(path) || !lstatSync(path).isFile()) fail('Missing local gate receipt')
  let receipt
  try { receipt = JSON.parse(readFileSync(path, 'utf8')) } catch { fail('Invalid local gate receipt') }
  const directory = mkdtempSync(join(tmpdir(), 'starter-gate-verify-'))
  try {
    makeDirectories(directory)
    const expected = snapshot(isolatedEnv(directory))
    const { version, completedAt, result, ...recorded } = receipt
    const age = Date.now() - Date.parse(completedAt)
    if (version !== 1 || result !== 'passed' || !Number.isFinite(age) || age < 0 || age > 86400000 ||
        JSON.stringify(recorded) !== JSON.stringify(expected)) {
      fail('Local gate receipt is failed, stale or mismatched; run pnpm check:prepush')
    }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
  console.log('Local gate receipt verified.')
}

const install = () => {
  if (config(['--get', 'core.hooksPath'])) fail('Existing core.hooksPath must be preserved')
  const hook = gitPath('hooks/pre-push')
  const dispatcher = readFileSync(join(root(), '.githooks/pre-push'))
  if (existsSync(hook)) {
    if (!lstatSync(hook).isFile() || !readFileSync(hook).equals(dispatcher)) {
      fail('Existing pre-push hook must be preserved')
    }
    if (!(statSync(hook).mode & 0o111)) fail('Existing dispatcher is not executable')
  } else {
    mkdirSync(dirname(hook), { recursive: true })
    writeFileSync(hook, dispatcher, { flag: 'wx', mode: 0o755 })
  }
  const marker = gitPath('local-gate/enabled')
  mkdirSync(dirname(marker), { recursive: true, mode: 0o700 })
  if (!existsSync(marker)) writeFileSync(marker, 'enabled\n', { flag: 'wx', mode: 0o600 })
  console.log('Local gate hook enabled for this worktree.')
}

try {
  process.chdir(root())
  const [action, ...args] = process.argv.slice(2)
  if (action === 'run') runGate()
  else if (action === 'install') install()
  else if (action === 'verify' && args.length === 2) verify(args[0], args[1], readFileSync(0, 'utf8'))
  else fail('Usage: local-gate.mjs run | install | verify <remote> <location>')
} catch (error) {
  // Git and subprocess errors can contain remote URLs or environment details.
  console.error('Local gate:', error.message?.startsWith('Command failed:') ? 'A required command failed' : error.message)
  process.exitCode = 1
}
