import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  isWranglerPlaceholderId,
  scanWranglerEnvironmentIsolation,
} from '../../.agents/skills/cloudflare-safety/scripts/guard-cloudflare-env'
import { isRemoteBindingsAuthorized } from '../../src/lib/payloadBuildContext'

const currentWrangler = readFileSync('wrangler.jsonc', 'utf8')
const skillGuardPath = resolve('.agents/skills/cloudflare-safety/scripts/guard-cloudflare-env.ts')
const rootGuardPath = resolve('scripts/guard-cloudflare-env.ts')
const guardCommand = /^\s*cross-env\s+NODE_OPTIONS=(?:--no-deprecation|'--no-deprecation'|"--no-deprecation")\s+node\s+--import=tsx\/esm\s+(?:\.agents\/skills\/cloudflare-safety\/scripts\/guard-cloudflare-env\.ts|'\.agents\/skills\/cloudflare-safety\/scripts\/guard-cloudflare-env\.ts'|"\.agents\/skills\/cloudflare-safety\/scripts\/guard-cloudflare-env\.ts")\s*$/

function runConfiguredGuard(script: string, cloudflareEnv: string, remote: boolean) {
  if (!guardCommand.test(script)) throw new Error('unsupported guard command')

  const fixture = mkdtempSync(join(tmpdir(), 'cloudflare-guard-'))
  try {
    const scripts = join(fixture, '.agents/skills/cloudflare-safety/scripts')
    mkdirSync(scripts, { recursive: true })
    symlinkSync(skillGuardPath, join(scripts, 'guard-cloudflare-env.ts'))
    symlinkSync(resolve('node_modules'), join(fixture, 'node_modules'), 'dir')
    writeFileSync(join(fixture, 'wrangler.jsonc'), JSON.stringify({
      d1_databases: [{ database_id: 'production-fixture' }],
      r2_buckets: [{ bucket_name: 'production-fixture', preview_bucket_name: 'production-preview-fixture' }],
      env: { dev: {
        d1_databases: [{ database_id: 'DEV_DATABASE_ID' }],
        r2_buckets: [{ bucket_name: 'dev-fixture', preview_bucket_name: 'dev-preview-fixture' }],
      } },
    }))

    return spawnSync('/bin/sh', ['-c', script], {
      cwd: fixture,
      env: {
        NODE_ENV: 'test',
        PATH: [join(fixture, 'node_modules/.bin'), dirname(process.execPath), '/usr/bin', '/bin'].join(delimiter),
        CLOUDFLARE_ENV: cloudflareEnv,
        PAYLOAD_MIGRATE_REMOTE: String(remote),
        TMPDIR: fixture,
        TSX_DISABLE_CACHE: '1',
      },
      encoding: 'utf8',
      timeout: 10_000,
    })
  } finally {
    rmSync(fixture, { recursive: true, force: true })
  }
}

