import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'
import { parseDocument } from 'yaml'

const read = (path: string) => readFileSync(resolve(path), 'utf8')

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const parseAgentFrontmatter = (source: string) => {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)

  if (!match) throw new Error('Agent file is missing YAML frontmatter')
  const document = parseDocument(match[1], { version: '1.2', uniqueKeys: true })
  if (document.errors.length > 0) throw new Error('Agent file has invalid YAML frontmatter')
  const fields: unknown = document.toJS()
  if (!isRecord(fields)) {
    throw new Error('Agent frontmatter must be a mapping')
  }

  return { fields, body: source.slice(match[0].length) }
}

const githubHeadingId = (heading: string) => heading
  .toLocaleLowerCase('en-US')
  .replace(/[^\p{L}\p{N} -]/gu, '')
  .trim()
  .replace(/\s+/g, '-')

const isIndentedCodeLine = (line: string) => {
  let columns = 0
  for (const character of line) {
    if (character === ' ') columns += 1
    else if (character === '\t') columns += 4 - columns % 4
    else break
  }
  return columns >= 4
}

const rawHtmlBlockTags = [
  'address', 'article', 'aside', 'base', 'basefont', 'blockquote', 'body', 'caption', 'center',
  'col', 'colgroup', 'dd', 'details', 'dialog', 'dir', 'div', 'dl', 'dt', 'fieldset',
  'figcaption', 'figure', 'footer', 'form', 'frame', 'frameset', 'h1', 'h2', 'h3', 'h4', 'h5',
  'h6', 'head', 'header', 'hr', 'html', 'iframe', 'legend', 'li', 'link', 'main', 'menu',
  'menuitem', 'meta', 'nav', 'noframes', 'ol', 'optgroup', 'option', 'p', 'param', 'search',
  'section', 'source', 'summary', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'title', 'tr',
  'track', 'ul',
] as const
const rawHtmlBlockTag = new RegExp(
  `^ {0,3}<\\/?(?:${rawHtmlBlockTags.join('|')})(?=[\\s/>])[^>]*>`,
  'i',
)

const renderedMarkdownLines = (source: string, keepExecutorMarkers = false) => {
  let activeFence: { character: string; length: number } | null = null
  let insideHtmlComment = false
  let insidePre = false
  let insideRawHtmlBlock = false
  const stripHtmlComments = (line: string) => {
    let visible = ''
    let offset = 0
    while (offset < line.length) {
      if (insideHtmlComment) {
        const closingComment = line.indexOf('-->', offset)
        if (closingComment < 0) return visible
        insideHtmlComment = false
        visible += ' '
        offset = closingComment + 3
        continue
      }

      const openingComment = line.indexOf('<!--', offset)
      if (openingComment < 0) {
        visible += line.slice(offset)
        break
      }
      visible += `${line.slice(offset, openingComment)} `
      const closingComment = line.indexOf('-->', openingComment + 4)
      if (closingComment < 0) {
        insideHtmlComment = true
        break
      }
      offset = closingComment + 3
    }
    return visible
  }

  return source.split(/\r?\n/).map((line) => {
    if (activeFence) {
      const closingFence = line.match(/^ {0,3}(`+|~+)[ \t]*$/)
      const closingDelimiter = closingFence?.[1]
      if (
        closingDelimiter && closingDelimiter[0] === activeFence.character &&
        closingDelimiter.length >= activeFence.length
      ) activeFence = null
      return ''
    }
    if (insidePre) {
      const visible = stripHtmlComments(line)
      const closingPre = /<\/pre\s*>/i.exec(visible)
      if (!closingPre) return ''
      insidePre = false
      line = visible.slice(closingPre.index + closingPre[0].length)
    }
    if (insideRawHtmlBlock) {
      if (!line.trim()) insideRawHtmlBlock = false
      return ''
    }
    if (!insideHtmlComment) {
      if (isIndentedCodeLine(line)) return ''
      const openingFence = line.match(/^ {0,3}(`{3,}|~{3,})/)
      const openingDelimiter = openingFence?.[1]
      if (openingDelimiter) {
        activeFence = { character: openingDelimiter[0], length: openingDelimiter.length }
        return ''
      }
      if (
        keepExecutorMarkers &&
        /^ {0,3}<!-- (?:BEGIN|END):executor-guide:L[12](?::[^ ]+)? -->[ \t]*$/.test(line)
      ) return line
    }

    const visible = stripHtmlComments(line)

    if (rawHtmlBlockTag.test(visible)) {
      insideRawHtmlBlock = true
      return ''
    }

    const openingPre = /<pre\b[^>]*>/i.exec(visible)
    if (openingPre) {
      const contentStart = openingPre.index + openingPre[0].length
      const closingPre = /<\/pre\s*>/i.exec(visible.slice(contentStart))
      if (!closingPre) {
        insidePre = true
        return visible.slice(0, openingPre.index)
      }
      const contentEnd = contentStart + closingPre.index + closingPre[0].length
      return `${visible.slice(0, openingPre.index)} ${visible.slice(contentEnd)}`
    }
    return visible
  })
}

