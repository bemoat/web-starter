import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { accessSync, constants, lstatSync, readFileSync, readSync, realpathSync, writeSync } from 'node:fs'
import { delimiter, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { RecoveryProof } from './admission'

type Operation = RecoveryProof['operation']
type Request = {
  operation: Operation
  topic: string
  manifest: string[]
  parent: string
  patch_fingerprint: string
  expected_commitment: string
  writer_ref: string
  reviewer_ref: string
  grant_ref: string
  operation_ref: string
  dispatch_ref: string
  known_consumed: string[]
  guard_blob: string
  runner_blob: string
  node_sha256: string
  git_sha256: string
  flow_sha256: string
}

const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
const blob = (bytes: Buffer) => createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function readRequest(): Request {
  const buffer = Buffer.alloc(32 * 1024 + 1)
  let size = 0
  while (size < buffer.length) {
    const count = readSync(0, buffer, size, buffer.length - size, null)
    if (!count) break
    size += count
  }
  if (!size || size === buffer.length) throw new Error('invalid request size')
  const source = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, size))
  let value: unknown
  try { value = JSON.parse(source) } catch { throw new Error('invalid request JSON') }
  if (!isRecord(value) || JSON.stringify(value) !== source.trim()) throw new Error('noncanonical request')
  const keys = ['operation', 'topic', 'manifest', 'parent', 'patch_fingerprint', 'expected_commitment',
    'writer_ref', 'reviewer_ref', 'grant_ref', 'operation_ref', 'dispatch_ref', 'known_consumed', 'guard_blob', 'runner_blob',
    'node_sha256', 'git_sha256', 'flow_sha256']
  if (Object.keys(value).length !== keys.length || keys.some((key) => !Object.hasOwn(value, key))) {
    throw new Error('unsupported request fields')
  }
  const { operation, topic, manifest, parent, patch_fingerprint, expected_commitment, writer_ref,
    reviewer_ref, grant_ref, operation_ref, dispatch_ref, known_consumed, guard_blob, runner_blob, node_sha256,
    git_sha256, flow_sha256 } = value
  if (operation !== 'START_FEATURE' && operation !== 'STAGE_COMMIT' &&
      operation !== 'PUBLISH_FEATURE' && operation !== 'PUSH_FEATURE') throw new Error('unsupported operation')
  if (typeof topic !== 'string' || typeof parent !== 'string' || typeof patch_fingerprint !== 'string' ||
      typeof expected_commitment !== 'string' || typeof writer_ref !== 'string' || typeof reviewer_ref !== 'string' ||
      typeof grant_ref !== 'string' || typeof operation_ref !== 'string' || typeof dispatch_ref !== 'string' || typeof guard_blob !== 'string' ||
      typeof runner_blob !== 'string' || typeof node_sha256 !== 'string' || typeof git_sha256 !== 'string' ||
      typeof flow_sha256 !== 'string' || !Array.isArray(manifest) || !Array.isArray(known_consumed) ||
      !manifest.every((item): item is string => typeof item === 'string') ||
      !known_consumed.every((item): item is string => typeof item === 'string') ||
      ![guard_blob, runner_blob].every((item) => /^[0-9a-f]{40}$/.test(item)) ||
      ![node_sha256, git_sha256, flow_sha256].every((item) => /^[0-9a-f]{64}$/.test(item))) {
    throw new Error('invalid request fields')
  }
  return { operation, topic, manifest, parent, patch_fingerprint, expected_commitment, writer_ref,
    reviewer_ref, grant_ref, operation_ref, dispatch_ref, known_consumed, guard_blob, runner_blob, node_sha256,
    git_sha256, flow_sha256 }
}

function executable(path: string, expected: string): string {
  const canonical = realpathSync(path)
  const before = lstatSync(canonical, { bigint: true })
  if (!before.isFile() || before.isSymbolicLink()) throw new Error('invalid executable')
  accessSync(canonical, constants.X_OK)
  const bytes = readFileSync(canonical)
  const after = lstatSync(canonical, { bigint: true })
  if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size ||
      before.mtimeNs !== after.mtimeNs || before.ctimeNs !== after.ctimeNs || hash(bytes) !== expected) {
    throw new Error('executable identity changed')
  }
  return canonical
}

function pathExecutable(name: string, expected: string): string {
  for (const directory of (process.env.PATH ?? '').split(delimiter)) {
    if (!directory || !directory.startsWith('/')) throw new Error('unsafe PATH')
    const candidate = join(directory, name)
    try { accessSync(candidate, constants.X_OK) } catch { continue }
    return executable(candidate, expected)
  }
  throw new Error('required executable not found')
}

function commandResult(executablePath: string, args: string[], cwd: string, input?: string,
  env: NodeJS.ProcessEnv = process.env): { stdout: string; stderr: string } {
  const result = spawnSync(executablePath, args, {
    cwd, env, input, encoding: 'utf8', maxBuffer: 1024 * 1024, timeout: 60_000,
    stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'],
  })
  if (result.error || result.status === null) throw new Error('dispatch completion unknown')
  if (result.status !== 0) throw new Error(`command failed with status ${result.status}`)
  return { stdout: result.stdout, stderr: result.stderr }
}

