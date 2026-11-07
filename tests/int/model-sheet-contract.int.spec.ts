import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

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

  const rows = [...section.matchAll(/^\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|/gm)].map(
    ([, role, model, effort]) => ({ role, model, effort }),
  )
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
  const limits = limitsStart < 0 ? '' : source.slice(
    limitsStart + limitsHeading.length,
    nextHeading < 0 ? source.length : nextHeading,
  )
  const rows = new Map(
    [...limits.matchAll(/^\|\s*(Active Source Writers|Physical checkouts|Default advisory fanout)\s*\|\s*(\d+)\s*\|/gm)].map(
      ([, name, value]) => [name, Number(value)],
    ),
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

describe('project model sheet contract', () => {
  it('routes admission through bounded L1 and triggered L2 and L3 guidance', () => {
    const agents = read('AGENTS.md')
    const guide = read('docs/engineering/executor-guide.md')
    const l1StartMarker = '<!-- BEGIN:executor-guide:L1 -->'
    const l1EndMarker = '<!-- END:executor-guide:L1 -->'
    const l1Start = guide.indexOf(l1StartMarker)
    const l1End = guide.indexOf(l1EndMarker, l1Start)

    expect(agents).toContain(
      'Read the bounded [L1 Admission Kernel](docs/engineering/executor-guide.md#l1-admission-kernel) before Child admission or any Source, test, Git, or database mutation. Read only task-triggered L2 sections before their effects.',
    )
    expect(agents).not.toContain(
      'Read the [executor guide](docs/engineering/executor-guide.md) before Child admission or any Source, test, Git, or database mutation.',
    )
    const admissionRow = agents
      .split('\n')
      .find((line) => line.startsWith('| Task admission, Host, WIP, PStack, command effects |'))
    expect(admissionRow).toContain(
      '[bounded L1 Admission Kernel](docs/engineering/executor-guide.md#l1-admission-kernel) first',
    )
    expect(admissionRow).toContain('task-triggered L2 sections before their effects')

    expect(guide.startsWith(`# Executor guide\n\n${l1StartMarker}`)).toBe(true)
    expect(guide.split(l1StartMarker)).toHaveLength(2)
    expect(guide.split(l1EndMarker)).toHaveLength(2)
    expect(l1Start).toBeGreaterThanOrEqual(0)
    expect(l1End).toBeGreaterThan(l1Start)
    const l1 = guide.slice(l1Start, l1End + l1EndMarker.length)
    expect(l1.length).toBeLessThanOrEqual(5_000)
    expect(l1.length).toBeLessThanOrEqual(13_865 * 0.4)

    for (const requirement of [
      'live task Issue and Founder-approved Work Order',
      'exact write scope',
      'Root Chat is CONTROLLER-ONLY',
      'canonical physical checkout',
      'live protected ref',
      'one exclusive native Child Writer',
      'Idle chats, open applications, and read-only agents are not competing Writers',
      'no Git lock',
      'tracked, untracked, ignored, generated, and editor-visible WIP',
      'Never open, read, log, hash, copy, move, or change `.env`',
      'original D1 database and its WAL and SHM files closed and unchanged',
      'Never read credentials',
      'Do not access remote Cloudflare resources, migrations, deployments, production, or settings without separate bounded authority',
      'HOST_CAPABILITY',
      'TASK_AUTHORIZED_WRITES',
      '`workspace-write` and `auto_review` do not grant read-only or Full Access',
      'hard model, effort, or budget constraint',
      "repository-local pinned PStack provenance and the Parent's read-only Stage A",
      'The admitted Child must complete Stage B before any mutation',
      '`App15368` `check=PASS` on the exact immutable PR HEAD',
      'distinct native Reviewer Child',
      'inspects the full diff without changing Source, tests, generated output, Git, database, data, or PR',
      'Founder alone merges protected branches',
      'On same-task reentry, reuse valid evidence',
      'evidence is missing, stale, or conflicting',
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

    const l2Sections = [
      ['host-model', '<!-- BEGIN:executor-guide:L2:host-model -->', '<!-- END:executor-guide:L2:host-model -->'],
      ['pstack', '<!-- BEGIN:executor-guide:L2:pstack -->', '<!-- END:executor-guide:L2:pstack -->'],
      ['git-review', '<!-- BEGIN:executor-guide:L2:git-review -->', '<!-- END:executor-guide:L2:git-review -->'],
      ['command-effects', '<!-- BEGIN:executor-guide:L2:command-effects -->', '<!-- END:executor-guide:L2:command-effects -->'],
      ['platform-triggers', '<!-- BEGIN:executor-guide:L2:platform-triggers -->', '<!-- END:executor-guide:L2:platform-triggers -->'],
      ['stop-recovery', '<!-- BEGIN:executor-guide:L2:stop-recovery -->', '<!-- END:executor-guide:L2:stop-recovery -->'],
    ]
    expect(new Set(l2Sections.map(([name]) => name)).size).toBe(l2Sections.length)

    let previousSectionEnd = l1End + l1EndMarker.length
    for (const [name, startMarker, endMarker] of l2Sections) {
      expect(guide.split(startMarker), `${name} start marker must be unique`).toHaveLength(2)
      expect(guide.split(endMarker), `${name} end marker must be unique`).toHaveLength(2)
      const start = guide.indexOf(startMarker)
      const end = guide.indexOf(endMarker)
      expect(start, `${name} must follow the previous section`).toBeGreaterThan(previousSectionEnd)
      expect(end, `${name} end must follow its start`).toBeGreaterThan(start)
      expect(end - start + endMarker.length, `${name} must remain bounded`).toBeLessThanOrEqual(7_000)
      previousSectionEnd = end + endMarker.length
    }

    for (const [trigger, target] of [
      ['Host or model diagnostics', '[L2 Host and model](#l2-host-and-model)'],
      ['PStack admission', '[L2 PStack](#l2-pstack)'],
      ['Git delivery or final-head review', '[L2 Git and review](#l2-git-and-review)'],
      ['A local command, test, build, or Typegen operation', '[L2 Command effects](#l2-command-effects)'],
      [
        'Cloudflare, D1, R2, Payload, Wrangler, Next.js, or production work',
        '[L2 Platform triggers](#l2-platform-triggers)',
      ],
      ['A STOP or recovery decision', '[L2 Stop and recovery](#l2-stop-and-recovery)'],
    ]) {
      expect(l1).toContain(trigger)
      expect(l1).toContain(target)
    }
    expect(l1).toContain('Load an existing L3 Skill or framework guide only when the task reaches its trigger')
    expect(guide).toContain('L3 Skills and framework guides load only on a real task trigger')
  })

  it('keeps Root safety, role routing, pinned PStack, and Reviewer invariants', () => {
    const agents = read('AGENTS.md')
    const guide = read('docs/engineering/executor-guide.md')
    const sheet = read('.agents/pstack-models.md')

    expect(agents).toContain('## Root Chat is CONTROLLER-ONLY')
    expect(agents).toContain('## Safety kernel')
    expect(agents).toContain('## Delivery')
    expect(agents).toContain('The Founder alone merges protected branches.')
    expect(agents).toContain(
      'An Independent Reviewer is a native Child Reviewer instance distinct from the Writer Child.',
    )
    expect(agents).toContain('Never read, hash, log, move, or modify `.env`.')
    expect(agents).toContain('D1 database and its WAL and SHM files closed and unchanged')
    expect(sheet).toContain('356c6e0f978df729eb16f227d795f34d221c5aad')
    expect(guide).toContain('PSTACK_SOURCE_MODE=FILE_DIRECT_PINNED_LOCAL')
    expect(guide).toContain('HOST_ENFORCEMENT=workspace-write/NOT_ENFORCED')
    expect(guide).toContain('distinct native Reviewer Child')
  })

  it('limits Host visualization roots to one conditionally accepted session leaf', () => {
    const guide = read('docs/engineering/executor-guide.md')
    const startMarker = '<!-- BEGIN:executor-guide:L2:host-model -->'
    const endMarker = '<!-- END:executor-guide:L2:host-model -->'
    const start = guide.indexOf(startMarker)
    const end = guide.indexOf(endMarker, start)
    const hostModel = guide.slice(start, end + endMarker.length)

    expect(guide.split(startMarker)).toHaveLength(2)
    expect(guide.split(endMarker)).toHaveLength(2)
    expect(start).toBeGreaterThanOrEqual(0)
    expect(end).toBeGreaterThan(start)
    expect(hostModel.length).toBeLessThanOrEqual(7_000)

    const absenceClause = 'If the valid leaf\'s nested `.git` path is absent, record `ABSENT/NOT_APPLICABLE_REALPATH`; absence alone is not a Host failure'
    const noReadClause = 'Never create or read that optional path'
    const positiveFixture = {
      leaf: '$CODEX_HOME/visualizations/2026/11/02/thread-id',
      ownGit: '$CODEX_HOME/visualizations/2026/11/02/thread-id/.git',
      clauses: [
        'For a Codex-managed auxiliary visualization workspace, classify its write root only when the Host identifies its purpose and effective roots',
        'canonical realpath is a single session-specific `$CODEX_HOME/visualizations/YYYY/MM/DD/<thread-id>` leaf under the user\'s Home and Codex Home',
        'The Host may list the leaf\'s own `.git` as an ambient root',
        absenceClause,
        noReadClause,
      ],
    }
    expect(positiveFixture.leaf).toMatch(/^\$CODEX_HOME\/visualizations\/\d{4}\/\d{2}\/\d{2}\/[^/]+$/)
    expect(positiveFixture.ownGit).toBe(`${positiveFixture.leaf}/.git`)
    for (const clause of positiveFixture.clauses) expect(hostModel).toContain(clause)

    const absentPathFixture = hostModel.replace(absenceClause, absenceClause.replace('absent', 'present'))
    expect(absentPathFixture).not.toBe(hostModel)
    expect(absentPathFixture).not.toContain(absenceClause)

    const readPathFixture = hostModel.replace(noReadClause, noReadClause.replace('Never create or read', 'Create or read'))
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
        requiredClause: 'canonical realpath is a single session-specific `$CODEX_HOME/visualizations/YYYY/MM/DD/<thread-id>` leaf',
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
    expect(agents).toContain('Root Chat is CONTROLLER-ONLY')
    expect(agents).toContain('.agents/pstack-models.md')
    expect(agents).toContain('one physical checkout')
    expect(agents).toContain('NOT_OBSERVABLE')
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
    expect(sheet).toContain('unless the active Work Order makes exact model, effort, or budget a hard constraint')
    expect(sheet).toContain('Missing optional telemetry alone does not STOP')
    expect(sheet).toContain('no runnable Child')
    expect(sheet).toContain('exact routing acceptance `PARTIAL`')
    expect(sheet).toContain('HOST_SUBSTITUTION_VIOLATES_WORK_ORDER / STOP')
    expect(sheet).toContain('356c6e0f978df729eb16f227d795f34d221c5aad')
    expect(existsSync(resolve('plugins/pstack/skills/poteto-mode/SKILL.md'))).toBe(true)
    expect(existsSync(resolve('plugins/pstack/skills/poteto-mode/references/codex-tools.md'))).toBe(true)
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

    expect(writer).toContain('Do not create a nested Writer')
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
    expect(sheet).toContain('successful spawn or task-card label does not prove model acceptance or runtime identity')
  })
})