const localMarkdownTargetExists = (fromPath: string, target: string, sourceOverride?: string) => {
  const [rawPath, rawFragment] = target.split('#', 2)
  const targetPath = resolve(fromPath, '..', decodeURIComponent(rawPath ?? ''))
  if (!existsSync(targetPath)) return false
  if (!rawFragment) return true

  const fragment = decodeURIComponent(rawFragment).toLocaleLowerCase('en-US')
  const headings = (sourceOverride ?? readFileSync(targetPath, 'utf8')).match(/^#{1,6}\s+.+$/gm) ?? []
  return headings.some((heading) => githubHeadingId(heading.replace(/^#{1,6}\s+/, '')) === fragment)
}

const l2Routes = [
  [
    'admission', 'executor/admission.md', 'Admission',
    ['Host/model', 'checkout/WIP', 'owner', 'PStack'],
  ],
  [
    'implementation', 'executor/implementation.md', 'Implementation',
    ['Writer', 'source', 'commands', 'platform'],
  ],
  ['review', 'executor/review.md', 'Review', ['Pre-PR/final-HEAD Reviewer']],
  ['delivery', 'executor/delivery.md', 'Delivery', ['Git Flow', 'PR/CI', 'current-base']],
  [
    'checkout-release', 'executor/checkout-release.md', 'Checkout release',
    ['Authorized postmerge FF/no-op'],
  ],
  ['recovery', 'executor/recovery.md', 'Recovery', ['STOP', 'reentry', 'grants']],
] as const

const hasExecutorNavigationContract = (
  agents: string,
  guide: string,
  procedureOverrides: ReadonlyMap<string, string> = new Map(),
) => {
  const l1Begin = '<!-- BEGIN:executor-guide:L1 -->'
  const l1Finish = '<!-- END:executor-guide:L1 -->'
  const renderedGuide = renderedMarkdownLines(guide, true).join('\n')
  const l1Start = renderedGuide.indexOf(l1Begin)
  const l1End = renderedGuide.indexOf(l1Finish, l1Start)
  const l1Markers = [...renderedGuide.matchAll(/<!-- (BEGIN|END):executor-guide:L[12](?::([^ ]+))? -->/g)]
    .map(([, edge, layer]) => `${edge}:L${layer ? `2:${layer}` : '1'}`)
  const l1IsValid = l1Start >= 0 && l1End > l1Start &&
    JSON.stringify(l1Markers) === JSON.stringify(['BEGIN:L1', 'END:L1']) &&
    renderedGuide.indexOf(l1Begin, l1Start + l1Begin.length) < 0 &&
    renderedGuide.indexOf(l1Finish, l1End + l1Finish.length) < 0
  if (!l1IsValid) return false
  const l1 = renderedGuide.slice(l1Start, l1End + l1Finish.length)
  const renderedL1 = l1
  const links = [...renderedL1.matchAll(/\]\(([^)]+)\)/g)].map(([, target]) => target)
  const expectedTargets = l2Routes.map(([, path]) => path)
  const routeRows = [
    ...renderedL1.matchAll(/^\s*-\s*([^:\n]+):\s*\[([^\]]+)\]\(([^)]+)\)\.?\s*$/gm),
  ]
  const routeTargetsByActivity = new Map<string, string>()
  let routeContextsAreValid = routeRows.length === l2Routes.length
  for (const [, cues, , target] of routeRows) {
    const cueParts = cues.split(',').map((cue) => cue.trim())
    const activities = l2Routes.filter(([, , , identityCues]) =>
      identityCues.length === cueParts.length && identityCues.every((cue) => cueParts.includes(cue)),
    )
    const activity = activities[0]?.[0]
    if (activities.length !== 1 || activity === undefined) {
      routeContextsAreValid = false
      continue
    }

    if (routeTargetsByActivity.has(activity)) routeContextsAreValid = false
    routeTargetsByActivity.set(activity, target)
  }
  const activityMappingsAreValid = routeContextsAreValid &&
    links.filter((target) => target.startsWith('executor/')).length === routeRows.length &&
    routeTargetsByActivity.size === l2Routes.length &&
    l2Routes.every(([activity, path]) => routeTargetsByActivity.get(activity) === path)
  const proceduresAreValid = l2Routes.every(([name, path, heading]) => {
    const procedure = renderedMarkdownLines(
      procedureOverrides.get(path) ?? read(`docs/engineering/${path}`),
      true,
    ).join('\n')
    const startMarker = `<!-- BEGIN:executor-guide:L2:${name} -->`
    const endMarker = `<!-- END:executor-guide:L2:${name} -->`
    const start = procedure.indexOf(startMarker)
    const end = procedure.indexOf(endMarker, start)
    const markers = [...procedure.matchAll(/<!-- (BEGIN|END):executor-guide:L2:([^ ]+) -->/g)]
      .map(([, edge, activity]) => `${edge}:${activity}`)
    return markers.length === 2 && markers[0] === `BEGIN:${name}` && markers[1] === `END:${name}` &&
      start >= 0 && end > start && procedure.slice(start, end).split(/\r?\n/).includes(`## ${heading}`)
  })

  const canonicalL1Target = 'docs/engineering/executor-guide.md#l1-admission-kernel'
  const loadGuidanceHeading = '## Load only relevant guidance'
  const renderedAgents = renderedMarkdownLines(agents).join('\n')
  const loadGuidanceStart = renderedAgents.indexOf(loadGuidanceHeading)
  const deliveryHeading = renderedAgents.indexOf('\n## Delivery', loadGuidanceStart)
  const beforeGuidance = renderedAgents.slice(0, loadGuidanceStart)
  const guidanceSection = loadGuidanceStart < 0
    ? ''
    : renderedAgents.slice(loadGuidanceStart, deliveryHeading < 0 ? undefined : deliveryHeading)
  const l1Targets = (source: string) => [...source.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)]
    .map(([, target]) => target)
    .filter((target) => target.startsWith('docs/engineering/executor-guide.md#'))
  const firstEntryTargets = l1Targets(beforeGuidance)
  const secondEntryTargets = l1Targets(guidanceSection)

  return l1IsValid && proceduresAreValid &&
    firstEntryTargets.length === 1 && firstEntryTargets[0] === canonicalL1Target &&
    secondEntryTargets.length === 1 && secondEntryTargets[0] === canonicalL1Target &&
    l1Targets(renderedAgents).length === 2 &&
    localMarkdownTargetExists('AGENTS.md', canonicalL1Target, renderedGuide) &&
    activityMappingsAreValid &&
    expectedTargets.every((target) => localMarkdownTargetExists('docs/engineering/executor-guide.md', target))
}

