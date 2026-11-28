import { readSync } from 'node:fs'
import { basename } from 'node:path'

type Decision = 'DENY' | 'NOT_DENIED' | 'UNKNOWN'
type Word = { value: string; assignment: boolean }

const maxInputBytes = 64 * 1024
const maxCommandLength = 16 * 1024
const assignment = /^[A-Za-z_][A-Za-z0-9_]*=/
const gitExecutables = new Set(['git', 'git-flow', 'git-flow-next'])
const benignCommands = new Set([':', 'cat', 'echo', 'false', 'ls', 'printf', 'pwd', 'true'])
const systemCommands = new Set([
  '/bin/cat',
  '/bin/echo',
  '/bin/ls',
  '/bin/pwd',
  '/usr/bin/env',
  '/usr/bin/false',
  '/usr/bin/printf',
  '/usr/bin/sudo',
  '/usr/bin/true',
])

const fullOid = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/i
const oidRange = /^(?:[0-9a-f]{40}|[0-9a-f]{64})\.{2,3}(?:[0-9a-f]{40}|[0-9a-f]{64})$/i

function classifyDiff(args: string[]): Decision {
  const operands: string[] = []
  let delimited = false
  let comparison: 'staged' | 'no-index' | undefined
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--') {
      delimited = true
      if (comparison === 'no-index') operands.push(...args.slice(i + 1))
      break
    }
    if (arg === '--cached' || arg === '--staged' || arg === '--no-index') {
      const selected = arg === '--no-index' ? 'no-index' : 'staged'
      if (comparison && comparison !== selected) return 'UNKNOWN'
      comparison = selected
      continue
    }
    if (arg === '-U' || arg === '--unified') continue
    if (['--src-prefix', '--dst-prefix', '--output'].includes(arg)) {
      if (i + 1 >= args.length || args[i + 1] === '--') return 'UNKNOWN'
      i++
      continue
    }
    if (/^(?:--unified=[0-9]+|--(?:src-prefix|dst-prefix)=.*|--output=.+|--color=(?:always|never|auto)|-U[0-9]+)$/.test(arg)) continue
    if (['--stat', '--name-only', '--name-status', '--raw', '--patch', '-p', '--no-ext-diff', '--no-color', '--color', '--full-index', '--no-abbrev', '--binary', '--'].includes(arg)) continue
    if (arg.startsWith('-') && arg !== '-') return 'UNKNOWN'
    operands.push(arg)
  }
  if (comparison === 'no-index') return operands.length === 2 ? 'NOT_DENIED' : 'UNKNOWN'
  if (comparison === 'staged') return operands.length <= 1 ? 'NOT_DENIED' : 'UNKNOWN'
  if (!operands.length) return 'DENY'
  if (delimited) return operands.length <= 2 ? 'NOT_DENIED' : 'UNKNOWN'
  if (operands.length === 1 && (fullOid.test(operands[0]) || oidRange.test(operands[0]) || /^HEAD(?:[~^][0-9]*)*$/.test(operands[0]) || operands[0].startsWith('refs/'))) return 'NOT_DENIED'
  if (operands.length === 2 && operands.every((operand) => fullOid.test(operand))) return 'NOT_DENIED'
  if (operands.every((operand) => (/^(?:\.\.?\/|\/)/.test(operand)) || (operand.includes('.') && !oidRange.test(operand)))) return 'DENY'
  return 'UNKNOWN'
}

