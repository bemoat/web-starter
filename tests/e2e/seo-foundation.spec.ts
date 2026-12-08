import { expect, test } from '@playwright/test'
import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

test('serves fail-closed homepage metadata and truthful discovery routes', async ({
  page,
  request,
}) => {
  await page.route('https://raw.githubusercontent.com/**', (route) => route.abort())
  const homepage = await page.goto('http://localhost:3000/')

  expect(homepage?.ok()).toBe(true)
  const expectedTitle = process.env.SITE_NAME ? `Home | ${process.env.SITE_NAME}` : 'Home'
  const expectedDescription =
    process.env.SITE_DESCRIPTION || 'A blank template using Payload in a Next.js app.'
  await expect(page).toHaveTitle(expectedTitle)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    expectedDescription,
  )
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex, nofollow/)
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
  await expect(page.locator('meta[property^="og:"]')).toHaveCount(0)
  await expect(page.locator('meta[name^="twitter:"]')).toHaveCount(0)
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0)

  const robotsResponse = await request.get('http://localhost:3000/robots.txt')
  expect(robotsResponse.ok()).toBe(true)
  expect(robotsResponse.headers()['content-type']).toContain('text/plain')
  const robotsText = await robotsResponse.text()
  expect(robotsText).toContain('User-Agent: *')
  expect(robotsText).toContain('Allow: /')
  expect(robotsText).toContain('Disallow: /admin')
  expect(robotsText).toContain('Disallow: /admin/')
  expect(robotsText).toContain('Disallow: /api')
  expect(robotsText).toContain('Disallow: /api/')
  expect(robotsText).not.toContain('Sitemap:')

  const sitemapResponse = await request.get('http://localhost:3000/sitemap.xml')
  expect(sitemapResponse.ok()).toBe(true)
  expect(sitemapResponse.headers()['content-type']).toContain('xml')
  const sitemapXml = await sitemapResponse.text()
  expect(sitemapXml).toContain('<urlset')
  expect(sitemapXml).not.toContain('<url>')
  expect(sitemapXml).not.toContain('<loc>')
})

test('persists Admin SEO settings and applies them to homepage metadata', async ({
  browser,
  page,
  request,
}) => {
  const admin = { ...testUser, email: 'seo-admin@payloadcms.com' }
  await seedTestUser(admin)
  const homepage = await browser.newPage()
  try {
    const origin = 'http://localhost:3000'
    const settingsUrl = origin + '/api/globals/seo-settings'
    await homepage.route('https://raw.githubusercontent.com/**', (route) => route.abort())
    await login({ page, user: admin })
    await page.getByRole('link', { name: 'Edit SEO Settings', exact: true }).click()

    const siteTitle = page.getByLabel('Site title', { exact: true })
    const metaDescription = page.getByLabel('Meta description', { exact: true })
    const title = 'A title saved in Payload'
    const description = 'A description saved in Payload.'
    const save = async () => {
      const response = page.waitForResponse(
        (response) =>
          response.url().split('?')[0] === settingsUrl && response.request().method() === 'POST',
      )
      await page.getByRole('button', { name: 'Save', exact: true }).click()
      expect((await response).ok()).toBe(true)
    }

    await siteTitle.fill(title)
    await metaDescription.fill(description)
    await save()
    await page.reload()
    await expect(siteTitle).toHaveValue(title)
    await expect(metaDescription).toHaveValue(description)

    const anonymousUpdate = await request.post(settingsUrl, {
      data: { siteTitle: 'Anonymous edit' },
    })
    expect(anonymousUpdate.status()).toBe(403)

    await homepage.goto(origin)
    const descriptionTag = homepage.locator('meta[name="description"]')
    await expect(homepage).toHaveTitle(title)
    await expect(descriptionTag).toHaveAttribute('content', description)
    await expect(homepage.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    )
    await expect(
      homepage.locator(
        'link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"], script[type="application/ld+json"]',
      ),
    ).toHaveCount(0)

    await siteTitle.fill('   ')
    await save()
    await homepage.reload()
    const siteName = process.env.SITE_NAME?.trim()
    await expect(homepage).toHaveTitle(siteName ? `Home | ${siteName}` : 'Home')
    await expect(descriptionTag).toHaveAttribute('content', description)

    await metaDescription.fill('')
    await save()
    await homepage.reload()
    await expect(descriptionTag).toHaveAttribute(
      'content',
      process.env.SITE_DESCRIPTION?.trim() || 'A blank template using Payload in a Next.js app.',
    )
  } finally {
    await homepage.close()
    await cleanupTestUser(admin)
  }
})
