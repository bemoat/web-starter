import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(resolve(path), 'utf8')

const ciWorkflowPath = '.github/workflows/ci.yml'
const packageManifestPath = 'package.json'

function readCiChecks(workflow = read(ciWorkflowPath)) {
  const checkJob = workflow.split(/^ {2}check:\r?$/m)[1]?.split(/^ {2}\S/m)[0]
  if (!checkJob) throw new Error('CI workflow is missing the check job')

  const manifest: unknown = JSON.parse(read(packageManifestPath))
  if (
    !manifest || typeof manifest !== 'object' || !('scripts' in manifest) ||
    !manifest.scripts || typeof manifest.scripts !== 'object'
  ) {
    throw new Error('Project manifest is missing its scripts')
  }
  const scripts = new Map<string, unknown>(Object.entries(manifest.scripts))
  const readScript = (invocation: string) => {
    const name = invocation.match(/^pnpm run ([\w:-]+)$/)?.[1]
    const script = name && scripts.get(name)
    if (typeof script !== 'string' || !script) throw new Error(`Missing script for ${invocation}`)
    return script
  }

  const runSteps = [...checkJob.matchAll(/^ {6}(?: {2}|- )run:[ \t]*([^\r\n]*)(?:\r?\n((?: {10}[^\r\n]*(?:\r?\n|$))+))?/gm)]
    .flatMap(([, value, block]) => {
      const command = value.trim()
      if (command === '|' && block?.trim()) {
        return block.trim().split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
      }
      if (!command || /^[|>]/.test(command) || block) throw new Error('Unsupported CI run step')
      return [command]
    })
  return runSteps
    .filter((invocation) => invocation !== 'pnpm install --frozen-lockfile')
    .flatMap((invocation) => {
      if (invocation !== 'pnpm run check') return [{ invocation, command: invocation }]
      return readScript(invocation).split(/\s+&&\s+/).map((check) => ({
        invocation: check,
        command: readScript(check),
      }))
    })
}

type CiCheck = ReturnType<typeof readCiChecks>[number]
type ReviewedInput = { head: string; materialInputs: string }
type LocalEvidence = ReviewedInput & CiCheck & {
  coverage: 'focused' | 'full'
  effects: 'authorized' | 'unauthorized' | 'unsafe'
  exitStatus: number
  outputsVerified: boolean
}

function classifyLocalEvidence(checks: CiCheck[], reviewed: ReviewedInput, evidence: LocalEvidence[]) {
  const wrongInputs = evidence.some(({ head, materialInputs }) =>
    head !== reviewed.head || materialInputs !== reviewed.materialInputs,
  )
  if (wrongInputs) {
    throw new Error('Evidence does not match the reviewed HEAD and material inputs')
  }
  if (evidence.some(({ effects }) => effects !== 'authorized')) {
    throw new Error('Evidence has unsafe or unauthorized effects')
  }

  const passing = evidence.filter(({ exitStatus, outputsVerified }) => exitStatus === 0 && outputsVerified)
  const hasParity = checks.length > 0 && checks.every(({ invocation, command }) =>
    passing.some((record) => record.coverage === 'full' && record.invocation === invocation && record.command === command),
  )
  return {
    focused: passing.some(({ coverage }) => coverage === 'focused') ? 'FOCUSED_TEST_PASS' : 'NOT_VERIFIED',
    parity: hasParity ? 'LOCAL_CI_PARITY_PASS' : 'LOCAL_CI_PARITY_NOT_VERIFIED',
  }
}

