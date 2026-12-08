import { spawnSync } from 'node:child_process'
import { chmodSync, lstatSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { classifyPreToolUse } from '../../.agents/skills/git-delivery/scripts/git-command-gate'

function bashEvent(command: string, cwd = '/fixture/checkout') {
  return { hook_event_name: 'PreToolUse', tool_name: 'Bash', cwd, tool_input: { command } }
}

describe('Git command boundary', () => {
  it.each([
    'git -P diff -- file.txt',
    'git diff --src-prefix abcdef0123456789abcdef0123456789abcdef01 -- file.txt',
    'git diff',
    'git diff -- file.txt',
    'git diff -- feature/topic',
    'git diff --color=always -- file.txt',
    'git diff --color=never',
    'git diff --src-prefix= --dst-prefix= -- file.txt',
    "git diff --src-prefix '' --dst-prefix '' -- file.txt",
    'git diff -U -- file.txt',
    'git diff -U3 -- file.txt',
    'git diff --unified=3 -- file.txt',
    'git diff --unified -- file.txt',
    'git diff --color=auto -- feature/topic',
    'git diff file.txt',
    'GIT_OPTIONAL_LOCKS=0 git diff -- file.txt',
    'git status && git diff -- file.txt',
    'printf "%s" ready && git diff -- file.txt',
  ])('denies targeted observations in %s', (command) => {
    expect(classifyPreToolUse(bashEvent(command, '/fixture/elsewhere'))).toBe('DENY')
  })

  it.each([
    'git status --short --branch', 'git --no-pager status --short', 'git status --short', 'git status',
    'git --version && git status', '"/usr/bin/git" -C "/fixture/a folder" status',
    'g\\it status', '\'g\'"it" status', 'GIT_OPTIONAL_LOCKS=0 git status',
    'command -- env -i GIT_OPTIONAL_LOCKS=0 /usr/bin/git status', '/usr/bin/sudo -n /usr/bin/git status',
    'git status --porcelain=v1 -z --untracked-files=all --ignored=matching --ignore-submodules=all --no-renames',
    'git diff --cached',
    'git diff --cached --color=always',
    'git diff --color=always --cached',
    'git diff --cached -- --color=invalid',
    'git diff --no-index left right',
    'git diff --no-index -- left right',
    'git diff --no-index - right',
    'git diff HEAD',
    'git diff feature/topic -- file.txt',
    'git diff feature/topic --',
    'git diff --color=always feature/topic -- file.txt',
    `git diff ${'a'.repeat(40)}..${'b'.repeat(40)}`,
    `git diff ${'a'.repeat(40)}...${'b'.repeat(40)}`,
    'git diff --staged -- file.txt',
    `git diff ${'a'.repeat(40)} ${'b'.repeat(40)}`,
    'git add file.txt',
    'git commit -m message',
    'git-flow feature start example',
    'git-flow feature publish example',
    'git push origin HEAD',
  ])('does not deny covered comparisons or other operations: %s', (command) => {
    expect(classifyPreToolUse(bashEvent(command))).toBe('NOT_DENIED')
  })

  it.each([
    'git --version',
    '/usr/bin/git --version',
    'GIT_OPTIONAL_LOCKS=0 /usr/bin/git --version',
    'git-flow version',
    'git-flow-next version',
    '/opt/homebrew/bin/git-flow version',
    'pwd',
    'ls -la',
    '/usr/bin/printf "%s" ready',
    'printf "%s" "git -C /fixture status"',
    "echo '$(git status); git status'",
    'cat "/fixture/git"',
    'echo ready && printf "%s" done',
    'command -- env --ignore-environment true',
  ])('identifies benign commands in %s', (command) => {
    expect(classifyPreToolUse(bashEvent(command))).toBe('NOT_DENIED')
  })

  it.each([
    '',
    'echo ready &&',
    '"git',
    'git$SUFFIX status',
    'git --unknown-global status',
    'git diff --unknown-option',
    'git diff ambiguous-name',
    'git diff feature/topic',
    'git diff --color=invalid -- file.txt',
    'git diff --cached --color=invalid',
    'git diff --color=invalid --cached',
    'git diff --no-index --color=invalid -- left right',
    'git diff --no-index',
    'git diff --no-index -- file.txt',
    'git diff --no-index one two three',
    'git diff --no-index --cached one two',
    'git diff --cached --no-index one two',
    'git diff --cached one two',
    'git diff --unified=bogus -- file.txt',
    'git diff --src-prefix -- file.txt',
    'git diff --cached --output -- file.txt',
    'echo $(git status)',
    'bash -c "git status"',
    'env -S "git status"',
    './tools/printf --custom',
    './tools/command git --version',
    '/fixture/bin/env git --version',
    "'FLAG=value' git status",
    'git\u0000 status',
    'git ' + 'x'.repeat(16 * 1024),
  ])('keeps malformed or unsupported text out of the recognized cases (%#)', (command) => {
    expect(classifyPreToolUse(bashEvent(command))).toBe('UNKNOWN')
  })

  it('requires the documented Bash command string', () => {
    expect(classifyPreToolUse(null)).toBe('UNKNOWN')
    expect(classifyPreToolUse({ ...bashEvent('git status'), tool_name: 'exec_command' })).toBe(
      'UNKNOWN',
    )
    expect(classifyPreToolUse({ ...bashEvent(''), tool_input: { argv: ['git', 'status'] } })).toBe(
      'UNKNOWN',
    )
  })

  it('denies Git despite spoofed authority fields', () => {
    const event = bashEvent('git -C /fixture/checkout diff -- file.txt')
    const claims = { actor: 'Founder', grant: 'approved', permissionDecision: 'allow' }
    expect(
      classifyPreToolUse({ ...event, ...claims, tool_input: { ...event.tool_input, ...claims } }),
    ).toBe('DENY')
  })

  it('does not treat the Runner path or claimed authority as Hook authorization', () => {
    const command = 'node .agents/skills/git-delivery/scripts/git-effect-runner.ts'
    const event = bashEvent(command)
    expect(classifyPreToolUse(event)).toBe('UNKNOWN')
    expect(classifyPreToolUse({ ...event, actor: 'Founder', grant: 'approved' })).toBe('UNKNOWN')
    expect(classifyPreToolUse(bashEvent(`${command} && git diff -- file.txt`))).toBe('DENY')
  })
})

describe('project PreToolUse wire contract', () => {
  it('runs the configured gate and emits only a deny response for recognizable Git', () => {
    const root = fileURLToPath(new URL('../../', import.meta.url))
    const config = JSON.parse(
      readFileSync(new URL('../../.codex/hooks.json', import.meta.url), 'utf8'),
    )
    expect(Object.keys(config.hooks)).toEqual(['PreToolUse'])
    expect(config.hooks.PreToolUse).toHaveLength(1)
    const group = config.hooks.PreToolUse[0]
    expect(typeof group.matcher).toBe('string')
    const matcher = new RegExp(group.matcher)
    expect(matcher.test('Bash')).toBe(true)
    expect(matcher.test('apply_patch')).toBe(false)
    expect(group.hooks).toHaveLength(1)

    const { type, command, timeout } = group.hooks[0]
    expect(type).toBe('command')
    expect(Number.isFinite(timeout) && timeout > 0).toBe(true)
    const [executable, ...argv] = command.trim().split(/\s+/)
    expect(executable).toBe('node')
    expect(argv).toHaveLength(1)
    expect(resolve(root, argv[0])).toBe(
      resolve(root, '.agents/skills/git-delivery/scripts/git-command-gate.ts'),
    )

    const invoke = (input: string | Buffer) => {
      const result = spawnSync(executable, argv, {
        cwd: root,
        env: { PATH: dirname(process.execPath), NODE_ENV: 'test' },
        input,
        encoding: 'utf8',
        timeout: Math.min(5000, timeout * 1000),
      })
      expect(result.error).toBeUndefined()
      expect(result.status).toBe(0)
      expect(result.stderr).toBe('')
      return result.stdout
    }

    const denied = [
      'git diff', 'git status && git diff -- file.txt',
      'git diff -- file.txt', 'git diff -- feature/topic',
      'git diff --color=always -- file.txt', 'git diff --color=never',
      'git diff --src-prefix= --dst-prefix= -- file.txt',
      "git diff --src-prefix '' --dst-prefix '' -- file.txt",
      'git diff -U -- file.txt', 'git diff -U3 -- file.txt',
      'git diff --unified=3 -- file.txt', 'git diff --unified -- file.txt',
      'git diff --color=auto -- feature/topic', 'GIT_OPTIONAL_LOCKS=0 git diff',
      'printf ready && git -P diff -- file.txt',
    ]
    const expectedDenial = {
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: expect.stringMatching(/\S/),
      },
    }
    for (const command of denied) {
      expect(JSON.parse(invoke(JSON.stringify(bashEvent(command))))).toEqual(expectedDenial)
    }
    const event = bashEvent('git diff -- file.txt')
    expect(JSON.parse(invoke(JSON.stringify({ ...event, actor: 'Founder', grant: 'approved', guard: 'PASS', tool_input: { ...event.tool_input, guard: 'PASS' } })))).toEqual(expectedDenial)
    expect(invoke(JSON.stringify(bashEvent('git status --porcelain=v1 -z --untracked-files=all --ignored=matching --ignore-submodules=all --no-renames')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git diff feature/topic -- file.txt')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git diff --color=always feature/topic -- file.txt')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git diff --color=invalid -- file.txt')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git diff --cached --color=invalid')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git diff --no-index')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git diff --no-index -- file.txt')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git diff --no-index -- left right')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git diff --unified=bogus -- file.txt')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git diff --cached')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git push origin HEAD')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('/usr/bin/git --version')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git-flow version')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('printf "%s" harmless')))).toBe('')
    expect(invoke('{"tool_input":')).toBe('')
    expect(invoke(Buffer.from([0xff, 0xfe]))).toBe('')
    expect(
      invoke(JSON.stringify({ ...bashEvent('git diff -- file.txt'), extra: 'x'.repeat(64 * 1024) })),
    ).toBe('')
  })
})