const hasAgentsStructuralContract = (source: string) => {
  const requiredHeadings = [
    '## Root Chat is CONTROLLER-ONLY',
    '## Safety kernel',
    '## Delivery',
  ]
  const headings = source.match(/^#{1,6} .+$/gm) ?? []
  const markers = [...source.matchAll(/<!-- (BEGIN|END):nextjs-agent-rules -->/g)]
    .map(([, edge]) => edge)
  const modelSheetTargets = [...source.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)]
    .map(([, target]) => target)
    .filter((target) => target === '.agents/pstack-models.md')

  return requiredHeadings.every((heading) => headings.filter((actual) => actual === heading).length === 1) &&
    JSON.stringify(markers) === JSON.stringify(['BEGIN', 'END']) &&
    modelSheetTargets.length === 1 &&
    localMarkdownTargetExists('AGENTS.md', '.agents/pstack-models.md') &&
    existsSync(resolve('plugins/pstack/skills/poteto-mode/SKILL.md')) &&
    existsSync(resolve('plugins/pstack/skills/poteto-mode/references/codex-tools.md'))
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
  const sourceLines = renderedMarkdownLines(source)
  const headingIndexes = sourceLines.flatMap((line, index) => line === heading ? [index] : [])

  if (headingIndexes.length !== 1) throw new Error(`${host} profile must appear exactly once`)

  const headingIndex = headingIndexes[0]
  const nextHeadingIndex = sourceLines.findIndex((line, index) =>
    index > headingIndex && /^## /.test(line),
  )
  const renderedLines = sourceLines.slice(
    headingIndex + 1,
    nextHeadingIndex < 0 ? undefined : nextHeadingIndex,
  )
  const expectedColumns = [
    'PStack role',
    host === 'Codex' ? 'Preferred model' : 'Preferred model candidate',
    'Preferred effort',
    'Use',
  ]
  const expectedSeparator = /^:?-{3,}:?$/
  const splitTableCells = (line: string) => {
    const trimmed = line.trim()
    if (!trimmed.includes('|')) return null
    const cells = trimmed.replace(/^\|/, '').replace(/\|$/, '')
    return cells.split('|').map((value) => value.trim())
  }
  const parseTableRow = (line: string) => splitTableCells(line)?.map((cell) =>
    cell.startsWith('`') && cell.endsWith('`') ? cell.slice(1, -1).trim() : cell,
  ) ?? null
  const headerLines = renderedLines.flatMap((line, index) =>
    JSON.stringify(parseTableRow(line)) === JSON.stringify(expectedColumns) ? [index] : [],
  )

  if (headerLines.length !== 1) {
    throw new Error(`${host} profile table is missing`)
  }

  const headerIndex = headerLines[0]
  const header = parseTableRow(renderedLines[headerIndex]) ?? []
  const separator = splitTableCells(renderedLines[headerIndex + 1] ?? '') ?? []

  if (
    header.length !== expectedColumns.length ||
    JSON.stringify(header) !== JSON.stringify(expectedColumns)
  ) {
    throw new Error(`${host} profile table has an invalid header`)
  }
  if (
    separator.length !== expectedColumns.length ||
    !separator.every((cell) => expectedSeparator.test(cell))
  ) {
    throw new Error(`${host} profile table has an invalid separator`)
  }

  const dataRows: string[][] = []
  let tableEnd = headerIndex + 2
  for (; tableEnd < renderedLines.length; tableEnd += 1) {
    const line = renderedLines[tableEnd]
    if (!line.trim() || !line.includes('|')) break
    const row = parseTableRow(line)
    if (!row) throw new Error(`${host} profile table contains a malformed row`)
    dataRows.push(row)
  }
  if (
    renderedLines.slice(0, headerIndex).some((line) => line.includes('|')) ||
    renderedLines.slice(tableEnd).some((line) => line.includes('|'))
  ) {
    throw new Error(`${host} profile contains table rows outside the complete table`)
  }

  const expected = expectedProfiles[host]
  const expectedByRole = new Map<string, { model: string; effort: string }>()
  for (const { role, model, effort } of expected) expectedByRole.set(role, { model, effort })

  if (dataRows.length !== expected.length) throw new Error(`${host} profile must define six role rows`)
  if (dataRows.some((row) => row.length !== expectedColumns.length)) {
    throw new Error(`${host} profile contains a row with invalid columns`)
  }

  const rows = dataRows.map(([role, model, effort, use]) => {
    if (!role || !model || !effort || !use) throw new Error(`${host} profile contains an empty cell`)
    return { role, model, effort }
  })

  const seenRoles = new Set<string>()

  for (const { role, model, effort } of rows) {
    if (seenRoles.has(role)) throw new Error(`${host} profile roles must be unique`)
    seenRoles.add(role)

    const expectedProfile = expectedByRole.get(role)
    if (!expectedProfile) throw new Error(`${host} profile has an unknown role`)
    if (!modelIdPattern.test(model)) throw new Error(`${host} profile has invalid model syntax`)
    if (!effortPattern.test(effort)) throw new Error(`${host} profile has invalid effort syntax`)
    if (model !== expectedProfile.model || effort !== expectedProfile.effort) {
      throw new Error(`${host} profile role does not match its approved model and effort`)
    }
    if (['feature, refactoring', 'bug-fix', 'reviewer'].includes(role) && model === 'auto') {
      throw new Error(`${host} required roles cannot use auto routing`)
    }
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
  const limitRows = [...limits.matchAll(/^\|\s*(Active Source Writers|Physical checkouts|Default advisory fanout)\s*\|\s*(\d+)\s*\|/gm)]
  const rows = new Map(limitRows.map(([, name, value]) => [name, Number(value)]))

  if (
    limitRows.length !== 3 || rows.size !== 3 ||
    rows.get('Active Source Writers') !== 1 ||
    rows.get('Physical checkouts') !== 1 ||
    rows.get('Default advisory fanout') !== 0
  ) {
    throw new Error('Model sheet must keep one Writer, one checkout, and zero implicit fanout')
  }
}

const hasCanonicalPstackPinLink = (source: string) => {
  const commit = '356c6e0f978df729eb16f227d795f34d221c5aad'
  const expectedTarget = `https://github.com/michael-denyer/pstack-claude/tree/${commit}`
  const links = [...source.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map(([, , target]) => target)
  const pstackTargets = links.filter((target) =>
    /^https:\/\/github\.com\/michael-denyer\/pstack-claude(?:\/|$)/.test(target),
  )

  return pstackTargets.length === 1 && pstackTargets[0] === expectedTarget
}

const validateAgentRole = (source: string, expected: { name: string; readonly: boolean }) => {
  const { fields } = parseAgentFrontmatter(source)
  const keys = Object.keys(fields).sort()
  if (keys.join(',') !== 'description,model,name,readonly') throw new Error('Unexpected agent frontmatter keys')
  if (
    fields.name !== expected.name || fields.model !== 'inherit' ||
    fields.readonly !== expected.readonly || typeof fields.description !== 'string'
  ) throw new Error('Agent frontmatter does not match its role contract')
}

const hasCanonicalRoleReferences = (source: string) => {
  const { body } = parseAgentFrontmatter(source)
  const references = [...body.matchAll(/`([^`\n]+)`/g)].map(([, path]) => path)
  const requiredPaths = ['AGENTS.md', '.agents/pstack-models.md']

  return requiredPaths.every((path) =>
    references.filter((reference) => reference === path).length === 1 && existsSync(resolve(path)),
  )
}

describe('project model sheet contract', () => {
  it('routes admission through bounded L1 and triggered L2 and L3 guidance', () => {
    const agents = read('AGENTS.md')
    const guide = read('docs/engineering/executor-guide.md')
    expect(hasExecutorNavigationContract(agents, guide)).toBe(true)
    expect(hasAgentsStructuralContract(agents)).toBe(true)

    const harmlessReflow = guide.replace('Root Chat is CONTROLLER-ONLY.', 'Root Chat is controller-only.')
    expect(hasExecutorNavigationContract(agents, harmlessReflow)).toBe(true)

    const l1BeginMarker = '<!-- BEGIN:executor-guide:L1 -->'
    const l1EndMarker = '<!-- END:executor-guide:L1 -->'
    const fencedL1Kernel = guide
      .replace(l1BeginMarker, `\`\`\`markdown\n${l1BeginMarker}`)
      .replace(l1EndMarker, `${l1EndMarker}\n\`\`\``)
    expect(fencedL1Kernel).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, fencedL1Kernel)).toBe(false)

    const l1Target = '[L1 Admission Kernel](docs/engineering/executor-guide.md#l1-admission-kernel)'
    const replaceSecondL1Target = (source: string, target: string) => {
      let matchedTargets = 0
      return source.replace(
        /(\[[^\]]+\])\((docs\/engineering\/executor-guide\.md#[^)]+)\)/g,
        (link, label: string, currentTarget: string) => {
          if (currentTarget !== 'docs/engineering/executor-guide.md#l1-admission-kernel') return link
          matchedTargets += 1
          return matchedTargets === 2 ? `${label}(${target})` : link
        },
      )
    }
    const replaceSecondL1Label = (source: string, label: string) => {
      let matchedTargets = 0
      return source.replace(
        /(\[[^\]]+\])\((docs\/engineering\/executor-guide\.md#[^)]+)\)/g,
        (link, _currentLabel: string, currentTarget: string) => {
          if (currentTarget !== 'docs/engineering/executor-guide.md#l1-admission-kernel') return link
          matchedTargets += 1
          return matchedTargets === 2 ? `[${label}](${currentTarget})` : link
        },
      )
    }
    const firstMissingAnchor = agents.replace(
      l1Target,
      '[L1 Admission Kernel](docs/engineering/executor-guide.md#missing-kernel)',
    )
    const firstWrongExistingAnchor = agents.replace(
      l1Target,
      '[L1 Admission Kernel](docs/engineering/executor-guide.md#executor-guide)',
    )
    const secondMissingAnchor = replaceSecondL1Target(
      agents,
      'docs/engineering/executor-guide.md#missing-kernel',
    )
    const secondWrongExistingAnchor = replaceSecondL1Target(
      agents,
      'docs/engineering/executor-guide.md#executor-guide',
    )
    expect(
      localMarkdownTargetExists('AGENTS.md', 'docs/engineering/executor-guide.md#executor-guide'),
    ).toBe(true)
    const rewordedLinkLabel = agents.replace(l1Target, '[Root admission kernel](docs/engineering/executor-guide.md#l1-admission-kernel)')
    const rewordedSecondLinkLabel = replaceSecondL1Label(
      agents,
      'Bounded admission guide',
    )
    const missingAnchorInGuide = guide.replace('## L1 Admission Kernel', '## Admission Kernel')
    const brokenRoute = guide.replace('executor/admission.md', 'executor/missing.md')
    const swappedRoutes = guide.replace(
      /\[([^\]]+)\]\((executor\/(?:admission|review)\.md)\)/g,
      (_link: string, label: string, target: string) =>
        `[${label}](${target === 'executor/admission.md' ? 'executor/review.md' : 'executor/admission.md'})`,
    )
    const routeBulletLines = [
      ...guide.matchAll(/^[ \t]*-\s*[^:\n]+:\s*\[[^\]]+\]\(executor\/[^)]+\)\.?\s*$/gm),
    ].map(([line]) => line)
    const routeBulletBlock = routeBulletLines.join('\n')
    if (routeBulletLines.length !== l2Routes.length || !guide.includes(routeBulletBlock)) {
      throw new Error('Executor route bullet fixture is unavailable')
    }
    const fencedRoutes = guide.replace(
      routeBulletBlock,
      `\`\`\`markdown\n${routeBulletBlock}\n\`\`\``,
    )
    const commentedRoutes = guide.replace(routeBulletBlock, `<!--\n${routeBulletBlock}\n-->`)
    const indentedRoutes = guide.replace(
      routeBulletBlock,
      `\n${routeBulletLines.map((line) => `    ${line}`).join('\n')}`,
    )
    const mixedIndentedRoutes = guide.replace(
      routeBulletBlock,
      `\n${routeBulletLines.map((line) => ` \t${line}`).join('\n')}`,
    )
    const preformattedRoutes = guide.replace(
      routeBulletBlock,
      `\n<pre>\n${routeBulletBlock}\n</pre>`,
    )
    const htmlBlockRoutes = guide.replace(
      routeBulletBlock,
      `\n<div>\n${routeBulletBlock}\n</div>`,
    )
    const immediatelyClosedHtmlBlockRoutes = guide.replace(
      routeBulletBlock,
      `\n<div></div>\n${routeBulletBlock}`,
    )
    const resumedMarkdownRoutes = guide.replace(
      routeBulletBlock,
      `\n<div>\n\n${routeBulletBlock}\n</div>`,
    )
    const routeContextRows = [
      ...guide.matchAll(/^\s*-\s*([^:\n]+):\s*\[([^\]]+)\]\((executor\/(?:admission|review)\.md)\)\.?\s*$/gm),
    ]
    const admissionRoute = routeContextRows.find((route) => route[3] === 'executor/admission.md')
    const reviewRoute = routeContextRows.find((route) => route[3] === 'executor/review.md')
    const swappedActivityContexts = (() => {
      const admissionCue = admissionRoute?.[1]
      const admissionLabel = admissionRoute?.[2]
      const admissionTarget = admissionRoute?.[3]
      const reviewCue = reviewRoute?.[1]
      const reviewLabel = reviewRoute?.[2]
      const reviewTarget = reviewRoute?.[3]

      if (
        !admissionRoute || !reviewRoute || !admissionCue || !admissionLabel || !admissionTarget ||
        !reviewCue || !reviewLabel || !reviewTarget
      ) return guide

      return guide
        .replace(admissionRoute[0], `- ${reviewCue}: [${admissionLabel}](${admissionTarget}).`)
        .replace(reviewRoute[0], `- ${admissionCue}: [${reviewLabel}](${reviewTarget}).`)
    })()
    const rewordedRouteLabels = guide.replace(
      /\[[^\]]+\]\((executor\/[^)]+)\)/g,
      (_link: string, target: string) => `[Relevant procedure](${target})`,
    )
    const admissionPath = 'executor/admission.md'
    const admission = read(`docs/engineering/${admissionPath}`)
    const duplicateMarker = admission.replace(
      '<!-- END:executor-guide:L2:admission -->',
      '<!-- END:executor-guide:L2:admission -->\n<!-- END:executor-guide:L2:admission -->',
    )
    const overlappingMarker = admission.replace(
      '<!-- END:executor-guide:L2:admission -->',
      '<!-- BEGIN:executor-guide:L2:implementation -->\n<!-- END:executor-guide:L2:admission -->',
    )
    const wrongHeading = admission.replace('## Admission', '## Admission procedure')
    expect(firstMissingAnchor).not.toBe(agents)
    expect(firstWrongExistingAnchor).not.toBe(agents)
    expect(secondMissingAnchor).not.toBe(agents)
    expect(secondWrongExistingAnchor).not.toBe(agents)
    expect(rewordedSecondLinkLabel).not.toBe(agents)
    expect(hasExecutorNavigationContract(firstMissingAnchor, guide)).toBe(false)
    expect(hasExecutorNavigationContract(firstWrongExistingAnchor, guide)).toBe(false)
    expect(hasExecutorNavigationContract(secondMissingAnchor, guide)).toBe(false)
    expect(hasExecutorNavigationContract(secondWrongExistingAnchor, guide)).toBe(false)
    expect(hasExecutorNavigationContract(rewordedLinkLabel, guide)).toBe(true)
    expect(hasExecutorNavigationContract(rewordedSecondLinkLabel, guide)).toBe(true)
    expect(hasExecutorNavigationContract(agents, missingAnchorInGuide)).toBe(false)
    expect(hasExecutorNavigationContract(agents, brokenRoute)).toBe(false)
    expect(swappedRoutes).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, swappedRoutes)).toBe(false)
    expect(fencedRoutes).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, fencedRoutes)).toBe(false)
    expect(commentedRoutes).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, commentedRoutes)).toBe(false)
    expect(indentedRoutes).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, indentedRoutes)).toBe(false)
    expect(mixedIndentedRoutes).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, mixedIndentedRoutes)).toBe(false)
    expect(preformattedRoutes).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, preformattedRoutes)).toBe(false)
    expect(htmlBlockRoutes).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, htmlBlockRoutes)).toBe(false)
    expect(immediatelyClosedHtmlBlockRoutes).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, immediatelyClosedHtmlBlockRoutes)).toBe(false)
    expect(resumedMarkdownRoutes).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, resumedMarkdownRoutes)).toBe(true)
    expect(swappedActivityContexts).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, swappedActivityContexts)).toBe(false)
    expect(rewordedRouteLabels).not.toBe(guide)
    expect(hasExecutorNavigationContract(agents, rewordedRouteLabels)).toBe(true)
    expect(
      hasExecutorNavigationContract(agents, guide, new Map([[admissionPath, duplicateMarker]])),
    ).toBe(false)
    expect(
      hasExecutorNavigationContract(agents, guide, new Map([[admissionPath, overlappingMarker]])),
    ).toBe(false)
    expect(
      hasExecutorNavigationContract(agents, guide, new Map([[admissionPath, wrongHeading]])),
    ).toBe(false)

    const wrongModelSheetTarget = agents.replace(
      '](.agents/pstack-models.md)',
      '](.agents/missing-model-sheet.md)',
    )
    const duplicateNextMarker = agents.replace(
      '<!-- END:nextjs-agent-rules -->',
      '<!-- END:nextjs-agent-rules -->\n<!-- END:nextjs-agent-rules -->',
    )
    const missingSafetyHeading = agents.replace('## Safety kernel', '## Safety policy')
    const harmlessAgentsReflow = agents.replace('Root never writes Source', 'Root does not write Source')
    expect(hasAgentsStructuralContract(wrongModelSheetTarget)).toBe(false)
    expect(hasAgentsStructuralContract(duplicateNextMarker)).toBe(false)
    expect(hasAgentsStructuralContract(missingSafetyHeading)).toBe(false)
    expect(harmlessAgentsReflow).not.toBe(agents)
    expect(hasAgentsStructuralContract(harmlessAgentsReflow)).toBe(true)
  })

  it('routes the canonical Reviewer Acceptance contract only from final-HEAD review', () => {
    const acceptance = read('docs/engineering/reviewer-acceptance.md')
    const review = read('docs/engineering/executor/review.md')
    const legacyTrigger =
      'Load this document only when the L2 Git and review route admits an independent final-head Reviewer for an authorized Source task.'
    const currentTrigger =
      'Load this document only when `docs/engineering/executor/review.md` admits an independent final-head Reviewer for an authorized Source task.'
    const acceptanceLink = '[Reviewer acceptance contract](../reviewer-acceptance.md)'
    const candidateStart = review.indexOf('### Optional committed-candidate route')
    const finalHeadStart = review.indexOf('### Independent immutable final-HEAD route')
    const candidateRoute = review.slice(candidateStart, finalHeadStart)
    const finalHeadRoute = review.slice(finalHeadStart)
    const hasCanonicalFinalHeadRoute = (acceptanceSource: string, reviewSource: string) => {
      const candidate = reviewSource.slice(
        reviewSource.indexOf('### Optional committed-candidate route'),
        reviewSource.indexOf('### Independent immutable final-HEAD route'),
      )
      const final = reviewSource.slice(reviewSource.indexOf('### Independent immutable final-HEAD route'))

      return (
        acceptanceSource.split(currentTrigger).length === 2 &&
        !acceptanceSource.includes(legacyTrigger) &&
        !candidate.includes(acceptanceLink) &&
        final.split(acceptanceLink).length === 2 &&
        localMarkdownTargetExists('docs/engineering/executor/review.md', '../reviewer-acceptance.md')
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
      [acceptance, review.replace(acceptanceLink, '[Reviewer acceptance contract](../../reviewer-acceptance.md)')],
      [acceptance, review.replace(acceptanceLink, '')],
      [acceptance, review.replace(acceptanceLink, `${acceptanceLink} ${acceptanceLink}`)],
      [
        acceptance,
        review.replace(
          '### Optional committed-candidate route\n',
          `### Optional committed-candidate route\n${acceptanceLink}\n`,
        ),
      ],
    ] as const
    for (const [acceptanceFixture, reviewFixture] of invalidFixtures) {
      expect(hasCanonicalFinalHeadRoute(acceptanceFixture, reviewFixture)).toBe(false)
    }
  })

  it('parses two role profiles and enforces the shared structural caps', () => {
    const sheet = read('.agents/pstack-models.md')

    expect(() => validateModelSheet(sheet)).not.toThrow()
    expect(hasCanonicalPstackPinLink(sheet)).toBe(true)

    const commit = '356c6e0f978df729eb16f227d795f34d221c5aad'
    const canonicalLink =
      '[`michael-denyer/pstack-claude@' + commit + '`](https://github.com/michael-denyer/pstack-claude/tree/' + commit + ')'
    const invalidPinLinks = [
      sheet.replace(canonicalLink, ''),
      sheet.replace(canonicalLink, canonicalLink.replace('github.com/michael-denyer/pstack-claude/tree', 'github.com/someone-else/pstack-claude/tree')),
      sheet.replace(canonicalLink, canonicalLink.replace(`/tree/${commit}`, `/tree/${commit.slice(0, -1)}0`)),
      sheet.replace(canonicalLink, `${canonicalLink} ${canonicalLink}`),
    ]
    for (const fixture of invalidPinLinks) {
      expect(fixture).not.toBe(sheet)
      expect(hasCanonicalPstackPinLink(fixture)).toBe(false)
    }

    const proseReflow = sheet.replace(
      'The repository-local PStack package is generic HOW.',
      'The repository-local PStack package provides generic HOW.',
    )
    expect(proseReflow).not.toBe(sheet)
    expect(hasCanonicalPstackPinLink(proseReflow)).toBe(true)

    const rewordedLink = sheet.replace(
      canonicalLink,
      `[Pinned upstream source](https://github.com/michael-denyer/pstack-claude/tree/${commit})`,
    )
    expect(rewordedLink).not.toBe(sheet)
    expect(hasCanonicalPstackPinLink(rewordedLink)).toBe(true)

    const unrelatedExternalLink = '[Unrelated project](https://github.com/example/project/tree/main)'
    const rewordedWithExternalLink = `${rewordedLink}\n\n${unrelatedExternalLink}`
    expect(hasCanonicalPstackPinLink(rewordedWithExternalLink)).toBe(true)

    const contradictoryPstackLink =
      `[Conflicting PStack source](https://github.com/michael-denyer/pstack-claude/tree/${commit.slice(0, -1)}0)`
    expect(hasCanonicalPstackPinLink(`${rewordedWithExternalLink}\n\n${contradictoryPstackLink}`)).toBe(false)
  })

  it('rejects malformed Host profiles before they can guide a dispatch', () => {
    const sheet = read('.agents/pstack-models.md')
    const codexWriter =
      '| `feature, refactoring` | `gpt-6-luna` | `high` | One native Child Writer for an admitted scope. |'
    const cursorWriter =
      '| `feature, refactoring` | `composer-2.5` | `session` | One native Child Writer for an admitted scope. |'
    const cursorTableHeader = '| PStack role | Preferred model candidate | Preferred effort | Use |'
    const cursorTableStart = sheet.indexOf(cursorTableHeader)
    const cursorTableEnd = sheet.indexOf('\n\n', cursorTableStart)
    const cursorSectionStart = sheet.indexOf('## Cursor preferences')
    const codexTableHeader = '| PStack role | Preferred model | Preferred effort | Use |'
    const codexTableStart = sheet.indexOf(codexTableHeader)
    const codexTableEnd = sheet.indexOf('\n\n', codexTableStart)

    if (
      cursorSectionStart < 0 || cursorTableStart < cursorSectionStart ||
      cursorTableEnd <= cursorTableStart || codexTableStart < 0 ||
      codexTableEnd <= codexTableStart
    ) {
      throw new Error('Cursor profile table fixture is unavailable')
    }

    const cursorTable = sheet.slice(cursorTableStart, cursorTableEnd)
    const codexTable = sheet.slice(codexTableStart, codexTableEnd)
    const cursorSection = sheet.slice(cursorSectionStart, cursorTableEnd)
    const cursorSeparator = '| --- | --- | --- | --- |'
    const fencedCursorTable = sheet.replace(cursorTable, `\`\`\`markdown\n${cursorTable}\n\`\`\``)
    const fencedCursorSection = sheet.replace(
      cursorSection,
      `\`\`\`markdown\n${cursorSection}\n\`\`\``,
    )
    const commentedCursorTable = sheet.replace(cursorTable, `<!--\n${cursorTable}\n-->`)
    const preformattedCursorTable = sheet.replace(cursorTable, `<pre>\n${cursorTable}\n</pre>`)
    const htmlBlockCursorTable = sheet.replace(cursorTable, `<div>\n${cursorTable}\n</div>`)
    const immediatelyClosedHtmlBlockCursorTable = sheet.replace(
      cursorTable,
      `<div></div>\n${cursorTable}`,
    )
    const resumedMarkdownCursorTable = sheet.replace(
      cursorTable,
      `<div>\n\n${cursorTable}\n</div>`,
    )
    const backtickedCursorSeparator = sheet.replace(
      `${cursorTableHeader}\n${cursorSeparator}`,
      `${cursorTableHeader}\n| \`---\` | \`---\` | \`---\` | \`---\` |`,
    )
    const indentedCursorTable = sheet.replace(
      cursorTable,
      cursorTable.split('\n').map((line) => `    ${line}`).join('\n'),
    )
    const mixedIndentedCursorTable = sheet.replace(
      cursorTable,
      cursorTable.split('\n').map((line) => ` \t${line}`).join('\n'),
    )
    const nonadjacentCursorSeparator = sheet.replace(
      `${cursorTableHeader}\n| --- | --- | --- | --- |`,
      `${cursorTableHeader}\n\`\`\`markdown\nhidden table gap\n\`\`\`\n| --- | --- | --- | --- |`,
    )
    const malformed = [
      sheet.replace('## Codex preferences', '## Codex preferences\n\n## Codex preferences'),
      sheet.replace(cursorWriter, ''),
      sheet.replace(codexWriter, codexWriter.replace('`high`', '`impossible`')),
      sheet.replace(codexWriter, codexWriter.replace('`gpt-6-luna`', '`auto`')),
      sheet.replace(codexWriter, `${codexWriter}\n${codexWriter}`),
      sheet.replace(
        codexWriter,
        `${codexWriter}\n| feature, refactoring | gpt-6-luna | high | Duplicate without optional backticks. |`,
      ),
      sheet.replace(codexWriter, `${codexWriter}\n| unexpected | malformed | extra |`),
      sheet.replace(codexWriter, '| `feature, refactoring` | `gpt-6-luna` | `high` |'),
      sheet.replace(
        '| PStack role | Preferred model | Preferred effort | Use |',
        '| PStack role | Preferred model | Preferred effort |',
      ),
      sheet.replace(
        '| PStack role | Preferred model | Preferred effort | Use |',
        '| PStack role | Preferred model | Preferred effort | Use | Extra |',
      ),
      sheet.replace(cursorTableHeader, '| PStack role | Preferred model | Preferred effort | Use |'),
      sheet.replace(
        '| PStack role | Preferred model candidate | Preferred effort | Use |',
        '| PStack role | Preferred model | Preferred effort | Use |',
      ),
      sheet.replace(codexWriter, codexWriter.replace('`gpt-6-luna`', '`not a model`')),
      fencedCursorTable,
      fencedCursorSection,
      commentedCursorTable,
      preformattedCursorTable,
      htmlBlockCursorTable,
      immediatelyClosedHtmlBlockCursorTable,
      backtickedCursorSeparator,
      indentedCursorTable,
      mixedIndentedCursorTable,
      nonadjacentCursorSeparator,
      sheet.replace('| Active Source Writers | 1 |', '| Active Source Writers | 2 |'),
    ]

    for (const fixture of malformed) expect(() => validateModelSheet(fixture)).toThrow()

    const formattingEquivalent = sheet
      .replace(
        '| `controller` | `gpt-6-luna` | `xhigh` | Parent selection only. It grants no Source permission. |',
        '|   controller   |  gpt-6-luna | xhigh  | Parent selection only. It grants no Source permission. |',
      )
      .replace(
        '| `controller` | `composer-2.5` | `session` | Parent picker candidate only. It grants no Source permission. |',
        '| controller | composer-2.5 | session | Parent picker candidate only. It grants no Source permission. |',
      )
    expect(formattingEquivalent).not.toBe(sheet)
    expect(() => validateModelSheet(formattingEquivalent)).not.toThrow()

    const withoutOuterTablePipes = (table: string) => table.split('\n')
      .map((line) => line.replace(/^\|/, '').replace(/\|$/, ''))
      .join('\n')
    const optionalOuterPipesEquivalent = sheet
      .replace(codexTable, withoutOuterTablePipes(codexTable))
      .replace(cursorTable, withoutOuterTablePipes(cursorTable))
    expect(optionalOuterPipesEquivalent).not.toBe(sheet)
    expect(() => validateModelSheet(optionalOuterPipesEquivalent)).not.toThrow()
    expect(resumedMarkdownCursorTable).not.toBe(sheet)
    expect(() => validateModelSheet(resumedMarkdownCursorTable)).not.toThrow()
  })

  it('declares exactly one writable Cursor role and two read-only roles', () => {
    const roles = [
      ['.cursor/agents/bemoat-writer.md', 'bemoat-writer', false],
      ['.cursor/agents/bemoat-reviewer.md', 'bemoat-reviewer', true],
      ['.cursor/agents/bemoat-solver.md', 'bemoat-solver', true],
    ] as const

    for (const [path, name, readonly] of roles) {
      expect(existsSync(resolve(path))).toBe(true)
      const source = read(path)
      expect(() => validateAgentRole(source, { name, readonly })).not.toThrow()
      expect(hasCanonicalRoleReferences(source)).toBe(true)
    }

    const writer = read('.cursor/agents/bemoat-writer.md')
    const reflowedProse = writer.replace('Read root', 'First read root')
    expect(reflowedProse).not.toBe(writer)
    expect(hasCanonicalRoleReferences(reflowedProse)).toBe(true)

    const malformedFrontmatter = [
      writer.replace('readonly: false', 'readonly: "false"'),
      writer.replace('model: inherit', 'model: [inherit]'),
      writer.replace('readonly: false', 'readonly: ['),
      writer.replace('readonly: false', 'readonly: false\nreadonly: true'),
      writer.replace('name: bemoat-writer', 'name: bemoat-writer\nextra: true'),
    ]
    for (const fixture of malformedFrontmatter) {
      expect(() => validateAgentRole(fixture, { name: 'bemoat-writer', readonly: false })).toThrow()
    }

    expect(() => validateAgentRole(writer, { name: 'bemoat-writer', readonly: false })).not.toThrow()

    const invalidReferences = [
      writer.replace('`AGENTS.md`', ''),
      writer.replace('`AGENTS.md`', '`other/AGENTS.md`'),
      writer.replace('`AGENTS.md`', '`AGENTS.md` and `AGENTS.md`'),
      writer.replace('`.agents/pstack-models.md`', ''),
      writer.replace('`.agents/pstack-models.md`', '`.agents/other-models.md`'),
      writer.replace('`.agents/pstack-models.md`', '`.agents/pstack-models.md` and `.agents/pstack-models.md`'),
    ]
    for (const fixture of invalidReferences) expect(hasCanonicalRoleReferences(fixture)).toBe(false)
  })
})