describe('local CI-parity evidence contract', () => {
  const checks = readCiChecks()
  const reviewed = { head: 'fixture-head', materialInputs: 'fixture-tree-workflow-config-toolchain-host' }
  const complete: LocalEvidence[] = checks.map((check) => ({
    ...check,
    ...reviewed,
    coverage: 'full',
    effects: 'authorized',
    exitStatus: 0,
    outputsVerified: true,
  }))
  const focused: LocalEvidence = {
    ...reviewed,
    invocation: 'pnpm run test:int',
    command: 'vitest run tests/int/model-sheet-contract.int.spec.ts --config ./fixture.config.mts',
    coverage: 'focused',
    effects: 'authorized',
    exitStatus: 0,
    outputsVerified: true,
  }

  it('derives required commands from the CI workflow and project scripts', () => {
    expect(checks.map(({ invocation }) => invocation)).toEqual([
      'pnpm run lint',
      'pnpm run typecheck',
      'pnpm run test:int',
      'pnpm run test:gate',
      'pnpm exec opennextjs-cloudflare build',
      'test -s .open-next/worker.js',
    ])
    expect(checks.find(({ invocation }) => invocation === 'pnpm run typecheck')?.command).toContain('tsc --noEmit')
  })

  it('accepts complete, passing and authorized evidence for the reviewed inputs', () => {
    expect(classifyLocalEvidence(checks, reviewed, [...complete, focused])).toEqual({
      focused: 'FOCUSED_TEST_PASS',
      parity: 'LOCAL_CI_PARITY_PASS',
    })
  })

  it('requires evidence for an unnamed run step added to the check job', () => {
    const command = 'test -s .open-next/worker-integrity.json'
    const workflow = read(ciWorkflowPath).replace('    steps:\n', `    steps:\n      - run: ${command}\n`)
    const expanded = readCiChecks(workflow)

    expect(expanded).toEqual([{ invocation: command, command }, ...checks])
    expect(classifyLocalEvidence(expanded, reviewed, complete).parity).toBe('LOCAL_CI_PARITY_NOT_VERIFIED')
  })

  it('keeps parity unverified when the only evidence is a passing focused Vitest run', () => {
    expect(classifyLocalEvidence(checks, reviewed, [focused])).toEqual({
      focused: 'FOCUSED_TEST_PASS',
      parity: 'LOCAL_CI_PARITY_NOT_VERIFIED',
    })
  })

  it.each(checks.map(({ invocation }) => invocation))('requires evidence for %s despite a focused PASS', (missing) => {
    const incomplete = complete.filter(({ invocation }) => invocation !== missing)
    expect(classifyLocalEvidence(checks, reviewed, [...incomplete, focused])).toEqual({
      focused: 'FOCUSED_TEST_PASS',
      parity: 'LOCAL_CI_PARITY_NOT_VERIFIED',
    })
  })

  it.each([
    { invocation: 'pnpm run typecheck', label: 'wrong command', overrides: { command: 'tsc --noEmit --project fixture.json' } },
    { invocation: 'pnpm run lint', label: 'failing exit status', overrides: { exitStatus: 1 } },
    { invocation: 'test -s .open-next/worker.js', label: 'unverified artifact', overrides: { outputsVerified: false } },
  ])('keeps parity unverified for $label', ({ invocation, overrides }) => {
    const incomplete = complete.map((record) => record.invocation === invocation
      ? { ...record, ...overrides }
      : record)
    expect(classifyLocalEvidence(checks, reviewed, incomplete).parity).toBe('LOCAL_CI_PARITY_NOT_VERIFIED')
  })

  it.each([
    { label: 'wrong or stale HEAD', overrides: { head: 'other-head' }, error: /reviewed HEAD/ },
    { label: 'changed configuration or inputs', overrides: { materialInputs: 'other-inputs' }, error: /material inputs/ },
    { label: 'unauthorized effects', overrides: { effects: 'unauthorized' }, error: /unsafe or unauthorized effects/ },
    { label: 'unsafe effects', overrides: { effects: 'unsafe' }, error: /unsafe or unauthorized effects/ },
  ] satisfies { label: string; overrides: Partial<LocalEvidence>; error: RegExp }[])(
    'refuses complete-looking evidence with $label',
    ({ overrides, error }) => {
      expect(() => classifyLocalEvidence(checks, reviewed, [...complete, { ...focused, ...overrides }])).toThrow(error)
    },
  )
})

type MarkdownNode = {
  type: string
  children?: MarkdownNode[]
  identifier?: string
  url?: string
  value?: string
}

async function parseInstructions(source: string): Promise<MarkdownNode> {
  const projectRequire = createRequire(import.meta.url)
  const lexicalRequire = createRequire(projectRequire.resolve('@payloadcms/richtext-lexical'))
  const parserUrl = pathToFileURL(lexicalRequire.resolve('mdast-util-from-markdown')).href
  const { fromMarkdown }: { fromMarkdown: (source: string) => MarkdownNode } =
    await import(/* @vite-ignore */ parserUrl)
  return fromMarkdown(source)
}

