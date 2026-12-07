import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { describe, expect, it } from 'vitest'

const read = (path: string) => readFileSync(resolve(path), 'utf8')

const parseAgentFrontmatter = (path: string) => {
  const source = read(path)
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)

  if (!match) throw new Error(`${path} is missing YAML frontmatter`)

  const fields: Record<string, string | boolean> = {}

  for (const line of match[1].split(/\r?\n/)) {
    const entry = line.match(/^([a-z][a-z0-9-]*): ([^\r\n]+)$/)

    if (!entry || fields[entry[1]] !== undefined) {
      throw new Error(`${path} has invalid or duplicate frontmatter fields`)
    }

    fields[entry[1]] = entry[2] === 'true' ? true : entry[2] === 'false' ? false : entry[2]
  }

  return { fields, body: source.slice(match[0].length) }
}

const expectedProfiles = {
  Codex: [
    { role: 'controller', model: 'gpt-6-luna', effort: 'xhigh' },
    { role: 'feature, refactoring', model: 'gpt-6-luna', effort: 'high' },
    { role: 'bug-fix', model: 'gpt-6-luna', effort: 'high' },
    { role: 'judgment and prose', model: 'gpt-6.1-sol', effort: 'medium' },
    { role: 'strongest judgment', model: 'gpt-6.1-sol', effort: 'high' },
    { role: 'reviewer', model: 'gpt-6.1-sol', effort: 'medium' },
  ],
  Cursor: [
    { role: 'controller', model: 'composer-2.5', effort: 'session' },
    { role: 'feature, refactoring', model: 'composer-2.5', effort: 'session' },
    { role: 'bug-fix', model: 'composer-2.5', effort: 'session' },
    { role: 'judgment and prose', model: 'gpt-5.6-sol', effort: 'session' },
    { role: 'strongest judgment', model: 'gpt-5.6-sol', effort: 'session' },
    { role: 'reviewer', model: 'gpt-5.6-sol', effort: 'session' },
  ],
} as const

type Host = keyof typeof expectedProfiles

const modelIdPattern = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/
const effortPattern = /^(low|medium|high|xhigh|max|session)$/
const recursiveL2PreloadPattern =
  /\b(?:load|read|preload)\b[^.!?\n]{0,100}\b(?:all|every|each|six)\b[^.!?\n]{0,50}\bL2\b/i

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

const validateProfile = (source: string, host: Host) => {
  const heading = `## ${host} preferences`
  const headings = source.match(new RegExp(`^${heading}$`, 'gm')) ?? []

  if (headings.length !== 1) throw new Error(`${host} profile must appear exactly once`)

  const start = source.indexOf(`${heading}\n`) + heading.length
  const nextHeading = source.indexOf('\n## ', start)
  const section = source.slice(start, nextHeading < 0 ? source.length : nextHeading)
  const hookOffCount = section.match(/`session hook: off`/g)?.length ?? 0

  if (hookOffCount !== 1 || /`session hook:\s*(on|enabled|true)`/.test(section)) {
    throw new Error(`${host} profile must keep its session hook off`)
  }
  if (!section.includes('`default effort: session`')) {
    throw new Error(`${host} profile must define the session effort fallback`)
  }

  const rows = [
    ...section.matchAll(/^\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|/gm),
  ].map(([, role, model, effort]) => ({ role, model, effort }))
  const expected = expectedProfiles[host]

  if (rows.length !== expected.length) throw new Error(`${host} profile must define six role rows`)
  if (new Set(rows.map(({ role }) => role)).size !== expected.length) {
    throw new Error(`${host} profile roles must be unique`)
  }

  for (const { role, model, effort } of rows) {
    if (!modelIdPattern.test(model)) throw new Error(`${host} profile has invalid model syntax`)
    if (!effortPattern.test(effort)) throw new Error(`${host} profile has invalid effort syntax`)
    if (['feature, refactoring', 'bug-fix', 'reviewer'].includes(role) && model === 'auto') {
      throw new Error(`${host} required roles cannot use auto routing`)
    }
  }

  if (JSON.stringify(rows) !== JSON.stringify(expected)) {
    throw new Error(`${host} profile role rows do not match the approved preference contract`)
  }
}