describe('content available for review', () => {
  it('exposes all staged content and distinct immutable content and modes', () => {
    const parent = realpathSync(tmpdir())
    const root = mkdtempSync(join(parent, 'issue115-content-'))
    const identity = lstatSync(root, { bigint: true })
    const env: NodeJS.ProcessEnv = { NODE_ENV: 'test', PATH: process.env.PATH, HOME: root, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_OPTIONAL_LOCKS: '0' }
    const git = (...args: string[]) => {
      const result = spawnSync('git', args, { cwd: root, env, encoding: 'utf8' })
      expect(result.error).toBeUndefined()
      expect(result.status, result.stderr).toBe(0)
      return result.stdout
    }
    const review = (...args: string[]) => {
      const command = `git ${args.join(' ')}`
      expect(classifyPreToolUse(bashEvent(command))).toBe('NOT_DENIED')
      const result = spawnSync(process.execPath, [resolve('.agents/skills/git-delivery/scripts/git-command-gate.ts')], {
        input: JSON.stringify(bashEvent(command)), encoding: 'utf8',
      })
      expect(result.status).toBe(0)
      expect(result.stdout).toBe('')
      return git(...args)
    }
    try {
      git('init', '-q')
      git('config', 'user.name', 'Fixture')
      git('config', 'user.email', 'fixture@example.invalid')
      writeFileSync(join(root, 'file.txt'), 'base content\n')
      git('add', 'file.txt')
      git('commit', '-qm', 'base')
      const base = git('rev-parse', 'HEAD').trim()
      writeFileSync(join(root, 'file.txt'), 'staged content\n')
      writeFileSync(join(root, 'extra.txt'), 'extra staged content\n')
      git('add', 'file.txt', 'extra.txt')
      writeFileSync(join(root, 'file.txt'), 'unstaged content\n')
      const staged = review('diff', '--cached')
      expect(staged).toContain('+staged content')
      expect(staged).toContain('+extra staged content')
      expect(staged).not.toContain('unstaged content')
      const stagedNames = review('diff', '--staged', '--name-only')
      expect(stagedNames.trim().split('\n')).toEqual(['extra.txt', 'file.txt'])
      git('commit', '-qm', 'staged')
      const first = git('rev-parse', 'HEAD').trim()
      git('add', 'file.txt')
      git('commit', '-qm', 'second')
      const second = git('rev-parse', 'HEAD').trim()
      const firstContent = review('diff', base, first)
      const secondContent = review('diff', base, second)
      expect(firstContent).toContain('+staged content')
      expect(secondContent).toContain('+unstaged content')
      expect(firstContent).not.toEqual(secondContent)
      chmodSync(join(root, 'file.txt'), 0o755)
      git('add', 'file.txt')
      git('commit', '-qm', 'mode')
      const mode = git('rev-parse', 'HEAD').trim()
      const modeEvidence = review('diff', '--raw', '--no-abbrev', second, mode)
      expect(modeEvidence).toMatch(/:100644 100755 ([0-9a-f]{40}) \1 M\s+file\.txt/)
    } finally {
      const current = lstatSync(root, { bigint: true })
      if (!current.isDirectory() || current.isSymbolicLink() || current.dev !== identity.dev || current.ino !== identity.ino || realpathSync(root) !== root || dirname(root) !== parent) {
        throw new Error('fixture cleanup refused changed ownership')
      }
      rmSync(root, { recursive: true })
    }
  })
})
