import { defineConfig, devices } from '@playwright/test'

const persistencePath = process.env.BEMOAT_TEST_WRANGLER_PERSIST ?? '.wrangler-test/e2e'
const artifactRoot = process.env.BEMOAT_TEST_ARTIFACT_ROOT

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
import 'dotenv/config'

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests/e2e',
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: artifactRoot
    ? [['html', { outputFolder: `${artifactRoot}/playwright-report`, open: 'never' }]]
    : 'html',
  ...(artifactRoot ? { outputDir: `${artifactRoot}/test-results` } : {}),
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    // baseURL: 'http://localhost:3000',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
  ],
  webServer: {
    command:
      `cross-env CLOUDFLARE_ENV=dev PAYLOAD_MIGRATE_REMOTE=false PAYLOAD_SECRET=local-test-placeholder BEMOAT_TEST_WRANGLER_PERSIST=${persistencePath} SEO_INDEXING_ENABLED=true SITE_URL=https://bilingual.internal pnpm dev`,
    reuseExistingServer: false,
    url: 'http://localhost:3000',
  },
})