describe('Cloudflare environment safety', () => {
  it('keeps one authoritative guard in the project Skill path', () => {
    const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as {
      scripts?: { 'guard:cloudflare-env'?: string }
    }

    expect(existsSync(skillGuardPath)).toBe(true)
    expect(existsSync(rootGuardPath)).toBe(false)
    const script = packageJson.scripts?.['guard:cloudflare-env'] ?? ''
    expect(script).toMatch(guardCommand)

    const allowed = runConfiguredGuard(script, 'dev', false)
    expect(allowed.error).toBeUndefined()
    expect(allowed.status).toBe(0)
    expect(allowed.stdout).toContain('Cloudflare environment guard passed.')

    const refused = runConfiguredGuard(script, 'dev', true)
    expect(refused.error).toBeUndefined()
    expect(refused.status).toBe(1)
    expect(refused.stderr).toContain('[remote-d1-provisioned]')
  })

  it('accepts equivalent command spacing and rejects misleading or masked scripts', () => {
    const script = 'cross-env   NODE_OPTIONS="--no-deprecation" node --import=tsx/esm ".agents/skills/cloudflare-safety/scripts/guard-cloudflare-env.ts"'
    expect(guardCommand.test(script)).toBe(true)
    expect(runConfiguredGuard(script, 'dev', false).status).toBe(0)
    expect(runConfiguredGuard(script, 'dev', true).status).toBe(1)

    expect(guardCommand.test('echo .agents/skills/cloudflare-safety/scripts/guard-cloudflare-env.ts')).toBe(false)
    expect(guardCommand.test('node -e "process.exit(0)"')).toBe(false)
    expect(guardCommand.test(`${script} || true`)).toBe(false)
  })

  it('uses local bindings unless remote authorization is explicit', () => {
    expect(isRemoteBindingsAuthorized({ NODE_ENV: 'production' })).toBe(false)
    expect(isRemoteBindingsAuthorized({ NODE_ENV: 'production', PAYLOAD_MIGRATE_REMOTE: 'true' })).toBe(false)
    expect(
      isRemoteBindingsAuthorized({
        CLOUDFLARE_ENV: 'dev',
        NODE_ENV: 'production',
        PAYLOAD_MIGRATE_REMOTE: 'true',
      }),
    ).toBe(true)
  })

  it('recognizes the intentionally unprovisioned dev D1 placeholder', () => {
    expect(isWranglerPlaceholderId('DEV_DATABASE_ID')).toBe(true)
  })

  it('passes the current dev configuration for local-only use', () => {
    expect(
      scanWranglerEnvironmentIsolation(currentWrangler, {
        cloudflareEnv: 'dev',
        remoteRequested: false,
      }),
    ).toEqual([])
  })

  it('blocks remote operations without an explicit environment', () => {
    const violations = scanWranglerEnvironmentIsolation(currentWrangler, {
      cloudflareEnv: undefined,
      remoteRequested: true,
    })

    expect(violations.some((violation) => violation.rule === 'explicit-remote-environment')).toBe(true)
  })

  it('blocks remote dev operations until D1 is provisioned', () => {
    const violations = scanWranglerEnvironmentIsolation(currentWrangler, {
      cloudflareEnv: 'dev',
      remoteRequested: true,
    })

    expect(violations.some((violation) => violation.rule === 'remote-d1-provisioned')).toBe(true)
  })

  it('blocks production and unknown environments', () => {
    expect(
      scanWranglerEnvironmentIsolation(currentWrangler, { cloudflareEnv: 'production' }),
    ).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'no-production-env' })]))

    expect(
      scanWranglerEnvironmentIsolation(currentWrangler, { cloudflareEnv: 'staging' }),
    ).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'known-cloudflare-env' })]))

    expect(
      scanWranglerEnvironmentIsolation(currentWrangler, {
        cloudflareEnv: 'toString',
        remoteRequested: true,
      }),
    ).toEqual(expect.arrayContaining([expect.objectContaining({ rule: 'explicit-remote-environment' })]))
  })

  it('detects D1 and R2 collisions between top-level and dev targets', () => {
    const config = `{
      "d1_databases": [{ "database_id": "same-id" }],
      "r2_buckets": [{ "bucket_name": "same-bucket", "preview_bucket_name": "same-preview" }],
      "env": {
        "dev": {
          "d1_databases": [{ "database_id": "same-id" }],
          "r2_buckets": [{ "bucket_name": "same-bucket", "preview_bucket_name": "same-preview" }]
        }
      }
    }`

    const violations = scanWranglerEnvironmentIsolation(config, { cloudflareEnv: 'dev' })

    expect(violations.some((violation) => violation.rule === 'dev-d1-isolated')).toBe(true)
    expect(violations.some((violation) => violation.rule === 'dev-r2-isolated')).toBe(true)
  })

  it('detects identical R2 primary and preview targets', () => {
    const violations = scanWranglerEnvironmentIsolation(`{
      "r2_buckets": [{ "bucket_name": "same-bucket", "preview_bucket_name": "same-bucket" }]
    }`)

    expect(violations.some((violation) => violation.rule === 'r2-preview-isolated')).toBe(true)
  })
})