const command = (executablePath: string, args: string[], cwd: string, input?: string,
  env: NodeJS.ProcessEnv = process.env): string => commandResult(executablePath, args, cwd, input, env).stdout

async function main() {
  if (process.argv.length !== 2) throw new Error('runner accepts only a request on stdin')
  const request = readRequest()
  const script = fileURLToPath(import.meta.url)
  const directory = dirname(script)
  const guard = join(directory, 'admission.ts')
  if (realpathSync(script) !== script || realpathSync(guard) !== guard ||
      blob(readFileSync(script)) !== request.runner_blob || blob(readFileSync(guard)) !== request.guard_blob) {
    throw new Error('protected runner or Guard provenance mismatch')
  }
  const node = executable(process.execPath, request.node_sha256)
  const git = pathExecutable('git', request.git_sha256)
  const flow = pathExecutable('git-flow', request.flow_sha256)
  const admission: typeof import('./admission') = await import(new URL('./admission.ts', import.meta.url).href)
  admission.assertRecoveryGitBoundary(process.cwd())
  if (command(flow, ['version'], '/').trim() !== '2.1.0 (git-flow-next)') {
    throw new Error('unsupported Git Flow version')
  }
  const phase = request.operation === 'STAGE_COMMIT' ? 'before-stage' : 'effect'
  let proof: RecoveryProof = {
    operation: request.operation, phase, topic: request.topic, parent: request.parent,
    manifest: request.manifest, patch_fingerprint: request.patch_fingerprint,
    writer_ref: request.writer_ref, reviewer_ref: request.reviewer_ref, grant_ref: request.grant_ref,
    operation_ref: request.operation_ref, dispatch_ref: request.dispatch_ref,
    known_consumed: request.known_consumed, dispatch: 'COMMITTED',
    commitment: request.expected_commitment, observed_commitment: request.expected_commitment,
    transition_commitment: request.operation === 'STAGE_COMMIT' ? '0'.repeat(64) : 'NOT_APPLICABLE',
  }
  if (request.operation === 'STAGE_COMMIT') {
    proof.transition_commitment = admission.readRecoveryTransitionCommitment(process.cwd(), proof)
  }
  proof = admission.parseRecoveryProof(JSON.stringify(proof), request.operation)
  const observed = admission.readRecoveryCommitment(process.cwd(), proof)
  if (observed !== request.expected_commitment) throw new Error('request commitment is stale')
  proof.observed_commitment = observed
  const guardCheck = (value: RecoveryProof) => {
    if (blob(readFileSync(guard)) !== request.guard_blob || blob(readFileSync(script)) !== request.runner_blob) {
      throw new Error('protected closure changed')
    }
    command(node, [guard, 'recovery', request.operation], process.cwd(), JSON.stringify(value))
  }
  guardCheck(proof)
  if (admission.readRecoveryCommitment(process.cwd(), proof) !== observed) throw new Error('pre-state changed')
  executable(git, request.git_sha256)
  executable(flow, request.flow_sha256)
  executable(node, request.node_sha256)

  const cwd = process.cwd()
  const runGit = (args: string[]) => command(git, args, cwd).trimEnd()
  const patchEntries = request.operation === 'STAGE_COMMIT'
    ? admission.readRecoveryPatchBoundary(cwd, {
      phase: 'before-stage', branch: request.topic, parent: request.parent,
      manifest: request.manifest, fingerprint: request.patch_fingerprint,
    }).entries
    : []
  const preservedStatus = request.operation === 'STAGE_COMMIT'
    ? command(git, ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all', '--ignored'], cwd)
      .split('\0').filter((row) => row && !request.manifest.includes(row.slice(3))).sort()
    : []
  const fetchBefore = request.operation === 'PUBLISH_FEATURE' ? admission.readRecoveryFetchInventory(cwd) : null
  if (admission.readRecoveryCommitment(cwd, proof) !== observed) throw new Error('effect state changed')
  if (request.operation === 'START_FEATURE' && runGit(['branch', '--show-current']) === request.topic) {
    process.stdout.write('Recovery branch reuse verified; no effect dispatched.\n')
    return
  }
  writeSync(1, `DISPATCH_COMMITTED ${request.operation_ref}\n`)
  effectDispatched = true
  if (request.operation === 'START_FEATURE') {
    command(flow, ['feature', 'start', request.topic.slice('feature/'.length), 'dev', '--no-fetch', '--no-worktree'], cwd)
    if (runGit(['branch', '--show-current']) !== request.topic || runGit(['rev-parse', 'HEAD']) !== request.parent) {
      throw new Error('start readback mismatch')
    }
  } else if (request.operation === 'STAGE_COMMIT') {
    command(git, ['add', '--', ...request.manifest], cwd)
    proof = { ...proof, phase: 'before-commit' }
    const staged = admission.readRecoveryCommitment(cwd, proof)
    proof.commitment = staged
    proof.observed_commitment = staged
    if (admission.readRecoveryTransitionCommitment(cwd, proof) !== proof.transition_commitment) {
      throw new Error('staged transition changed outside reviewed paths')
    }
    guardCheck(proof)
    if (admission.readRecoveryCommitment(cwd, proof) !== staged) throw new Error('staged state changed')
    executable(git, request.git_sha256)
    executable(node, request.node_sha256)
    command(git, ['commit', '-m', 'Recovery: reviewed patch'], cwd)
    const head = runGit(['rev-parse', 'HEAD'])
    if (runGit(['rev-list', '--parents', '-n', '1', 'HEAD']) !== `${head} ${request.parent}` ||
        !/^[0-9a-f]{40}$/.test(head) ||
        runGit(['branch', '--show-current']) !== request.topic) throw new Error('commit readback mismatch')
    const changed = command(git, ['diff-tree', '--no-commit-id', '--name-only', '-r', '--no-renames',
      '-z', request.parent, head], cwd).split('\0').filter(Boolean).sort()
    if (JSON.stringify(changed) !== JSON.stringify([...request.manifest].sort())) {
      throw new Error('committed path set mismatch')
    }
    for (const entry of patchEntries) {
      const row = runGit(['ls-tree', 'HEAD', '--', entry.path])
      if (row !== `${entry.mode} blob ${entry.blob}\t${entry.path}`) throw new Error('committed blob mismatch')
    }
    const status = command(git, ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all',
      '--ignored'], cwd).split('\0').filter(Boolean).sort()
    if (JSON.stringify(status) !== JSON.stringify(preservedStatus)) throw new Error('post-commit WIP mismatch')
  } else {
    if (request.operation === 'PUBLISH_FEATURE') {
      const publishConfig = [
        ['remote.origin.tagOpt', '--no-tags'], ['fetch.prune', 'false'], ['fetch.pruneTags', 'false'],
        ['fetch.recurseSubmodules', 'false'], ['submodule.recurse', 'false'],
        ['fetch.writeCommitGraph', 'false'], ['maintenance.auto', 'false'], ['gc.auto', '0'],
      ]
      const publishEnv: NodeJS.ProcessEnv = { ...process.env, GIT_CONFIG_COUNT: String(publishConfig.length) }
      publishConfig.forEach(([key, value], index) => {
        publishEnv[`GIT_CONFIG_KEY_${index}`] = key
        publishEnv[`GIT_CONFIG_VALUE_${index}`] = value
      })
      const result = commandResult(flow, ['feature', 'publish', '--no-push-option'], cwd, undefined, publishEnv)
      if (result.stderr.trim()) throw new Error('Git Flow publish emitted unexpected diagnostics')
    }
    else command(git, ['push', '--no-follow-tags', '--recurse-submodules=no', 'origin',
      `HEAD:refs/heads/${request.topic}`], cwd)
    const result = runGit(['ls-remote', '--heads', 'origin', `refs/heads/${request.topic}`])
    if (result !== `${request.parent}\trefs/heads/${request.topic}` ||
        runGit(['rev-parse', 'HEAD']) !== request.parent ||
        runGit(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']) !== `origin/${request.topic}`) {
      throw new Error('remote or upstream readback mismatch')
    }
    if (fetchBefore) {
      const after = admission.readRecoveryFetchInventory(cwd)
      const expectedHeads = [...fetchBefore.heads, { ref: `refs/heads/${request.topic}`, oid: request.parent }]
        .sort((left, right) => left.ref.localeCompare(right.ref))
      const expectedTracking = new Map(fetchBefore.tracking.map((entry) => [entry.ref, entry]))
      for (const entry of expectedHeads) {
        const ref = entry.ref.replace(/^refs\/heads\//, 'refs/remotes/origin/')
        expectedTracking.set(ref, { ref, oid: entry.oid, symref: '' })
      }
      const tracking = [...expectedTracking.values()].sort((left, right) => left.ref.localeCompare(right.ref))
      const freshFetch = after.fetchHead !== null && (fetchBefore.fetchHead === null ||
        after.fetchHead.device !== fetchBefore.fetchHead.device || after.fetchHead.inode !== fetchBefore.fetchHead.inode ||
        after.fetchHead.mtime !== fetchBefore.fetchHead.mtime || after.fetchHead.ctime !== fetchBefore.fetchHead.ctime)
      if (!freshFetch || JSON.stringify(after.fetchHead?.entries) !== JSON.stringify(fetchBefore.heads) ||
          JSON.stringify(after.heads) !== JSON.stringify(expectedHeads) ||
          JSON.stringify(after.tracking) !== JSON.stringify(tracking)) {
        throw new Error('publish fetch/ref readback mismatch')
      }
    }
  }
  process.stdout.write(`RECOVERY_EFFECT_READBACK_PASS ${request.operation_ref}\n`)
}

let effectDispatched = false
main().catch((error: unknown) => {
  const reason = error instanceof Error ? error.message : 'Recovery Runner failed'
  console.error(effectDispatched ? `STOP: dispatched effect may be partial or unknown: ${reason}` : reason)
  process.exitCode = 1
})
