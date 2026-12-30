import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { test } from 'node:test'

test('the opt-in hook accepts only a current successful gate for the pushed feature head', () => {
  const directory = mkdtempSync(join(tmpdir(), 'starter-gate-test-'))
  const repo = join(directory, 'repo')
  const remote = join(directory, 'remote.git')
  const bin = join(directory, 'bin')
  const env = {
    PATH: bin + delimiter + process.env.PATH,
    HOME: directory,
    TMPDIR: directory,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_AUTHOR_NAME: 'Gate test',
    GIT_AUTHOR_EMAIL: 'gate@example.invalid',
    GIT_COMMITTER_NAME: 'Gate test',
    GIT_COMMITTER_EMAIL: 'gate@example.invalid',
  }
  const command = (program, args, cwd = repo) => spawnSync(program, args, { cwd, env, encoding: 'utf8' })
  const ok = (program, args, cwd) => {
    const result = command(program, args, cwd)
    assert.equal(result.status, 0, result.stderr + result.stdout)
    return result.stdout.trim()
  }
  const rejected = (program, args, cwd) => {
    const result = command(program, args, cwd)
    assert.notEqual(result.status, 0, result.stdout)
  }
  const git = (...args) => ok('git', args)
  const gate = (action) => ok(process.execPath, ['scripts/local-gate.mjs', action])
  const push = ['push', 'origin', 'feature/test']
  try {
    for (const name of [repo, bin, join(repo, 'scripts'), join(repo, '.githooks'), join(repo, 'node_modules'), join(repo, 'node_modules/.pnpm')]) {
      mkdirSync(name)
    }
    copyFileSync(new URL('./local-gate.mjs', import.meta.url), join(repo, 'scripts/local-gate.mjs'))
    copyFileSync(new URL('../.githooks/pre-push', import.meta.url), join(repo, '.githooks/pre-push'))
    chmodSync(join(repo, '.githooks/pre-push'), 0o755)
    writeFileSync(join(repo, '.gitignore'), 'node_modules\n')
    writeFileSync(join(repo, 'pnpm-lock.yaml'), 'fixture lock\n')
    writeFileSync(join(repo, 'node_modules/.pnpm/lock.yaml'), 'fixture lock\n')
    writeFileSync(join(repo, 'node_modules/.modules.yaml'), 'fixture modules\n')
    writeFileSync(join(repo, 'node_modules/dependency.js'), 'original dependency\n')
    writeFileSync(join(bin, 'pnpm'), `#!/bin/sh
case "$1" in
  --version) echo 10.34.5 ;;
  run) [ ! -e "$(dirname "$0")/fail" ] ;;
  exec) mkdir -p .open-next; echo worker > .open-next/worker.js ;;
  *) exit 1 ;;
esac
`)
    chmodSync(join(bin, 'pnpm'), 0o755)
    ok('git', ['init', '--bare', remote], directory)
    git('init', '-b', 'dev')
    git('add', '.')
    git('commit', '-m', 'base')
    git('remote', 'add', 'origin', remote)
    git('push', 'origin', 'dev')
    git('switch', '-c', 'feature/test')
    writeFileSync(join(repo, 'feature.txt'), 'change')
    git('add', 'feature.txt')
    git('commit', '-m', 'feature')
    gate('install')
    rejected('git', push)
    gate('run')
    const originalPath = env.PATH
    env.PATH = directory + delimiter + originalPath
    rejected('git', push)
    env.PATH = originalPath
    const dependency = join(repo, 'node_modules/dependency.js')
    writeFileSync(dependency, 'changed dependency\n')
    rejected('git', push)
    writeFileSync(dependency, 'original dependency\n')
    chmodSync(dependency, 0o755)
    rejected('git', push)
    chmodSync(dependency, 0o644)
    const modules = join(repo, 'node_modules/.modules.yaml')
    writeFileSync(modules, 'changed modules\n')
    rejected('git', push)
    writeFileSync(modules, 'fixture modules\n')
    ok('git', push)
    ok('git', ['--git-dir', remote, 'update-ref', 'refs/heads/feature/test', git('rev-parse', 'dev')])
    rejected('git', ['push', 'origin', 'HEAD~1:refs/heads/feature/test'])
    git('branch', 'feature/other')
    rejected('git', ['push', 'origin', 'feature/test', 'feature/other'])
    rejected('git', ['push', 'origin', ':refs/heads/feature/test'])
    writeFileSync(join(repo, 'untracked'), 'dirty')
    rejected('git', push)
    rmSync(join(repo, 'untracked'))
    const receipt = join(repo, '.git/local-gate/receipt.json')
    const saved = readFileSync(receipt, 'utf8')
    const stale = JSON.parse(saved)
    stale.completedAt = '2000-01-01T00:00:00.000Z'
    writeFileSync(receipt, JSON.stringify(stale))
    rejected('git', push)
    const failed = JSON.parse(saved)
    failed.result = 'failed'
    writeFileSync(receipt, JSON.stringify(failed))
    rejected('git', push)
    writeFileSync(receipt, saved)
    writeFileSync(join(bin, 'fail'), '')
    rejected(process.execPath, ['scripts/local-gate.mjs', 'run'])
    rejected('git', push)
    rmSync(join(bin, 'fail'))
    gate('run')
    ok('git', ['--git-dir', remote, 'update-ref', 'refs/heads/dev', git('rev-parse', 'HEAD')])
    rejected('git', push)
    gate('run')
    ok('git', push)

    const sibling = ok('git', ['--git-dir', remote, 'commit-tree', 'refs/heads/dev^{tree}', '-p', 'refs/heads/dev~1', '-m', 'sibling'])
    ok('git', ['--git-dir', remote, 'update-ref', 'refs/heads/dev', sibling])
    git('fetch', 'origin', 'dev')
    ok('git', ['--git-dir', remote, 'update-ref', 'refs/heads/feature/test', git('rev-parse', 'dev')])
    rejected('git', push)
    rejected(process.execPath, ['scripts/local-gate.mjs', 'run'])
    ok('git', ['--git-dir', remote, 'update-ref', 'refs/heads/dev', git('rev-parse', 'dev')])

    const linked = join(directory, 'linked')
    git('worktree', 'add', '-b', 'feature/linked', linked)
    ok('git', ['push', 'origin', 'feature/linked'], linked)
    ok(process.execPath, ['scripts/local-gate.mjs', 'install'], linked)
    rejected('git', ['push', 'origin', 'feature/linked'], linked)
    symlinkSync(join(repo, 'node_modules'), join(linked, 'node_modules'), 'dir')
    writeFileSync(join(linked, 'linked.txt'), 'linked change')
    ok('git', ['add', 'linked.txt'], linked)
    ok('git', ['commit', '-m', 'linked change'], linked)
    ok(process.execPath, ['scripts/local-gate.mjs', 'run'], linked)
    ok('git', ['push', 'origin', 'feature/linked'], linked)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})