const validateModelSheet = (source: string) => {
  const profiles = source.match(/^## (Codex|Cursor) preferences$/gm) ?? []

  if (profiles.length !== 2) throw new Error('Model sheet must contain exactly two Host profiles')

  validateProfile(source, 'Codex')
  validateProfile(source, 'Cursor')

  const limitsHeading = '## Shared role limits'
  const limitsStart = source.indexOf(`${limitsHeading}\n`)
  const nextHeading = source.indexOf('\n## ', limitsStart + limitsHeading.length)
  const limits =
    limitsStart < 0
      ? ''
      : source.slice(
          limitsStart + limitsHeading.length,
          nextHeading < 0 ? source.length : nextHeading,
        )
  const rows = new Map(
    [
      ...limits.matchAll(
        /^\|\s*(Active Source Writers|Physical checkouts|Default advisory fanout)\s*\|\s*(\d+)\s*\|/gm,
      ),
    ].map(([, name, value]) => [name, Number(value)]),
  )

  if (
    rows.get('Active Source Writers') !== 1 ||
    rows.get('Physical checkouts') !== 1 ||
    rows.get('Default advisory fanout') !== 0
  ) {
    throw new Error('Model sheet must keep one Writer, one checkout, and zero implicit fanout')
  }
  if (!limits.includes('No model row creates an agent or grants implicit fanout')) {
    throw new Error('Model sheet must state that role rows do not launch agents')
  }
  if (!source.includes('`auto` is not deterministic routing')) {
    throw new Error('Model sheet must reject auto as deterministic routing')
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
    const implementation = read('docs/engineering/executor/implementation.md')
    const review = read('docs/engineering/executor/review.md')
    expect(implementation).toContain(`../../../${ciWorkflowPath}`)
    expect(implementation).toContain(`../../../${packageManifestPath}`)
    expect(review).toContain('implementation.md#local-ci-parity-evidence')
    expect(review).toContain('The Independent Reviewer inspects evidence read-only and does not dispatch effectful tests.')
    expect(checks.map(({ invocation }) => invocation)).toEqual([
      'pnpm run guard:cloudflare-env',
      'pnpm run lint',
      'pnpm run typecheck',
      'pnpm run test:int',
      'pnpm exec opennextjs-cloudflare build --env=dev',
      'test -s .open-next/worker.js',
    ])
    expect(checks.find(({ invocation }) => invocation === 'pnpm run typecheck')?.command).toContain('tsc --noEmit')
  })

  it('binds the Writer and Reviewer rules to coverage, identity and authorized effects', () => {
    const implementation = read('docs/engineering/executor/implementation.md')
    const review = read('docs/engineering/executor/review.md')
    expect(implementation).toContain('A focused Vitest pass with missing TypeScript proof leaves `LOCAL_CI_PARITY_NOT_VERIFIED`.')
    expect(implementation).toContain('Bind the inventory and runs to the exact HEAD and reviewed tree or patch fingerprint')
    expect(implementation).toContain('STOP before dispatch on any unsafe or unauthorized effect.')
    expect(review).toContain('Accept `LOCAL_CI_PARITY_PASS` only when every required check has verified passing evidence.')
    expect(review).toContain('Refuse any claim based on stale or wrong HEAD, changed material inputs, or unauthorized or unsafe effects.')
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

describe('project model sheet contract', () => {
  it('keeps portable admission independent while preserving the consumer Architect bootstrap', () => {
    const root = read('AGENTS.md')
    const admission = read('docs/engineering/executor/admission.md')
    const implementation = read('docs/engineering/executor/implementation.md')
    const executorGuide = read('docs/engineering/executor-guide.md')
    const architect = read('docs/mission-control/chatgpt-architect-project-instructions.md')
    const guide = read('docs/mission-control/architect-guide.md')
    const safety = `${resolve('docs/engineering/executor-guide.md')}#shared-safety-kernel`
    const missionControlRoots = [resolve('docs/mission-control'), resolve('prompts/mission-control')]
    const linkTargets = (source: string, directory: string) =>
      [...source.matchAll(/\]\(([^)]+)\)/g)]
        .map(([, target]) => target)
        .filter((target) => target && !/^[a-z][a-z0-9+.-]*:/i.test(target))
        .map((target) => {
          const [file, fragment] = target.split('#')
          return `${resolve(directory, file)}${fragment ? `#${fragment}` : ''}`
        })
    const portableRoutes = (admissionSource: string, implementationSource: string) => {
      const heading = /^ {0,3}#{3}[ \t]+Opening[ \t]+observation[ \t]*#*[ \t]*$/im.exec(admissionSource)
      if (!heading) return false
      const openingTargets = linkTargets(admissionSource.slice(0, heading.index), 'docs/engineering/executor')
      const allTargets = [
        ...linkTargets(admissionSource, 'docs/engineering/executor'),
        ...linkTargets(implementationSource, 'docs/engineering/executor'),
        ...linkTargets(executorGuide, 'docs/engineering'),
      ]
      return openingTargets.filter((target) => target === safety).length === 1 &&
        allTargets.every((target) => missionControlRoots.every((rootPath) =>
          target.split('#')[0] !== rootPath && !target.startsWith(`${rootPath}/`),
        ))
    }
    expect(portableRoutes(admission, implementation)).toBe(true)
    expect(portableRoutes(admission.replace('one verified protected SHA', 'a single verified protected SHA'), implementation)).toBe(true)
    expect(portableRoutes(admission.replace('Shared Safety Kernel', 'Safety rules'), implementation)).toBe(true)
    expect(portableRoutes(admission.replace('### Opening observation', '###  Opening observation'), implementation)).toBe(true)
    expect(portableRoutes(admission.replace('### Opening observation', '###\tOpening observation ###'), implementation)).toBe(true)
    for (const [changedAdmission, changedImplementation] of [
      [admission.replace('../executor-guide.md#shared-safety-kernel', '../missing.md#shared-safety-kernel'), implementation],
      [admission.replace('../executor-guide.md#shared-safety-kernel', '../executor-guide.md#wrong'), implementation],
      [admission.replace('### Opening observation', '[duplicate](../executor-guide.md#shared-safety-kernel)\n\n### Opening observation'), implementation],
      [admission.replace('### Opening observation', '### Other section'), implementation],
      [`${admission}\n[Required instructions](../../../prompts/mission-control/chatgpt-project-loader.md)`, implementation],
      [admission, `${implementation}\n[Required instructions](../../mission-control/architect-guide.md)`],
    ]) expect(portableRoutes(changedAdmission, changedImplementation)).toBe(false)

    const loader = resolve('prompts/mission-control/chatgpt-project-loader.md')
    const rootTargets = linkTargets(root, '.')
    const hasConsumerBootstrap = (source: string) => {
      const items = source.match(/^ {0,3}[-*+][ \t]+[^\n]*(?:\n[ \t]+[^\n]*)*/gm) ?? []
      const route = items.find((item) => /Dispatcher/i.test(item) && /Architect/i.test(item)) ?? ''
      return linkTargets(source, '.').filter((target) => target === loader).length === 1 &&
        linkTargets(route, '.').includes(loader)
    }
    expect(hasConsumerBootstrap(root)).toBe(true)
    expect(hasConsumerBootstrap(root.replace('Dispatcher or Architect', 'Architect or Dispatcher'))).toBe(true)
    expect(hasConsumerBootstrap(root.replace('Dispatcher or Architect role,', 'Dispatcher or\n  Architect role,'))).toBe(true)
    expect(rootTargets).toContain(loader)
    for (const mutant of [
      root.replace('prompts/mission-control/chatgpt-project-loader.md', 'prompts/mission-control/missing.md'),
      root.replace('[protected Loader](prompts/mission-control/chatgpt-project-loader.md)', 'Loader'),
      `${root}\n[duplicate](prompts/mission-control/chatgpt-project-loader.md)`,
    ]) expect(hasConsumerBootstrap(mutant)).toBe(false)
    const mentionsLoader = (source: string) => /\bLoader\b/i.test(source)
    expect(mentionsLoader(architect)).toBe(true)
    expect(mentionsLoader(architect.replace('shared Loader', 'verified Loader'))).toBe(true)
    expect(architect).toContain('`AGENTS.md`')
    expect(architect).toContain('`docs/mission-control/architect-guide.md`')
    expect(guide).toContain('architect-workflows.md')
    expect(existsSync(loader)).toBe(true)
    expect(existsSync(resolve('docs/mission-control/architect-workflows.md'))).toBe(true)
  })

  it('routes admission through bounded L1 and triggered L2 and L3 guidance', () => {
    const agents = read('AGENTS.md')
    const guide = read('docs/engineering/executor-guide.md')
    const l1StartMarker = '<!-- BEGIN:executor-guide:L1 -->'
    const l1EndMarker = '<!-- END:executor-guide:L1 -->'
    const l1Start = guide.indexOf(l1StartMarker)
    const l1End = guide.indexOf(l1EndMarker, l1Start)

    const requiredTargets = [
      'docs/engineering/executor-guide.md#shared-safety-kernel',
      'docs/engineering/executor-guide.md#l1-admission-kernel',
      'docs/engineering/executor/admission.md',
      '.agents/skills/git-delivery/SKILL.md#bounded-local-git-observations',
      'docs/specs/execution-lifecycle.md#authority-and-compatibility-boundary',
      'docs/specs/execution-lifecycle.md#harness-recovery',
      'docs/engineering/executor/checkout-release.md',
      'docs/specs/execution-lifecycle.md#founder-constitutional-governance-amendments',
    ]
    const hasRequiredRoutes = (source: string) => {
      const targets = [...source.matchAll(/\]\(([^)]+)\)/g)].map(([, target]) => target)
      return requiredTargets.every((target) => targets.filter((actual) => actual === target).length === 1)
    }
    expect(hasRequiredRoutes(agents)).toBe(true)
    for (const target of requiredTargets) {
      const [path, anchor] = target.split('#')
      expect(existsSync(resolve(path)), target).toBe(true)
      if (anchor) {
        const headings = [...read(path).matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) =>
          heading.toLowerCase().replace(/[^a-z0-9 -]/g, '').replace(/ +/g, '-'),
        )
        expect(headings, target).toContain(anchor)
      }
    }
    const safetyTarget = requiredTargets[0]
    expect(hasRequiredRoutes(agents.replace(safetyTarget, 'missing.md#shared-safety-kernel'))).toBe(false)
    expect(hasRequiredRoutes(agents.replace(safetyTarget, 'docs/engineering/executor-guide.md#wrong'))).toBe(false)
    expect(hasRequiredRoutes(`${agents}\n[duplicate](${safetyTarget})`)).toBe(false)

    expect(guide.split(l1StartMarker)).toHaveLength(2)
    expect(guide.split(l1EndMarker)).toHaveLength(2)
    expect(l1Start).toBeGreaterThanOrEqual(0)
    expect(l1End).toBeGreaterThan(l1Start)
    const l1 = guide.slice(l1Start, l1End + l1EndMarker.length)
    expect(l1.length).toBeLessThanOrEqual(5_000)
    expect(l1.length).toBeLessThanOrEqual(13_865 * 0.4)

    for (const requirement of [
      'live task Issue and Founder-approved Work Order',
      'Orchestrator is CONTROLLER-ONLY',
      'canonical physical checkout',
      'live protected ref',
      'one exclusive native Implementation Agent',
      'Idle chats, open applications, and read-only agents are not competing mutators',
      'no Git lock',
      'HOST_CAPABILITY',
      'TASK_AUTHORIZED_WRITES',
      '`workspace-write` and `auto_review` do not grant read-only or Full Access',
      'hard model, effort, or budget constraint',
      "repository-local pinned PStack provenance and the Orchestrator's read-only Stage A",
      '[required CI evidence](../specs/execution-lifecycle.md#required-ci-evidence) on the exact immutable PR HEAD',
      'distinct native Independent Reviewer',
      'inspects the full diff without changing Source, tests, generated output, Git, database, data, or PR',
      'Founder alone merges protected branches',
      'Reuse unchanged evidence on reentry only within the same authority',
      'absent/conflicting proof outside an authorized HOLD or WAIT',
      'Before any command, verify its script, configuration, fixture, output paths, and effects against the Work Order',
      'Do not run broad suites by default',
    ]) {
      expect(l1).toContain(requirement)
    }

    for (const detail of [
      '| Command | Effects to account for |',
      'wrangler types',
      'playwright.config.ts',
      '.agents/skills/',
    ]) {
      expect(l1).not.toContain(detail)
    }

    const l2Files = [
      ['admission', 'docs/engineering/executor/admission.md'],
      ['implementation', 'docs/engineering/executor/implementation.md'],
      ['review', 'docs/engineering/executor/review.md'],
      ['delivery', 'docs/engineering/executor/delivery.md'],
      ['checkout-release', 'docs/engineering/executor/checkout-release.md'],
      ['recovery', 'docs/engineering/executor/recovery.md'],
    ] as const
    expect(new Set(l2Files.map(([name]) => name)).size).toBe(6)

    for (const [name, path] of l2Files) {
      const procedure = read(path)
      const startMarker = `<!-- BEGIN:executor-guide:L2:${name} -->`
      const endMarker = `<!-- END:executor-guide:L2:${name} -->`
      const start = procedure.indexOf(startMarker)
      const end = procedure.indexOf(endMarker)
      const markers = [
        ...procedure.matchAll(/<!-- (BEGIN|END):executor-guide:L2:([^ ]+) -->/g),
      ].map(([, edge, activity]) => [edge, activity])

      expect(procedure.split(startMarker), `${name} start marker must be unique`).toHaveLength(2)
      expect(procedure.split(endMarker), `${name} end marker must be unique`).toHaveLength(2)
      expect(markers, `${name} must contain only its own ordered marker pair`).toEqual([
        ['BEGIN', name],
        ['END', name],
      ])
      expect(start, `${name} start marker must exist`).toBeGreaterThanOrEqual(0)
      expect(end, `${name} end marker must follow its start`).toBeGreaterThan(start)
      if (procedure.length > 8_000) {
        const guidance =
          procedure.length > 12_000 ? 'consider trigger-based refactoring' : 'above advisory target'
        console.warn(`[L2 context budget] ${name}: ${procedure.length} characters; ${guidance}`)
      }
      expect(
        recursiveL2PreloadPattern.test(procedure),
        `${name} must not preload all L2 procedures`,
      ).toBe(false)
    }

    for (const marker of [
      'host-model',
      'pstack',
      'git-review',
      'command-effects',
      'platform-triggers',
      'stop-recovery',
    ]) {
      expect(guide).not.toContain(`<!-- BEGIN:executor-guide:L2:${marker} -->`)
      expect(guide).not.toContain(`<!-- END:executor-guide:L2:${marker} -->`)
    }
    expect(guide).not.toContain('executor-guide:L2:')

    const directRoutes = [
      '- Host/model, checkout/WIP, owner, PStack: [Admission](executor/admission.md).',
      '- Implementation Agent, source, commands, platform: [Implementation](executor/implementation.md).',
      '- Pre-PR/final-HEAD Independent Reviewer: [Review](executor/review.md).',
      '- Git Flow, PR/CI, current-base: [Delivery](executor/delivery.md).',
      '- Authorized checkout-only postmerge maintenance: [Checkout release](executor/checkout-release.md).',
      '- STOP, reentry, grants: [Recovery](executor/recovery.md).',
    ] as const
    expect(directRoutes).toHaveLength(6)
    for (const route of directRoutes) expect(l1).toContain(route)
    expect(l1).toContain(
      '- V2 mode/phase: [Spec](../specs/execution-lifecycle.md); design: [ADR](../adr/execution-lifecycle-adr.md).',
    )
    const targets = [...l1.matchAll(/\]\((executor\/[a-z-]+\.md)\)/g)].map(([, target]) => target)
    const expectedTargets = l2Files.map(([, path]) => path.replace('docs/engineering/', ''))
    const hasExactDirectRoutes = (source: string) => {
      const actual = [...source.matchAll(/\]\((executor\/[a-z-]+\.md)\)/g)].map(
        ([, target]) => target,
      )

      return (
        actual.length === 6 &&
        new Set(actual).size === 6 &&
        expectedTargets.every((target) => actual.includes(target))
      )
    }
    expect(targets).toHaveLength(6)
    expect(new Set(targets).size).toBe(6)
    expect(hasExactDirectRoutes(l1)).toBe(true)
    const firstRoute = directRoutes[0]
    const wrongRoute = firstRoute.replace('executor/admission.md', 'executor/unknown.md')
    const invalidRouteFixtures = [
      l1.replace(firstRoute, wrongRoute),
      l1.replace(`${firstRoute}\n`, ''),
      l1.replace(`${firstRoute}\n`, `${firstRoute}\n${firstRoute}\n`),
    ]
    for (const fixture of invalidRouteFixtures) expect(hasExactDirectRoutes(fixture)).toBe(false)
    expect(l1).not.toContain('<!-- BEGIN:executor-guide:L2:')
    expect(recursiveL2PreloadPattern.test(l1)).toBe(false)
    const recursivePreloadFixture = l1.replace(
      '### Read task-triggered guidance only',
      'Before every task, preload all six Executor L2 files.\n\n### Read task-triggered guidance only',
    )
    expect(recursiveL2PreloadPattern.test(recursivePreloadFixture)).toBe(true)
    const l1Lines = l1.split(/\r?\n/).map((line) => line.trim())
    const authorityLine = l1Lines.find((line) => line.includes('live task Issue')) ?? ''
    expect(authorityLine).toMatch(/Founder-approved Work Order/)
    const scopeLine = l1Lines.find((line) => /Before Source\/test\/Git\/database mutation/i.test(line)) ?? ''
    const authorityExpansionClause =
      scopeLine.match(/\b(?:no|never)\b[^.;]*\bexpand(?:s)? authority/i)?.[0] ?? ''
    expect(authorityExpansionClause).toMatch(/parent/i)
    expect(authorityExpansionClause).toMatch(/resource/i)
    expect(authorityExpansionClause).toMatch(/instruction branch/i)

    const scopeDeclaration = (source: string) => {
      const sourceMutationLine =
        source
          .split(/\r?\n/)
          .find((line) => /Before Source\/test\/Git\/database mutation/i.test(line)) ?? ''
      return sourceMutationLine.match(/\bVerify\s+([^;]+);/i)?.[1] ?? ''
    }
    const scopeSegments = (source: string) => {
      const declaration = scopeDeclaration(source)
      return declaration?.split('/').map((segment) => segment.trim()) ?? []
    }
    const expectedScopeSegments = [
      'scope',
      'effects',
      'owner',
      'base',
      'delivery',
      'amendments',
      'supersession',
    ]
    expect(scopeSegments(l1)).toEqual(expectedScopeSegments)
    const declaration = scopeDeclaration(l1)
    const missingScopeSegmentFixture = declaration
      ? l1.replace(declaration, declaration.split('/').slice(0, -1).join('/'))
      : l1
    expect(scopeSegments(missingScopeSegmentFixture)).not.toEqual(expectedScopeSegments)

    const l3RouteLine = l1Lines.find((line) => /L3 Skill or framework guide/i.test(line)) ?? ''
    expect(l3RouteLine).toMatch(/trigger/i)
    expect(l3RouteLine).toMatch(/only when|only on/i)
    expect(l3RouteLine).not.toMatch(/always|before every task|preload/i)
    expect(read('docs/engineering/executor/implementation.md')).toContain(
      'L3 Skills and framework guides load only on a real task trigger',
    )
  })

  it('routes common safety and preserves independent review guidance', () => {
    const guide = read('docs/engineering/executor-guide.md')
    const admission = read('docs/engineering/executor/admission.md')
    const review = read('docs/engineering/executor/review.md')
    expect(guide.indexOf('## Shared Safety Kernel')).toBeLessThan(guide.indexOf('<!-- BEGIN:executor-guide:L1 -->'))
    expect(admission).toContain('../executor-guide.md#shared-safety-kernel')
    expect(review).toContain('../executor-guide.md#shared-safety-kernel')
    expect(review).toContain('HOST_ENFORCEMENT=workspace-write/NOT_ENFORCED')
    expect(review).toContain('An Independent Reviewer is a distinct native Child, never the Implementation Agent.')
    expect(admission).toContain('PSTACK_SOURCE_MODE=FILE_DIRECT_PINNED_LOCAL')
    expect(read('docs/engineering/executor/implementation.md')).toContain(
      'Vitest setup and Playwright may load the exact repository-root `.env`',
    )
    expect(read('.agents/skills/git-delivery/SKILL.md')).toContain('This Git Guard remains metadata-only')
  })

  it('routes routine work to the immutable standards and prospective lifecycle', async () => {
    const agents = read('AGENTS.md')
    const spec = read('docs/specs/execution-lifecycle.md')
    const standards =
      'https://github.com/bemoat/agent-harness/blob/7b8cd86c84127e215a03f9735d21bf8eea78c6bf/STANDARDS.md'
    const lifecycle = 'docs/specs/execution-lifecycle.md#pstack-first-routine-delivery'

    type MarkdownNode = {
      type: string
      children?: MarkdownNode[]
      depth?: number
      value?: string
      identifier?: string
      url?: string
    }

    const projectRequire = createRequire(import.meta.url)
    const lexicalRequire = createRequire(projectRequire.resolve('@payloadcms/richtext-lexical'))
    const parserUrl = pathToFileURL(lexicalRequire.resolve('mdast-util-from-markdown')).href
    const { fromMarkdown }: { fromMarkdown: (source: string) => MarkdownNode } =
      await import(/* @vite-ignore */ parserUrl)

    function* walk(nodes: readonly MarkdownNode[]): Generator<MarkdownNode> {
      for (const node of nodes) {
        yield node
        yield* walk(node.children ?? [])
      }
    }

    const linkTargets = (source: string, heading: string) => {
      const blocks = fromMarkdown(source).children ?? []
      const start = blocks.findIndex((node) => node.type === 'heading' && node.depth === 2 &&
        [...walk(node.children ?? [])].map((child) => child.value ?? '').join('') === heading)
      const targets = new Set<string>()
      if (start < 0) return targets

      const definitions = new Map<string, string>()
      for (const node of walk(blocks)) {
        if (node.type === 'definition' && node.identifier && node.url !== undefined && !definitions.has(node.identifier)) {
          definitions.set(node.identifier, node.url)
        }
      }

      for (const block of blocks.slice(start + 1)) {
        if (block.type === 'heading' && block.depth !== undefined && block.depth <= 2) break
        for (const node of walk([block])) {
          if (node.type === 'link' && node.url) targets.add(node.url)
          if (node.type === 'linkReference' && node.identifier) {
            const target = definitions.get(node.identifier)
            if (target) targets.add(target)
          }
        }
      }
      return targets
    }

    const hasRoutineRoutes = (source: string) => {
      const links = linkTargets(source, 'PStack-first routine work')
      return links.has(standards) && links.has(lifecycle)
    }
    const hasLifecycleRoute = (source: string) => {
      const links = linkTargets(source, 'PStack-first routine delivery')
      return links.has('../engineering/executor-guide.md#shared-safety-kernel') &&
        links.has('#required-ci-evidence')
    }

    expect(hasRoutineRoutes(agents)).toBe(true)
    expect(hasRoutineRoutes(agents.replace('Shared development standards', 'Standards'))).toBe(true)
    expect(hasRoutineRoutes(agents.replace(standards, standards.replace(
      '7b8cd86c84127e215a03f9735d21bf8eea78c6bf', 'main',
    )))).toBe(false)
    expect(hasRoutineRoutes(agents.replace(lifecycle, lifecycle.replace('routine-delivery', 'wrong')))).toBe(false)

    const routeHeading = '## PStack-first routine work'
    expect(hasRoutineRoutes([
      routeHeading,
      '',
      `Read the [standards](${standards}) and [lifecycle](${lifecycle}).`,
    ].join('\n'))).toBe(true)
    const referenceRoutes = [
      routeHeading,
      '',
      '> Read the [standards][shared] and [lifecycle][rules].',
      '',
      '## Related material',
      '',
      `[shared]: ${standards}`,
      `[rules]: ${lifecycle}`,
    ]
    expect(hasRoutineRoutes(referenceRoutes.join('\n'))).toBe(true)
    expect(hasRoutineRoutes(referenceRoutes.slice(0, -1).join('\n'))).toBe(false)

    for (const target of [standards, lifecycle]) {
      const other = target === standards ? lifecycle : standards
      const navigation = [routeHeading, '', `Read the [other route](${other}).`, '']
      const example = `[Example](${target})`
      const inlineCode = 'Example: `' + example + '`'
      expect(hasRoutineRoutes([...navigation, inlineCode].join('\n')), target).toBe(false)
      for (const fence of ['```', '~~~']) {
        const nestedCode = [`> > ${fence}md`, `> > ${example}`, `> > ${fence}`]
        expect(hasRoutineRoutes([...navigation, ...nestedCode].join('\n')), target).toBe(false)
      }
    }

    expect(hasLifecycleRoute(spec)).toBe(true)
    expect(hasLifecycleRoute(spec.replace('### Activation', '### When the route starts'))).toBe(true)
    expect(hasLifecycleRoute(spec.replace('## PStack-first routine delivery', '## Other delivery'))).toBe(false)
    expect(hasLifecycleRoute(spec.replace('](#required-ci-evidence)', '](#other-evidence)'))).toBe(false)
  })

  it('routes Stage B and Guard to protected and legacy NORMAL Source and checkout release to Maintenance', () => {
    const guide = read('docs/engineering/executor-guide.md')
    const agents = read('AGENTS.md')
    const checkoutRelease = read('docs/engineering/executor/checkout-release.md')
    const routesSourceAndMaintenance = (source: string) => {
      const paragraphs = source.split('\n\n')
      const sourceRoute = paragraphs.find((text) => text.startsWith('For NORMAL `SOURCE`'))
      const maintenanceRoute = paragraphs.find((text) => text.startsWith('For checkout-only `NON_SOURCE`'))
      return Boolean(
        sourceRoute?.includes('Complete Implementation Agent Stage B before Source effects') &&
          sourceRoute.includes('Orchestrator verifies Stage B, Guard') &&
          sourceRoute.includes('SOURCE_MUTATION_ALLOWED') &&
          maintenanceRoute?.includes('Checkout release route') &&
          maintenanceRoute.includes('exclusive Maintenance Agent under the unused grant') &&
          maintenanceRoute.includes('apply to Source work') &&
          maintenanceRoute.includes('common safety, exact-merge evidence, and a fresh pre-effect check') &&
          !source.includes('complete Stage B before any mutation'),
      )
    }

    expect(routesSourceAndMaintenance(guide)).toBe(true)
    expect(routesSourceAndMaintenance(guide.replace('For NORMAL `SOURCE`', 'For all tasks'))).toBe(false)
    expect(routesSourceAndMaintenance(guide.replace('apply to Source work', 'apply to every checkout'))).toBe(false)
    expect(agents).toContain('docs/engineering/executor/checkout-release.md')
    expect(checkoutRelease).toContain('Source PStack Stage A/B, the AC ledger, the Git Delivery Guard, and candidate review have no trigger for this operation')
  })

  it('requires a verified env-loader target and permits waiting for replacement evidence', () => {
    const implementation = read('docs/engineering/executor/implementation.md')
    for (const requirement of [
      'every effective input is the canonical repository-root `.env` and is a regular non-symlink file',
      '`DOTENV_CONFIG_PATH` and `dotenv_config_path` arguments',
      '`DOTENV_KEY`, `DOTENV_CONFIG_DOTENV_KEY`, and `dotenv_config_DOTENV_KEY`',
      'Disable Vite env-file loading (`envFile: false`)',
      "The Git Guard's metadata check does not verify a loader's effective input",
      'STOP before loading if the path, file type, or vault mode is unverified',
    ]) {
      expect(implementation).toContain(requirement)
    }

    const guide = read('docs/engineering/executor-guide.md')
    expect(guide).toContain('Reject stale proof')
    expect(guide).toContain(
      'WAIT for pending CI/Independent Reviewer if authority is valid and no dispatch is unresolved',
    )
    expect(guide).toContain(
      'STOP on unsafe/unproven effects or absent/conflicting proof outside an authorized HOLD or WAIT',
    )
  })

  it('routes the canonical Reviewer Acceptance contract only from final-HEAD review', () => {
    const acceptance = read('docs/engineering/reviewer-acceptance.md')
    const review = read('docs/engineering/executor/review.md')
    const legacyTrigger =
      'Load this document only when the L2 Git and review route admits an independent final-head Reviewer for an authorized Source task.'
    const currentTrigger =
      'Load this document only when `docs/engineering/executor/review.md` admits an independent final-head Independent Reviewer for an authorized Source task.'
    const acceptanceLink = '[Independent Reviewer acceptance contract](../reviewer-acceptance.md)'
    const candidateStart = review.indexOf('<!-- review:candidate -->')
    const finalHeadStart = review.indexOf('### Independent immutable final-HEAD route')
    const candidateRoute = review.slice(candidateStart, finalHeadStart)
    const finalHeadRoute = review.slice(finalHeadStart)
    const hasCanonicalFinalHeadRoute = (acceptanceSource: string, reviewSource: string) => {
      const candidate = reviewSource.slice(
        reviewSource.indexOf('<!-- review:candidate -->'),
        reviewSource.indexOf('### Independent immutable final-HEAD route'),
      )
      const final = reviewSource.slice(
        reviewSource.indexOf('### Independent immutable final-HEAD route'),
      )

      return (
        acceptanceSource.split(currentTrigger).length === 2 &&
        !acceptanceSource.includes(legacyTrigger) &&
        !candidate.includes(acceptanceLink) &&
        final.split(acceptanceLink).length === 2 &&
        existsSync(resolve('docs/engineering/executor', '../reviewer-acceptance.md'))
      )
    }

    expect(candidateStart).toBeGreaterThanOrEqual(0)
    expect(finalHeadStart).toBeGreaterThan(candidateStart)
    expect(acceptance.split(currentTrigger)).toHaveLength(2)
    expect(acceptance).not.toContain(legacyTrigger)
    expect(candidateRoute).not.toContain(acceptanceLink)
    expect(finalHeadRoute.split(acceptanceLink)).toHaveLength(2)
    expect(hasCanonicalFinalHeadRoute(acceptance, review)).toBe(true)

    const invalidFixtures = [
      [acceptance.replace(currentTrigger, legacyTrigger), review],
      [acceptance.replace(currentTrigger, ''), review],
      [
        acceptance,
        review.replace(
          acceptanceLink,
          '[Independent Reviewer acceptance contract](../../reviewer-acceptance.md)',
        ),
      ],
      [acceptance, review.replace(acceptanceLink, '')],
      [acceptance, review.replace(acceptanceLink, `${acceptanceLink} ${acceptanceLink}`)],
      [
        acceptance,
        review.replace(
          '<!-- review:candidate -->\n',
          `<!-- review:candidate -->\n${acceptanceLink}\n`,
        ),
      ],
    ] as const
    for (const [acceptanceFixture, reviewFixture] of invalidFixtures) {
      expect(hasCanonicalFinalHeadRoute(acceptanceFixture, reviewFixture)).toBe(false)
    }
  })

  it('limits Host visualization roots to one conditionally accepted session leaf', () => {
    const admission = read('docs/engineering/executor/admission.md')
    const startMarker = '<!-- BEGIN:executor-guide:L2:admission -->'
    const endMarker = '<!-- END:executor-guide:L2:admission -->'
    const start = admission.indexOf(startMarker)
    const end = admission.indexOf(endMarker, start)
    const hostModel = admission.slice(start, end + endMarker.length)

    expect(admission.split(startMarker)).toHaveLength(2)
    expect(admission.split(endMarker)).toHaveLength(2)
    expect(start).toBeGreaterThanOrEqual(0)
    expect(end).toBeGreaterThan(start)

    const absenceClause =
      "If the valid leaf's nested `.git` path is absent, record `ABSENT/NOT_APPLICABLE_REALPATH`; absence alone is not a Host failure"
    const noReadClause = 'Never create or read that optional path'
    const positiveFixture = {
      leaf: '$CODEX_HOME/visualizations/2026/11/02/thread-id',
      ownGit: '$CODEX_HOME/visualizations/2026/11/02/thread-id/.git',
      clauses: [
        'For a Codex-managed auxiliary visualization workspace, classify its write root only when the Host identifies its purpose and effective roots',
        "canonical realpath is a single session-specific `$CODEX_HOME/visualizations/YYYY/MM/DD/<thread-id>` leaf under the user's Home and Codex Home",
        "The Host may list the leaf's own `.git` as an ambient root",
        absenceClause,
        noReadClause,
      ],
    }
    expect(positiveFixture.leaf).toMatch(
      /^\$CODEX_HOME\/visualizations\/\d{4}\/\d{2}\/\d{2}\/[^/]+$/,
    )
    expect(positiveFixture.ownGit).toBe(`${positiveFixture.leaf}/.git`)
    for (const clause of positiveFixture.clauses) expect(hostModel).toContain(clause)

    const absentPathFixture = hostModel.replace(
      absenceClause,
      absenceClause.replace('absent', 'present'),
    )
    expect(absentPathFixture).not.toBe(hostModel)
    expect(absentPathFixture).not.toContain(absenceClause)

    const readPathFixture = hostModel.replace(
      noReadClause,
      noReadClause.replace('Never create or read', 'Create or read'),
    )
    expect(readPathFixture).not.toBe(hostModel)
    expect(readPathFixture).not.toContain(noReadClause)

    const negativeFixtures = [
      {
        name: 'parent directory',
        example: '$CODEX_HOME/visualizations/2026/11/02',
        requiredClause: 'parent,',
        broadenFrom: 'parent,',
        broadenTo: 'ancestor,',
      },
      {
        name: 'sibling repository and its .git',
        example: '$HOME/projects/sibling-repository/.git',
        requiredClause: 'sibling,',
        broadenFrom: 'sibling,',
        broadenTo: 'neighbor,',
      },
      {
        name: 'malformed leaf',
        example: '$CODEX_HOME/visualizations/2026/13/41/thread-id',
        requiredClause:
          'canonical realpath is a single session-specific `$CODEX_HOME/visualizations/YYYY/MM/DD/<thread-id>` leaf',
        broadenFrom: 'YYYY/MM/DD/<thread-id>',
        broadenTo: 'YYYY/MM/DD/<path>',
      },
      {
        name: 'multiple leaves',
        example: '$CODEX_HOME/visualizations/2026/11/02/thread-a and thread-b',
        requiredClause: 'single session-specific',
        broadenFrom: 'single session-specific',
        broadenTo: 'multiple session-specific',
      },
      {
        name: 'unrelated leaf',
        example: '$CODEX_HOME/visualizations/2026/11/02/thread-id/unrelated',
        requiredClause: 'No other `~/.codex` path',
        broadenFrom: 'No other `~/.codex` path',
        broadenTo: 'Some other `~/.codex` path',
      },
      {
        name: 'foreign or unidentified leaf',
        example: '$CODEX_HOME/visualizations/2026/11/02/another-session',
        requiredClause: 'unidentified root is accepted',
        broadenFrom: 'unidentified root is accepted',
        broadenTo: 'unidentified root may be accepted',
      },
      {
        name: 'symlink, alias, traversal, or realpath conflict',
        example: '$CODEX_HOME/visualizations/2026/11/02/thread-id/../other',
        requiredClause: 'Reject symlinks, traversal, or a realpath outside that leaf',
        broadenFrom: 'Reject symlinks, traversal, or a realpath outside that leaf',
        broadenTo: 'Accept symlinks, aliases, traversal, or a realpath outside that leaf',
      },
    ]
    expect(negativeFixtures.map(({ name }) => name)).toEqual([
      'parent directory',
      'sibling repository and its .git',
      'malformed leaf',
      'multiple leaves',
      'unrelated leaf',
      'foreign or unidentified leaf',
      'symlink, alias, traversal, or realpath conflict',
    ])

    const invalidPolicyCases = (source: string) =>
      negativeFixtures
        .filter(({ requiredClause }) => !source.includes(requiredClause))
        .map(({ name }) => name)

    expect(invalidPolicyCases(hostModel)).toEqual([])
    for (const { name, example, broadenFrom, broadenTo } of negativeFixtures) {
      expect(example).toBeTruthy()
      const malformedDocument = hostModel.replace(broadenFrom, broadenTo)
      expect(malformedDocument).not.toBe(hostModel)
      expect(invalidPolicyCases(malformedDocument)).toContain(name)
    }

    expect(hostModel).toContain(
      'Thread-ID binding may be `THREAD_ID_BINDING_NOT_OBSERVABLE` only when the Host category and safe path are supported and no evidence conflicts',
    )
  })

  it('keeps the shared Parent read-only and points to the canonical sheet', () => {
    const agents = read('AGENTS.md')

    expect(agents).toContain('BEGIN:nextjs-agent-rules')
    expect(agents).toContain('END:nextjs-agent-rules')
    expect(read('docs/engineering/executor-guide.md')).toContain('Orchestrator is CONTROLLER-ONLY')
    expect(read('docs/engineering/executor/admission.md')).toContain('one physical checkout')
    expect(read('.agents/pstack-models.md')).toContain('NOT_OBSERVABLE')
  })

  it('documents two preference profiles, provenance, and closed routing fallbacks', () => {
    const sheet = read('.agents/pstack-models.md')

    expect(() => validateModelSheet(sheet)).not.toThrow()
    expect(sheet).toContain('feature, refactoring')
    expect(sheet).toContain('gpt-6-luna')
    expect(sheet).toContain('gpt-6.1-sol')
    expect(sheet).toContain('composer-2.5')
    expect(sheet).toContain('gpt-5.6-sol')
    expect(sheet).toContain('REQUESTED')
    expect(sheet).toContain('HOST_ACCEPTED')
    expect(sheet).toContain('RUNTIME_VERIFIED')
    expect(sheet).toContain('NOT_OBSERVABLE')
    expect(sheet).toContain('REQUIRED_WRITER_MODEL_UNAVAILABLE / STOP')
    expect(sheet).toContain('INDEPENDENT_REVIEW_UNAVAILABLE / STOP')
    expect(sheet).toContain('Active Source Writers | 1')
    expect(sheet).toContain('Physical checkouts | 1')
    expect(sheet).toContain('CURSOR_PENDING')
    expect(sheet).toContain('`CHILD_SPAWN=PASS`')
    expect(sheet).toContain('satisfies operational model-preference admission')
    expect(sheet).toContain('including high-risk work')
    expect(sheet).toContain(
      'unless the active Work Order makes exact model, effort, or budget a hard constraint',
    )
    expect(sheet).toContain('Missing optional telemetry alone does not STOP')
    expect(sheet).toContain('no runnable Child')
    expect(sheet).toContain('exact routing acceptance `PARTIAL`')
    expect(sheet).toContain('HOST_SUBSTITUTION_VIOLATES_WORK_ORDER / STOP')
    expect(sheet).toContain('../plugins/pstack/NOTICE.md#upstream-release')
    expect(sheet).toContain('../docs/engineering/executor/admission.md#normal-source-pstack-and-stage-b')
  })

  it('keeps the selected upstream inventory byte-identical and the package hook-free', () => {
    const notice = read('plugins/pstack/NOTICE.md')
    const sections = notice.split(/^## Upstream release\s*$/m)
    if (sections.length !== 2) throw new Error('Expected one upstream release section')
    const releaseSection = sections[1].split(/^## /m)[0]
    const pins = [...releaseSection.matchAll(/\[michael-denyer\/pstack-claude v(\d+\.\d+\.\d+)\]\(https:\/\/github\.com\/michael-denyer\/pstack-claude\/tree\/([a-f0-9]{40})\)/g)]
    if (pins.length !== 1) throw new Error('Expected one upstream release pin')
    const release = pins[0]
    const parseEntries = (section: string) => [...section.matchAll(/^\s*\|\s*`(plugins\/pstack\/skills\/[^`]+)`\s*\|\s*`([a-f0-9]{40})`\s*\|\s*$/gm)]
      .map(([, path, blob]) => ({ path, blob }))
    const entries = parseEntries(releaseSection)
    expect(parseEntries(releaseSection.replace(/\| `plugins\/pstack\/skills\//g, '|   `plugins/pstack/skills/'))).toEqual(entries)
    const files = (directory: string): string[] => readdirSync(directory, { withFileTypes: true })
      .flatMap((entry) => {
        const path = `${directory}/${entry.name}`
        if (entry.isDirectory()) return files(path)
        if (!entry.isFile()) throw new Error(`Non-regular skill path: ${path}`)
        return [path]
      })
    const validate = (inventory: typeof entries, paths: string[], bytes: (path: string) => Buffer) => {
      if (inventory.length !== 9 || new Set(inventory.map(({ path }) => path)).size !== 9) return false
      if (JSON.stringify(inventory.map(({ path }) => path).sort()) !== JSON.stringify(paths.sort())) return false
      return inventory.every(({ path, blob }) => {
        const content = bytes(path)
        return createHash('sha1').update(`blob ${content.length}\0`).update(content).digest('hex') === blob
      })
    }
    const paths = files('plugins/pstack/skills')
    const bytes = (path: string) => readFileSync(path)
    expect(paths.sort()).toEqual([
      'plugins/pstack/skills/architect/SKILL.md',
      'plugins/pstack/skills/how/SKILL.md',
      'plugins/pstack/skills/poteto-mode/references/codex-tools.md',
      'plugins/pstack/skills/principle-prove-it-works/SKILL.md',
      'plugins/pstack/skills/principle-subtract-before-you-add/SKILL.md',
      'plugins/pstack/skills/principle-test-behavior-not-implementation/SKILL.md',
      'plugins/pstack/skills/reflect/SKILL.md',
      'plugins/pstack/skills/tdd/SKILL.md',
      'plugins/pstack/skills/why/SKILL.md',
    ])
    expect(validate(entries, paths, bytes)).toBe(true)
    expect(validate(entries.slice(1), paths, bytes)).toBe(false)
    expect(validate(entries, [...paths, 'plugins/pstack/skills/extra/SKILL.md'], bytes)).toBe(false)
    expect(validate(entries, paths, (path) => Buffer.concat([bytes(path), Buffer.from('fault')]))).toBe(false)
    const manifest = JSON.parse(read('plugins/pstack/.codex-plugin/plugin.json'))
    expect(manifest.version).toBe(release[1])
    expect(manifest.skills).toBe('./skills/')
    expect(manifest.hooks).toBeUndefined()
    expect(existsSync(resolve('plugins/pstack/hooks'))).toBe(false)
    expect(existsSync(resolve('plugins/pstack/.codex-plugin/hooks.json'))).toBe(false)
    const prompts = resolve('plugins/pstack/.codex-plugin/prompts')
    expect(existsSync(prompts) ? readdirSync(prompts) : []).toEqual([])
  })

  it('resolves project-owned active skill references within the selected inventory', () => {
    const paths = [
      '.agents/pstack-models.md',
      'docs/engineering/executor/admission.md',
      'plugins/pstack/NOTICE.md',
      'plugins/pstack/NOTICE-skills.md',
      'plugins/pstack/.codex-plugin/plugin.json',
    ]
    const notice = read('plugins/pstack/NOTICE.md')
    const section = notice.split(/^## Upstream release\s*$/m)[1]?.split(/^## /m)[0]
    if (!section) throw new Error('Missing upstream release section')
    const selected = new Set([...section.matchAll(/`(plugins\/pstack\/skills\/[^`]+)`/g)].map(([, path]) => path))
    const activeReferencesResolve = (sources: string[]) => sources.every((source) =>
      [...source.matchAll(/plugins\/pstack\/skills\/[A-Za-z0-9_./-]+/g)].every((match) => selected.has(match[0])),
    )
    const sources = paths.map(read)
    expect(selected.size).toBe(9)
    expect(activeReferencesResolve(sources)).toBe(true)
    expect(activeReferencesResolve([...sources, 'Read `plugins/pstack/skills/poteto-mode/SKILL.md`.'])).toBe(false)
    expect(activeReferencesResolve([...sources, 'Read `plugins/pstack/skills/arena/SKILL.md`.'])).toBe(false)
  })

  it('rejects malformed Host profiles before they can guide a dispatch', () => {
    const sheet = read('.agents/pstack-models.md')
    const codexWriter = '| `feature, refactoring` | `gpt-6-luna` | `high` |'
    const cursorWriter = '| `feature, refactoring` | `composer-2.5` | `session` |'
    const malformed = [
      sheet.replace('## Codex preferences', '## Codex preferences\n\n## Codex preferences'),
      sheet.replace(cursorWriter, ''),
      sheet.replace(codexWriter, '| `feature, refactoring` | `gpt-6-luna` | `impossible` |'),
      sheet.replace('`session hook: off`', '`session hook: on`'),
      sheet.replace(codexWriter, '| `feature, refactoring` | `auto` | `medium` |'),
    ]

    expect(malformed).toHaveLength(5)
    for (const fixture of malformed) expect(() => validateModelSheet(fixture)).toThrow()
  })

  it('declares exactly one writable Cursor role and two read-only roles', () => {
    const roles = [
      ['.cursor/agents/bemoat-writer.md', 'bemoat-writer', false],
      ['.cursor/agents/bemoat-reviewer.md', 'bemoat-reviewer', true],
      ['.cursor/agents/bemoat-solver.md', 'bemoat-solver', true],
    ] as const

    for (const [path, name, readonly] of roles) {
      expect(existsSync(resolve(path))).toBe(true)
      const { fields, body } = parseAgentFrontmatter(path)

      expect(Object.keys(fields).sort()).toEqual(['description', 'model', 'name', 'readonly'])
      expect(fields).toMatchObject({ name, model: 'inherit', readonly })
      expect(body).toContain('AGENTS.md')
      expect(body).toContain('.agents/pstack-models.md')
    }

    const writer = read('.cursor/agents/bemoat-writer.md')
    const reviewer = read('.cursor/agents/bemoat-reviewer.md')
    const solver = read('.cursor/agents/bemoat-solver.md')

    expect(writer).toContain('Do not create a nested Implementation Agent')
    expect(writer).toContain('existing checkout')
    expect(reviewer).toContain('exact final PR HEAD')
    expect(reviewer).toContain('NOT_VERIFIABLE')
    expect(solver).toContain('bounded read-only analysis')
    expect(solver).toContain('Do not edit files')
  })

  it('states that static contracts do not attest live Host routing', () => {
    const sheet = read('.agents/pstack-models.md')

    expect(sheet).toContain('not a router')
    expect(sheet).toContain('does not prove')
    expect(sheet).toContain('Never infer accepted routing or a runtime model')
    expect(sheet).toContain(
      'successful spawn or task-card label does not prove model acceptance or runtime identity',
    )
  })

})
