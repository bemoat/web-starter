import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { classifyPreToolUse } from '../../.agents/skills/git-delivery/scripts/git-command-gate'

function bashEvent(command: string, cwd = '/fixture/checkout') {
  return { hook_event_name: 'PreToolUse', tool_name: 'Bash', cwd, tool_input: { command } }
}

describe('Git command boundary', () => {
  it.each([
    'git status',
    'git --version && git status',
    'git --version > /fixture/output',
    'git --version --help',
    '"/usr/bin/git" -C "/fixture/a folder" status',
    'g\\it status',
    '\'g\'"it" status',
    'GIT_OPTIONAL_LOCKS=0 git status',
    'command -- env -i GIT_OPTIONAL_LOCKS=0 /usr/bin/git status',
    '/usr/bin/sudo -n /usr/bin/git status',
    'git-flow-next feature publish',
    'printf "%s" ready && git status',
    'printf "%s" ready\n/usr/bin/git --version',
    'git>"/fixture/output"',
    'git --version $(printf "%s" ignored)',
  ])('denies recognizable Git in %s', (command) => {
    expect(classifyPreToolUse(bashEvent(command, '/fixture/elsewhere'))).toBe('DENY')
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
    const event = bashEvent('git -C /fixture/checkout status')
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
    expect(classifyPreToolUse(bashEvent(`${command} && git status`))).toBe('DENY')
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

    const denied = invoke(JSON.stringify(bashEvent('/usr/bin/git status')))
    expect(JSON.parse(denied)).toEqual({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: expect.stringMatching(/\S/),
      },
    })
    expect(invoke(JSON.stringify(bashEvent('/usr/bin/git --version')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('git-flow version')))).toBe('')
    expect(invoke(JSON.stringify(bashEvent('printf "%s" harmless')))).toBe('')
    expect(invoke('{"tool_input":')).toBe('')
    expect(invoke(Buffer.from([0xff, 0xfe]))).toBe('')
    expect(
      invoke(JSON.stringify({ ...bashEvent('git status'), extra: 'x'.repeat(64 * 1024) })),
    ).toBe('')
  })
})
