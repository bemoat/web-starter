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

function classifyWords(words: Word[]): Decision {
  let index = 0
  while (words[index]?.assignment) index++

  while (index < words.length) {
    const word = words[index++].value
    const executable = basename(word)
    if (gitExecutables.has(executable)) return 'DENY'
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