function* walkMarkdown(node: MarkdownNode, operativeOnly = false): Generator<MarkdownNode> {
  if (operativeOnly && ['code', 'html', 'blockquote', 'definition'].includes(node.type)) return
  yield node
  for (const child of node.children ?? []) yield* walkMarkdown(child, operativeOnly)
}

function markdownText(node: MarkdownNode): string {
  if (['code', 'html', 'blockquote', 'definition'].includes(node.type)) return ''
  if (node.type === 'text' || node.type === 'inlineCode') return node.value ?? ''
  return (node.children ?? []).map(markdownText).join(node.type === 'paragraph' ? '' : ' ')
}

function standardsLinks(root: MarkdownNode): (string | undefined)[] {
  const definitions = new Map<string, string>()
  for (const node of walkMarkdown(root)) {
    if (node.type === 'definition' && node.identifier && node.url !== undefined && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node.url)
    }
  }
  return [...walkMarkdown(root, true)]
    .filter((node) => node.type === 'link' || node.type === 'linkReference')
    .map((node) => ({
      label: markdownText(node).trim().toLowerCase(),
      url: node.type === 'link' ? node.url : definitions.get(node.identifier ?? ''),
    }))
    .filter(({ label, url }) => label === 'shared development standards' || /\/STANDARDS\.md(?:[?#]|$)/i.test(url ?? ''))
    .map(({ url }) => url)
}

it('links to the approved rolling-main shared standards in repository instructions', async () => {
  const agents = read('AGENTS.md')
  const standards = 'https://github.com/bemoat/agent-harness/blob/main/STANDARDS.md'
  const links = async (source: string) => standardsLinks(await parseInstructions(source))

  expect(await links(agents)).toEqual([standards])
  for (const alternate of [
    standards.replace('/main/', '/dev/'),
    standards.replace('/main/', '/' + 'a'.repeat(40) + '/'),
    standards.replace('bemoat/agent-harness', 'other/agent-harness'),
    standards.replace('agent-harness', 'other-harness'),
  ]) {
    expect(await links(agents.replace(standards, alternate))).not.toEqual([standards])
    expect(await links(agents + '\n[Other policy](' + alternate + ')')).not.toEqual([standards])
  }

  const reference = 'Read the [shared development standards][shared].'
  expect(await links(reference + '\n\n[shared]: ' + standards)).toEqual([standards])
  expect(await links(reference)).toEqual([])
  const example = '[shared development standards](' + standards + ')'
  const tick = String.fromCharCode(96)
  expect(await links('Example: ' + tick + example + tick)).toEqual([])
  expect(await links('<!-- ' + example + ' -->')).toEqual([])
  for (const fence of ['~~~', tick.repeat(3)]) {
    expect(await links([fence + 'md', example, fence].join('\n'))).toEqual([])
  }
})

it('requires task-scoped verification of rolling-main standards', async () => {
  const agents = read('AGENTS.md')
  const requirements = [
    /Founder explicitly approves rolling-main/i,
    /start of each task.*resolve bemoat\/agent-harness main once.*exact commit SHA/i,
    /authorized GitHub access/i,
    /STANDARDS\.md and model-routing\.mjs.*same SHA/i,
    /snapshot resolver contract/i,
    /verify.*provenance.*before executing/i,
    /record the SHA in task or PR evidence/i,
    /reuse that snapshot on reentry/i,
    /if resolution or verification fails, stop affected work/i,
    /never fall back to stale rules or another repository or ref/i,
  ]
  const satisfies = async (source: string) => {
    const text = markdownText(await parseInstructions(source)).replace(/\s+/g, ' ')
    return requirements.every((requirement) => requirement.test(text))
  }
  expect(await satisfies(agents)).toBe(true)
  const start = agents.indexOf('Founder explicitly approves')
  const end = agents.indexOf('Use native PStack', start)
  expect(start).toBeGreaterThanOrEqual(0)
  expect(end).toBeGreaterThan(start)
  const hidden = agents.slice(0, start) + '<!--\n' + agents.slice(start, end) + '\n-->' + agents.slice(end)
  expect(await satisfies(hidden)).toBe(false)
  const fence = String.fromCharCode(96).repeat(3)
  expect(await satisfies([fence, agents, fence].join('\n'))).toBe(false)
})