function classifyWords(words: Word[]): Decision {
  let index = 0
  while (words[index]?.assignment) index++

  while (index < words.length) {
    const word = words[index++].value
    const executable = basename(word)
    if (gitExecutables.has(executable)) {
      if (executable !== 'git') return 'NOT_DENIED'
      while (index < words.length) {
        const option = words[index].value
        if (['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--config-env'].includes(option)) {
          if (!words[index + 1]) return 'UNKNOWN'
          index += 2
        } else if (
          /^(?:-C|-c).+/.test(option) ||
          /^--(?:git-dir|work-tree|namespace|config-env)=.+/.test(option) ||
          ['--no-optional-locks', '--no-pager', '--paginate', '-P', '-p', '--bare', '--literal-pathspecs', '--glob-pathspecs', '--noglob-pathspecs', '--icase-pathspecs'].includes(option)
        ) {
          index++
        } else if (option.startsWith('-')) {
          return option === '--version' ? 'NOT_DENIED' : 'UNKNOWN'
        } else break
      }
      const subcommand = words[index++]?.value
      if (subcommand === 'status') return 'DENY'
      if (subcommand === 'diff') return classifyDiff(words.slice(index).map((arg) => arg.value))
      return subcommand ? 'NOT_DENIED' : 'UNKNOWN'
    }
    if (word !== executable && !systemCommands.has(word)) return 'UNKNOWN'

    switch (executable) {
      case 'command':
      case 'exec':
        if (words[index]?.value === '--') index++
        break
      case 'env':
        while (['-i', '--ignore-environment'].includes(words[index]?.value)) index++
        if (words[index]?.value === '--') index++
        while (assignment.test(words[index]?.value ?? '')) index++
        break
      case 'sudo':
        while (['-n', '--non-interactive'].includes(words[index]?.value)) index++
        if (words[index]?.value === '--') index++
        break
      default:
        return benignCommands.has(executable) ? 'NOT_DENIED' : 'UNKNOWN'
    }
  }

  return 'UNKNOWN'
}

function classifyCommand(command: string): Decision {
  if (command.length > maxCommandLength || command.includes('\0')) return 'UNKNOWN'

  const versionQuery =
    /^[ \t]*(?:GIT_OPTIONAL_LOCKS=0[ \t]+)?(?:(?:\/[A-Za-z0-9._+-]+)+\/)?(?:git[ \t]+--version|git-flow(?:-next)?[ \t]+version)[ \t]*$/

  if (!/[\r\n]/.test(command) && versionQuery.test(command)) {
    return 'NOT_DENIED'
  }

  const token =
    /([ \t]+)|(&&|\|\||[;|\n])|((?:[A-Za-z0-9_./=:+,@%-]|'[^'\r\n]*'|"[^"\\$\x60\r\n]*"|\\[^\r\n])+)/y
  let words: Word[] = []
  let unknownSegment = false
  let trailingOperator = ''

  while (token.lastIndex < command.length) {
    const match = token.exec(command)
    if (!match) return classifyWords(words) === 'DENY' ? 'DENY' : 'UNKNOWN'
    const [, whitespace, separator, literal] = match
    if (whitespace) continue

    if (literal) {
      const next = command[token.lastIndex]
      if (next && !/[ \t\n;&|<>]/.test(next)) {
        return classifyWords(words) === 'DENY' ? 'DENY' : 'UNKNOWN'
      }
      const value = literal.replace(
        /'([^']*)'|"([^"]*)"|\\(.)/g,
        (_, single, double, escaped) => single ?? double ?? escaped,
      )
      words.push({ value, assignment: assignment.test(literal) })
      trailingOperator = ''
      continue
    }

    if (!words.length && separator === '\n') continue
    const result = classifyWords(words)
    if (result === 'DENY') return result
    unknownSegment ||= result === 'UNKNOWN'
    words = []
    trailingOperator = separator
  }

  if (words.length) {
    const result = classifyWords(words)
    return result === 'DENY' || !unknownSegment ? result : 'UNKNOWN'
  }

  return !unknownSegment && (trailingOperator === '\n' || trailingOperator === ';')
    ? 'NOT_DENIED'
    : 'UNKNOWN'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function classifyPreToolUse(event: unknown): Decision {
  if (!isRecord(event) || event.hook_event_name !== 'PreToolUse' || event.tool_name !== 'Bash') {
    return 'UNKNOWN'
  }

  const input = event.tool_input
  if (!isRecord(input) || typeof input.command !== 'string') return 'UNKNOWN'
  return classifyCommand(input.command)
}

function readEvent(): unknown {
  const bytes = Buffer.alloc(maxInputBytes + 1)
  let size = 0

  try {
    while (size < bytes.length) {
      const count = readSync(0, bytes, size, bytes.length - size, null)
      if (count === 0) {
        const input = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size))
        return JSON.parse(input)
      }
      size += count
    }
  } catch {
    return undefined
  }

  return undefined
}

if (import.meta.main && classifyPreToolUse(readEvent()) === 'DENY') {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: 'Raw Git command blocked by the project hook.',
      },
    }) + '\n',
  )
}
