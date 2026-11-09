import { execFileSync } from 'node:child_process'
import {
  chmodSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'
import { parseDocument } from 'yaml'

import { assertGitFlowAdmission } from '../../.agents/skills/git-delivery/scripts/admission'

const workflowPath = resolve('.github/workflows/ci.yml')
const deliveryPath = resolve('docs/engineering/executor/delivery.md')

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const parseWorkflow = (source: string): Record<string, unknown> => {
  const document = parseDocument(source, { version: '1.2', uniqueKeys: true })
  if (document.errors.length > 0) throw new Error('CI workflow must be valid YAML 1.2 without duplicate keys')
  const workflow: unknown = document.toJS()
  if (!isRecord(workflow)) throw new Error('CI workflow must be a mapping')
  return workflow
}

const stringList = (value: unknown): string[] | undefined =>
  Array.isArray(value) && value.every((entry: unknown): entry is string => typeof entry === 'string')
    ? value
    : undefined

const isSafeRunShell = (shell: unknown) =>
  shell === undefined || shell === 'bash' || shell === 'bash --noprofile --norc -e -o pipefail {0}'

const isSafeWorkingDirectory = (workingDirectory: unknown) =>
  workingDirectory === undefined || workingDirectory === '.'

const hasSafeRunDefaults = (scope: Record<string, unknown>) => {
  if (!('defaults' in scope)) return true
  if (!isRecord(scope.defaults)) return false
  const defaults = scope.defaults
  if (!('run' in defaults)) return true
  if (!isRecord(defaults.run)) return false

  return isSafeRunShell(defaults.run.shell) &&
    isSafeWorkingDirectory(defaults.run['working-directory'])
}

const validateCiExecutionGraph = (source: string) => {
  const workflow = parseWorkflow(source)
  if (!hasSafeRunDefaults(workflow)) return false
  const triggers = workflow.on
  if (!isRecord(triggers)) return false
  for (const triggerName of ['pull_request', 'push']) {
    const trigger = triggers[triggerName]
    if (!isRecord(trigger)) return false
    const branches = stringList(trigger.branches)
    const excludesProtectedBranch = branches?.some((branch) => branch.startsWith('!')) ?? false
    if (
      !branches ||
      !['main', 'dev'].every((branch) => branches.includes(branch)) ||
      excludesProtectedBranch ||
      'branches-ignore' in trigger ||
      'paths' in trigger ||
      'paths-ignore' in trigger
    ) return false
  }

  const jobs = workflow.jobs
  if (!isRecord(jobs) || !isRecord(jobs.check)) return false
  const job = jobs.check
  if (
    ('if' in job && job.if !== true) ||
    ('continue-on-error' in job && job['continue-on-error'] !== false) ||
    'needs' in job ||
    !hasSafeRunDefaults(job)
  ) return false
  const runners = job['runs-on']
  const hasRunner =
    (typeof runners === 'string' && runners.trim().length > 0) ||
    (Array.isArray(runners) && runners.length > 0 &&
      runners.every((runner: unknown) => typeof runner === 'string' && runner.trim().length > 0))
  if (!hasRunner) return false

  const pullRequestTrigger = triggers.pull_request
  if (!isRecord(pullRequestTrigger)) return false
  if ('types' in pullRequestTrigger) {
    const pullRequestTypes = stringList(pullRequestTrigger.types)
    if (!pullRequestTypes || !['opened', 'synchronize', 'reopened'].every((type) => pullRequestTypes.includes(type))) {
      return false
    }
  }

  const steps = job.steps
  if (!Array.isArray(steps) || !steps.every(isRecord)) return false
  const executionSteps = steps.filter(isRecord)
  if (executionSteps.some((step) => 'uses' in step && 'run' in step)) return false
  const hasSafeStepRunContext = (step: Record<string, unknown>) =>
    isSafeRunShell(step.shell) && isSafeWorkingDirectory(step['working-directory'])
  const isReachable = (step: Record<string, unknown>) =>
    (!('if' in step) || step.if === true) &&
    (!('continue-on-error' in step) || step['continue-on-error'] === false) &&
    (!('run' in step) || hasSafeStepRunContext(step))
  const script = (step: Record<string, unknown>) =>
    typeof step.run === 'string' ? step.run.trim() : undefined
  const commandLines = (step: Record<string, unknown>) =>
    typeof step.run === 'string' ? step.run.split(/\r?\n/).map((line) => line.trim()).filter(Boolean) : []
  const findReachableStep = (
    predicate: (step: Record<string, unknown>) => boolean,
    afterIndex = -1,
    allowSameIndex = false,
  ) => executionSteps.findIndex((step, index) =>
    (index > afterIndex || (allowSameIndex && index === afterIndex)) && isReachable(step) && predicate(step),
  )
  const checkoutIndex = findReachableStep((step) => step.uses === 'actions/checkout@v4')
  const pnpmIndex = findReachableStep((step) => {
    if (step.uses !== 'pnpm/action-setup@v4' || !isRecord(step.with)) return false
    return step.with.version === '10.34.5'
  }, checkoutIndex)
  const nodeIndex = findReachableStep((step) => {
    if (step.uses !== 'actions/setup-node@v4' || !isRecord(step.with)) return false
    return step.with['node-version-file'] === '.node-version' && step.with.cache === 'pnpm'
  }, pnpmIndex)
  const installIndex = findReachableStep(
    (step) => script(step) === 'pnpm install --frozen-lockfile',
    nodeIndex,
  )
  const checkIndex = findReachableStep(
    (step) => script(step) === 'pnpm run check',
    installIndex,
  )
  const buildCommand = 'pnpm exec opennextjs-cloudflare build --env=dev'
  const artifactCommand = 'test -s .open-next/worker.js'
  const combinedBuildArtifactIndex = findReachableStep(
    (step) => {
      const lines = commandLines(step)
      return lines.length === 2 && lines[0] === buildCommand && lines[1] === artifactCommand
    },
    checkIndex,
  )
  const separateBuildIndex = findReachableStep((step) => script(step) === buildCommand, checkIndex)
  const separateArtifactIndex = findReachableStep(
    (step) => script(step) === artifactCommand,
    separateBuildIndex,
  )

  if ([checkoutIndex, pnpmIndex, nodeIndex, installIndex, checkIndex].some((index) => index < 0)) {
    return false
  }
  const checkoutStep = executionSteps[checkoutIndex]
  if (!checkoutStep) return false
  if ('with' in checkoutStep) {
    const checkoutInputs = checkoutStep.with
    if (!isRecord(checkoutInputs) || ['ref', 'repository', 'path'].some((input) => input in checkoutInputs)) {
      return false
    }
  }
  return combinedBuildArtifactIndex >= 0 ||
    (separateBuildIndex >= 0 && separateArtifactIndex > separateBuildIndex)
}

const nativeGitFlowPath = process.env.GIT_FLOW_BIN?.trim()
const nativeGitFlowVersion = nativeGitFlowPath
  ? execFileSync(nativeGitFlowPath, ['version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  : ''

const runGit = (cwd: string, args: string[]) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

const runGitFlow = (cwd: string, args: string[]) => {
  if (!nativeGitFlowPath) throw new Error('GIT_FLOW_BIN must point to the pinned git-flow-next binary')
  return execFileSync(nativeGitFlowPath, args, {
    cwd,
    encoding: 'utf8',
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

const configureIdentity = (cwd: string) => {
  runGit(cwd, ['config', 'user.name', 'Git Flow fixture'])
  runGit(cwd, ['config', 'user.email', 'git-flow-fixture@example.invalid'])
}

const createFixture = (initializeGitFlow: boolean) => {
  const fixtureRoot = mkdtempSync(join(tmpdir(), 'web-starter-v2-git-flow-'))
  const remote = join(fixtureRoot, 'remote.git')
  const seed = join(fixtureRoot, 'seed')
  const work = join(fixtureRoot, 'work')

  runGit(fixtureRoot, ['init', '--bare', remote])
  runGit(fixtureRoot, ['init', '--initial-branch=main', seed])
  configureIdentity(seed)
  writeFileSync(join(seed, 'tracked.txt'), 'fixture tracked content\n')
  runGit(seed, ['add', 'tracked.txt'])
  runGit(seed, ['commit', '--allow-empty', '-m', 'fixture main'])
  runGit(seed, ['remote', 'add', 'origin', remote])
  runGit(seed, ['push', 'origin', 'main'])
  runGit(seed, ['switch', '-c', 'dev'])
  runGit(seed, ['commit', '--allow-empty', '-m', 'fixture dev'])
  runGit(seed, ['push', '--set-upstream', 'origin', 'dev'])
  runGit(fixtureRoot, ['clone', remote, work])
  configureIdentity(work)
  runGit(work, ['switch', 'dev'])
  if (initializeGitFlow) {
    runGitFlow(work, [
      'init',
      '--local',
      '--main=main',
      '--develop=dev',
      '--no-create-branches',
      '--defaults',
    ])
  }

  return { fixtureRoot, remote, work }
}

const hasPinnedNativeGitFlow = nativeGitFlowVersion.trim() === '2.1.0 (git-flow-next)'

const missingRequirements = (source: string, requirements: string[]) =>
  requirements.filter((requirement) => !source.includes(requirement))

const appearsInOrder = (source: string, requirements: string[]) => {
  let previous = -1
  for (const requirement of requirements) {
    const position = source.indexOf(requirement, previous + 1)
    if (position < 0) return false
    previous = position
  }
  return true
}

describe('Git Flow delivery admission', () => {
  it('validates the active CI workflow graph with YAML semantics', () => {
    const workflow = readFileSync(workflowPath, 'utf8')
    expect(validateCiExecutionGraph(workflow)).toBe(true)

    const harmlessReformat = workflow
      .replace('name: CI', '# existing workflow name\nname: CI')
      .replace('branches:\n      - main\n      - dev', 'branches: [main, dev]')
    expect(validateCiExecutionGraph(harmlessReformat)).toBe(true)
    const reorderedBranches = workflow.replace(
      'branches:\n      - main\n      - dev',
      'branches: [dev, main]',
    )
    expect(validateCiExecutionGraph(reorderedBranches)).toBe(true)
    const separateArtifactStep = workflow.replace(
      '        run: |\n          pnpm exec opennextjs-cloudflare build --env=dev\n          test -s .open-next/worker.js',
      '        run: pnpm exec opennextjs-cloudflare build --env=dev\n      - name: Verify worker artifact\n        run: test -s .open-next/worker.js',
    )
    expect(validateCiExecutionGraph(separateArtifactStep)).toBe(true)
    const explicitSafeRunDefaults = workflow
      .replace(
        'name: CI\n',
        'name: CI\ndefaults:\n  run:\n    shell: bash\n    working-directory: .\n',
      )
      .replace(
        '  check:\n    runs-on:',
        '  check:\n    defaults:\n      run:\n        shell: bash\n        working-directory: .\n    runs-on:',
      )
      .replace(
        '      - name: Install dependencies\n',
        '      - name: Install dependencies\n        shell: bash\n        working-directory: .\n',
      )
    expect(validateCiExecutionGraph(explicitSafeRunDefaults)).toBe(true)

    const checkoutInputMutants = [
      workflow.replace(
        '        uses: actions/checkout@v4',
        '        uses: actions/checkout@v4\n        with:\n          ref: main',
      ),
      workflow.replace(
        '        uses: actions/checkout@v4',
        '        uses: actions/checkout@v4\n        with:\n          repository: bemoat/alternate-repository',
      ),
      workflow.replace(
        '        uses: actions/checkout@v4',
        '        uses: actions/checkout@v4\n        with:\n          path: nested/repository',
      ),
    ]
    expect(checkoutInputMutants.every((fixture) => fixture !== workflow)).toBe(true)

    const negativeGraphs = [
      ...checkoutInputMutants,
      workflow.replace('      - dev\n  push:', '  push:'),
      workflow.replace('      - main\n      - dev\n\npermissions:', '      - dev\n\npermissions:'),
      workflow.replace('branches:\n      - main\n      - dev', "branches: [main, dev, '!dev']"),
      workflow.replace(
        '  pull_request:\n',
        '  pull_request:\n    branches-ignore:\n      - dev\n',
      ),
      workflow.replace(
        '  pull_request:\n',
        '  pull_request:\n    types: [closed]\n',
      ),
      workflow.replace(
        '  pull_request:\n',
        '  pull_request:\n    paths:\n      - docs/**\n',
      ),
      workflow.replace(
        '  push:\n',
        '  push:\n    paths-ignore:\n      - tests/**\n',
      ),
      workflow.replace(
        'name: CI\n',
        'name: CI\ndefaults:\n  run:\n    shell: echo {0}\n',
      ),
      workflow.replace(
        '  check:\n    runs-on:',
        '  check:\n    defaults:\n      run:\n        shell: echo {0}\n    runs-on:',
      ),
      workflow.replace(
        '      - name: Install dependencies\n',
        '      - name: Install dependencies\n        shell: echo {0}\n',
      ),
      workflow.replace(
        'name: CI\n',
        'name: CI\ndefaults:\n  run:\n    working-directory: packages/app\n',
      ),
      workflow.replace(
        '  check:\n    runs-on:',
        '  check:\n    defaults:\n      run:\n        working-directory: packages/app\n    runs-on:',
      ),
      workflow.replace(
        '      - name: Install dependencies\n',
        '      - name: Install dependencies\n        working-directory: packages/app\n',
      ),
      workflow.replace('  check:\n    runs-on:', '  check:\n    needs: [prepare]\n    runs-on:'),
      workflow.replace('    runs-on: ubuntu-latest\n', ''),
      workflow.replace('  check:\n    runs-on:', '  check:\n    if: false\n    runs-on:'),
      workflow.replace('  check:\n    runs-on:', '  check:\n    continue-on-error: "false"\n    runs-on:'),
      workflow.replace('  check:\n    runs-on:', "  check:\n    continue-on-error: '${{ false }}'\n    runs-on:"),
      workflow.replace('          version: 10.34.5', '          version: 10.34.4'),
      workflow.replace('          node-version-file: .node-version', '          node-version-file: .nvmrc'),
      workflow.replace('          cache: pnpm', '          cache: npm'),
      workflow.replace('      - name: Setup pnpm', '      - name: Setup pnpm\n        if: false'),
      workflow.replace('      - name: Build native OpenNext Worker with local bindings', '      - name: Build native OpenNext Worker with local bindings\n        continue-on-error: true'),
      workflow.replace('      - name: Install dependencies', '      - name: Install dependencies\n        continue-on-error: "false"'),
      workflow.replace(
        '      - name: Install dependencies',
        "      - name: Install dependencies\n        continue-on-error: '${{ false }}'",
      ),
      workflow.replace('        run: pnpm install --frozen-lockfile', '        run: pnpm install'),
      workflow.replace('        run: pnpm install --frozen-lockfile', '        run: echo "pnpm install --frozen-lockfile"'),
      workflow.replace(
        '        run: pnpm install --frozen-lockfile',
        '        run: pnpm install --frozen-lockfile && echo skipped',
      ),
      workflow.replace('        run: pnpm run check', '        run: pnpm run lint'),
      workflow.replace('        run: pnpm run check', '        run: echo "pnpm run check"'),
      workflow.replace('        run: pnpm run check', '        run: pnpm run check && echo skipped'),
      workflow.replace(
        '        run: pnpm run check',
        '        run: |\n          exit 0\n          pnpm run check',
      ),
      workflow.replace(
        '          pnpm exec opennextjs-cloudflare build --env=dev',
        '          echo "pnpm exec opennextjs-cloudflare build --env=dev"',
      ),
      workflow.replace(
        '          pnpm exec opennextjs-cloudflare build --env=dev',
        '          pnpm exec opennextjs-cloudflare build --env=dev && echo skipped',
      ),
      workflow.replace('          test -s .open-next/worker.js', '          echo "test -s .open-next/worker.js"'),
      workflow.replace(
        '          test -s .open-next/worker.js',
        '          test -s .open-next/worker.js && echo skipped',
      ),
      workflow.replace(
        '        run: |\n          pnpm exec opennextjs-cloudflare build --env=dev',
        '        run: |\n          exit 0\n          pnpm exec opennextjs-cloudflare build --env=dev',
      ),
      workflow.replace('          test -s .open-next/worker.js\n', ''),
      workflow.replace(
        '          pnpm exec opennextjs-cloudflare build --env=dev\n          test -s .open-next/worker.js',
        '          test -s .open-next/worker.js\n          pnpm exec opennextjs-cloudflare build --env=dev',
      ),
      workflow.replace('      - name: Setup Node', '      - name: Setup Node\n        run: pnpm run check'),
      workflow
        .replace('        run: pnpm run check', '        run: pnpm run lint')
        .replace(
          'jobs:\n  check:',
          'jobs:\n  irrelevant:\n    runs-on: ubuntu-latest\n    steps:\n      - run: pnpm run check\n  check:',
        ),
    ]
    for (const fixture of negativeGraphs) {
      expect(() => parseWorkflow(fixture)).not.toThrow()
      expect(validateCiExecutionGraph(fixture)).toBe(false)
    }

    expect(() => parseWorkflow(workflow.replace('  check:\n', '  check:\n  check:\n'))).toThrow()
    expect(() => parseWorkflow('jobs: [')).toThrow()
  })

  it('separates initial publish from PR creation and later non-force pushes', () => {
    const delivery = readFileSync(deliveryPath, 'utf8')
    const initialPublishRequirements = [
      'On an unpublished authorized feature, run the matching publish guard, then one pinned `git-flow feature publish`.',
      'This first publish creates the remote topic ref.',
      'Read back the remote branch, correct `origin` upstream, and pushed immutable H before creating the actual PR',
      'Read back PR number, base, H, required check, and review state after PR creation',
      'Never invoke Git Flow publish again on this already-published branch.',
    ]
    const laterPushRequirements = [
      'For later same-Writer in-scope corrections',
      'run the matching publish guard, then use an ordinary non-force push to the verified origin upstream',
      'Then read back the existing PR, current H/base, required check, and review.',
      'Any new H invalidates old-H CI, Reviewer, receipt, and current-base evidence',
    ]
    expect(missingRequirements(delivery, initialPublishRequirements)).toEqual([])
    expect(missingRequirements(delivery, laterPushRequirements)).toEqual([])
    expect(appearsInOrder(delivery, initialPublishRequirements)).toBe(true)
    expect(appearsInOrder(delivery, laterPushRequirements)).toBe(true)

    const initialPublish = initialPublishRequirements[0]
    const laterPush = laterPushRequirements[1]
    const invalidFixtures = [
      delivery.replace(initialPublish, initialPublish.replace('one pinned', 'two pinned')),
      delivery.replace(laterPush, laterPush.replace('ordinary non-force', 'force')),
      delivery.replace('Never invoke Git Flow publish again on this already-published branch.', ''),
      delivery.replace('before creating the actual PR', 'after PR creation'),
      delivery.replace('Any new H invalidates old-H CI', 'Any new H preserves old-H CI'),
      delivery.replace(laterPush, laterPush.replace('run the matching publish guard, then ', '')),
    ]
    expect(invalidFixtures).toHaveLength(6)
    for (const fixture of invalidFixtures) {
      expect(
        missingRequirements(fixture, [...initialPublishRequirements, ...laterPushRequirements]).length,
      ).toBeGreaterThan(0)
    }

    const firstReadback = initialPublishRequirements[3]
    const outOfOrder = delivery
      .replace(initialPublish, '__INITIAL_PUBLISH__')
      .replace(firstReadback, initialPublish)
      .replace('__INITIAL_PUBLISH__', firstReadback)
    expect(appearsInOrder(outOfOrder, initialPublishRequirements)).toBe(false)
  })

  it('makes native CLI execution or its skip reason visible', () => {
    if (nativeGitFlowPath) {
      expect(nativeGitFlowVersion.trim()).toBe('2.1.0 (git-flow-next)')
    } else {
      expect(nativeGitFlowVersion).toBe('')
    }
  })

  it('rejects unsafe admission before invoking native Git Flow', () => {
    const { fixtureRoot, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', join(fixtureRoot, 'wrong-origin.git')])
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow('origin is not canonical')

      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      runGit(work, ['config', 'remote.origin.pushurl', join(fixtureRoot, 'wrong-push-origin.git')])
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'origin push URL is not canonical',
      )

      runGit(work, ['config', '--unset-all', 'remote.origin.pushurl'])
      runGit(work, [
        'config',
        '--add',
        'remote.origin.pushurl',
        'https://github.com/bemoat/web-starter-v2.git',
      ])
      runGit(work, [
        'config',
        '--add',
        'remote.origin.pushurl',
        join(fixtureRoot, 'second-wrong-push-origin.git'),
      ])
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'origin push URL is not canonical',
      )

      runGit(work, ['config', '--unset-all', 'remote.origin.pushurl'])
      writeFileSync(join(work, '.git', 'info', 'exclude'), '.next/\n.open-next/\n.wrangler/\n', {
        flag: 'a',
      })
      mkdirSync(join(work, '.next'))
      mkdirSync(join(work, '.open-next'))
      mkdirSync(join(work, '.wrangler'))
      writeFileSync(join(work, '.next', 'generated.txt'), 'preserved generated WIP\n')
      writeFileSync(join(work, '.open-next', 'generated.txt'), 'preserved generated WIP\n')
      writeFileSync(join(work, '.wrangler', 'generated.txt'), 'preserved generated WIP\n')
      expect(() => assertGitFlowAdmission('start', 'feature', work)).not.toThrow()

      writeFileSync(join(work, 'tracked.txt'), 'modified tracked content\n')
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )
      writeFileSync(join(work, 'tracked.txt'), 'fixture tracked content\n')

      writeFileSync(join(work, 'unowned-wip.txt'), 'preserve this WIP\n')
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )

      rmSync(join(work, 'unowned-wip.txt'))
      writeFileSync(join(work, '.git', 'info', 'exclude'), 'ignored-wip.txt\n', { flag: 'a' })
      writeFileSync(join(work, 'ignored-wip.txt'), 'preserve this ignored WIP\n')
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )

      rmSync(join(work, 'ignored-wip.txt'))
      runGit(work, ['switch', '-c', 'feature/4-git-flow-fixture'])
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow('feature start requires dev')
      expect(() => assertGitFlowAdmission('start', 'release', work)).toThrow('release start requires dev')
      expect(() => assertGitFlowAdmission('start', 'hotfix', work)).toThrow('hotfix start requires main')
      expect(() => assertGitFlowAdmission('publish', 'feature', work)).not.toThrow()
      expect(() => assertGitFlowAdmission('publish', 'release', work)).toThrow(
        'release publish requires a release branch',
      )
      runGit(work, ['config', 'branch.feature/4-git-flow-fixture.remote', 'other'])
      runGit(work, [
        'config',
        'branch.feature/4-git-flow-fixture.merge',
        'refs/heads/feature/4-git-flow-fixture',
      ])
      expect(() => assertGitFlowAdmission('publish', 'feature', work)).toThrow(
        'publish upstream must be origin/feature/4-git-flow-fixture',
      )
      runGit(work, ['config', '--unset-all', 'branch.feature/4-git-flow-fixture.remote'])
      runGit(work, ['config', '--unset-all', 'branch.feature/4-git-flow-fixture.merge'])
      expect(() => assertGitFlowAdmission('publish', 'feature', work)).not.toThrow()
      runGit(work, ['switch', 'dev'])
      expect(() => assertGitFlowAdmission('start', 'release', work)).not.toThrow()
      expect(() => assertGitFlowAdmission('start', 'hotfix', work)).toThrow('hotfix start requires main')
      expect(() => assertGitFlowAdmission('publish', 'feature', work)).toThrow(
        'feature publish requires a feature branch',
      )
      runGit(work, ['switch', 'main'])
      expect(() => assertGitFlowAdmission('start', 'hotfix', work)).not.toThrow()
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow('feature start requires dev')
      expect(() => assertGitFlowAdmission('start', 'release', work)).toThrow('release start requires dev')
      runGit(work, ['switch', 'dev'])

      writeFileSync(join(work, '.git', 'refs', 'heads', 'dev.lock'), '')
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow('Git lock files are present')
      rmSync(join(work, '.git', 'refs', 'heads', 'dev.lock'))

      const otherWorktree = join(fixtureRoot, 'other-worktree')
      runGit(work, ['worktree', 'add', '--detach', otherWorktree, 'main'])
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'exactly one canonical worktree is required',
      )
      runGit(work, ['worktree', 'remove', otherWorktree])

      mkdirSync(join(work, 'nested'))
      expect(() => assertGitFlowAdmission('start', 'feature', join(work, 'nested'))).toThrow(
        'cwd is not the repository root',
      )
      symlinkSync(work, join(fixtureRoot, 'repository-link'), 'dir')
      expect(() =>
        assertGitFlowAdmission('start', 'feature', join(fixtureRoot, 'repository-link')),
      ).not.toThrow()
      symlinkSync(join(work, 'nested'), join(fixtureRoot, 'nested-link'), 'dir')
      expect(() => assertGitFlowAdmission('start', 'feature', join(fixtureRoot, 'nested-link'))).toThrow(
        'cwd is not the repository root',
      )
      expect(runGit(work, ['branch', '--list', 'feature/4-wrong-ref']).trim()).toBe('')
    } finally {
      rmSync(fixtureRoot, { recursive: true, force: true })
    }
  })

  it('stops on a present index.lock and admits only after a fresh lock-free check', () => {
    const { fixtureRoot, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      const indexLock = join(work, '.git', 'index.lock')
      writeFileSync(indexLock, 'fixture lock')
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow('Git lock files are present')

      rmSync(indexLock)
      expect(() => assertGitFlowAdmission('start', 'feature', work)).not.toThrow()
    } finally {
      rmSync(fixtureRoot, { recursive: true, force: true })
    }
  })

  it('disables optional Git index refreshes during admission diagnostics', () => {
    const { fixtureRoot, work } = createFixture(false)
    const wrapperDir = join(fixtureRoot, 'git-wrapper')
    const wrapperPath = join(wrapperDir, 'git')
    const environmentLog = join(fixtureRoot, 'git-optional-locks.log')
    const realGit = execFileSync('which', ['git'], { encoding: 'utf8' }).trim()
    const originalPath = process.env.PATH
    const originalOptionalLocks = process.env.GIT_OPTIONAL_LOCKS
    const originalLog = process.env.GIT_OPTIONAL_LOCKS_LOG

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      mkdirSync(wrapperDir)
      writeFileSync(
        wrapperPath,
        `#!/bin/sh\nprintf '%s\\n' "${'${GIT_OPTIONAL_LOCKS-unset}'}" >> "${'${GIT_OPTIONAL_LOCKS_LOG}'}"\nexec "${realGit}" "$@"\n`,
      )
      chmodSync(wrapperPath, 0o755)
      process.env.PATH = `${wrapperDir}${delimiter}${originalPath ?? ''}`
      process.env.GIT_OPTIONAL_LOCKS = '1'
      process.env.GIT_OPTIONAL_LOCKS_LOG = environmentLog

      expect(() => assertGitFlowAdmission('start', 'feature', work)).not.toThrow()
      const observed = readFileSync(environmentLog, 'utf8').trim().split(/\r?\n/)
      expect(observed.length).toBeGreaterThan(0)
      expect(new Set(observed)).toEqual(new Set(['0']))
    } finally {
      if (originalPath === undefined) delete process.env.PATH
      else process.env.PATH = originalPath
      if (originalOptionalLocks === undefined) delete process.env.GIT_OPTIONAL_LOCKS
      else process.env.GIT_OPTIONAL_LOCKS = originalOptionalLocks
      if (originalLog === undefined) delete process.env.GIT_OPTIONAL_LOCKS_LOG
      else process.env.GIT_OPTIONAL_LOCKS_LOG = originalLog
      rmSync(fixtureRoot, { recursive: true, force: true })
    }
  })

  it('admits a safe exact root .env by metadata without a Founder flag', () => {
    const { fixtureRoot, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      writeFileSync(join(work, '.git', 'info', 'exclude'), '\n.env\n.env.*\n', { flag: 'a' })
      writeFileSync(join(work, '.env'), 'synthetic fixture value\n', { mode: 0o600 })

      expect(() => assertGitFlowAdmission('start', 'feature', work)).not.toThrow()
      runGit(work, ['switch', '-c', 'feature/git-flow-env-fixture'])
      expect(() => assertGitFlowAdmission('publish', 'feature', work)).not.toThrow()
    } finally {
      rmSync(fixtureRoot, { recursive: true, force: true })
    }
  })

  it('rejects unsafe root .env metadata and env variants', () => {
    const { fixtureRoot, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      writeFileSync(join(work, '.git', 'info', 'exclude'), '\n.env\n.env.*\n', { flag: 'a' })
      writeFileSync(join(work, '.env'), 'synthetic fixture value\n', { mode: 0o600 })
      expect(() => assertGitFlowAdmission('start', 'feature', work)).not.toThrow()

      chmodSync(join(work, '.env'), 0o666)
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )
      chmodSync(join(work, '.env'), 0o600)

      const hardLink = join(fixtureRoot, 'env-hard-link')
      linkSync(join(work, '.env'), hardLink)
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )
      rmSync(hardLink)

      rmSync(join(work, '.env'))
      const symlinkTarget = join(fixtureRoot, 'env-symlink-target')
      writeFileSync(symlinkTarget, 'synthetic fixture value\n', { mode: 0o600 })
      symlinkSync(symlinkTarget, join(work, '.env'))
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )

      rmSync(join(work, '.env'))
      writeFileSync(join(work, '.env.local'), 'synthetic fixture value\n', { mode: 0o600 })
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )

      rmSync(join(work, '.env.local'))
      mkdirSync(join(work, '.env'))
      writeFileSync(join(work, '.env', 'nested.local'), 'synthetic path fixture\n')
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'tracked or unowned WIP is present',
      )
    } finally {
      rmSync(fixtureRoot, { recursive: true, force: true })
    }
  })

  it('requires a protected base upstream and an exact local remote-tracking ref', () => {
    const { fixtureRoot, work } = createFixture(false)

    try {
      runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
      expect(() => assertGitFlowAdmission('start', 'release', work)).not.toThrow()

      runGit(work, ['config', 'branch.dev.remote', 'other'])
      expect(() => assertGitFlowAdmission('start', 'release', work)).toThrow(
        'release start requires origin/dev upstream',
      )
      runGit(work, ['config', 'branch.dev.remote', 'origin'])

      runGit(work, ['commit', '--allow-empty', '-m', 'fixture local dev ahead'])
      expect(() => assertGitFlowAdmission('start', 'feature', work)).toThrow(
        'feature start requires local dev to match origin/dev',
      )
    } finally {
      rmSync(fixtureRoot, { recursive: true, force: true })
    }
  })

  describe.skipIf(!hasPinnedNativeGitFlow)(
    hasPinnedNativeGitFlow
      ? 'with git-flow-next 2.1.0'
      : 'SKIPPED native CLI fixtures: set GIT_FLOW_BIN to pinned git-flow-next 2.1.0',
    () => {
      const startAndPublish = (kind: 'feature' | 'release' | 'hotfix', base: 'dev' | 'main') => {
        const { fixtureRoot, remote, work } = createFixture(true)

        try {
          runGit(work, ['remote', 'set-url', 'origin', 'https://github.com/bemoat/web-starter-v2.git'])
          runGit(work, [
            'config',
            `url.${remote}.insteadOf`,
            'https://github.com/bemoat/web-starter-v2.git',
          ])
          if (base === 'main') runGit(work, ['switch', 'main'])
          const baseSha = runGit(work, ['rev-parse', base]).trim()

          expect(() => assertGitFlowAdmission('start', kind, work)).not.toThrow()
          runGitFlow(work, [kind, 'start', '4-git-flow-fixture', '--no-fetch', '--no-worktree'])
          const branch = `${kind}/4-git-flow-fixture`
          expect(runGit(work, ['branch', '--show-current']).trim()).toBe(branch)
          expect(runGit(work, ['rev-parse', 'HEAD']).trim()).toBe(baseSha)
          runGit(work, ['commit', '--allow-empty', '-m', `fixture ${kind}`])
          expect(() => assertGitFlowAdmission('publish', kind, work)).not.toThrow()
          runGitFlow(work, [kind, 'publish'])

          expect(runGit(work, ['ls-remote', '--heads', remote, `refs/heads/${branch}`])).toContain(
            `refs/heads/${branch}`,
          )
          expect(runGit(work, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']).trim()).toBe(
            `origin/${branch}`,
          )
        } finally {
          rmSync(fixtureRoot, { recursive: true, force: true })
        }
      }

      it('starts and publishes feature from dev in a disposable repository', () => {
        startAndPublish('feature', 'dev')
      })

      it('starts and publishes release from dev in a disposable repository', () => {
        startAndPublish('release', 'dev')
      })

      it('starts and publishes hotfix from main in a disposable repository', () => {
        startAndPublish('hotfix', 'main')
      })
    },
  )
})
