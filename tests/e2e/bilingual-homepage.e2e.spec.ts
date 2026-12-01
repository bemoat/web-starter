import { expect, test, type Page } from '@playwright/test'

import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

const baseUrl = 'http://localhost:3000'
const thaiHeading = 'สวัสดีจากประเทศไทย'
const thaiIntro = 'หน้าแรกภาษาไทยที่บันทึกจากระบบจัดการเนื้อหา'
const englishHeading = 'A welcome from Thailand'
const englishIntro = 'The English homepage saved in the content editor.'

async function saveHomepageEdition(
  page: Page,
  locale: 'th' | 'en',
  heading: string,
  intro: string,
): Promise<void> {
  await page.goto(`${baseUrl}/admin/globals/homepage?locale=${locale}`)
  await expect(page.getByLabel('Heading')).toBeVisible()
  await page.getByLabel('Heading').fill(heading)
  await page.getByLabel('Intro').fill(intro)
  await page.getByRole('button', { name: /save/i }).last().click()
  await page.waitForLoadState('networkidle')
  await page.reload()
  await expect(page.getByLabel('Heading')).toHaveValue(heading)
  await expect(page.getByLabel('Intro')).toHaveValue(intro)
}

test('a CMS editor saves both homepage locales and visitors receive only eligible copy', async ({
  browser,
  request,
}) => {
  test.setTimeout(120_000)
  await seedTestUser()

  const context = await browser.newContext()
  const page = await context.newPage()

  try {
    await login({ page, user: testUser })

    await saveHomepageEdition(page, 'th', thaiHeading, thaiIntro)

    await page.goto(`${baseUrl}/th`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'th')
    await expect(page.getByRole('heading', { level: 1, name: thaiHeading })).toBeVisible()
    await expect(page.getByText(thaiIntro)).toBeVisible()
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://bilingual.internal/th',
    )

    await page.goto(`${baseUrl}/en`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('status')).toHaveText('This homepage is not available yet.')
    await expect(page.locator('body')).not.toContainText(thaiHeading)
    await expect(page.locator('body')).not.toContainText(thaiIntro)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      /noindex, nofollow/,
    )
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
    await expect(page.locator('link[rel="alternate"]')).toHaveCount(0)

    const thaiOnlySitemap = await request.get(`${baseUrl}/sitemap.xml`)
    expect(thaiOnlySitemap.ok()).toBe(true)
    const thaiOnlyXml = await thaiOnlySitemap.text()
    expect(thaiOnlyXml).toContain('<loc>https://bilingual.internal/th</loc>')
    expect(thaiOnlyXml).not.toContain('<loc>https://bilingual.internal/en</loc>')

    await page.setExtraHTTPHeaders({
      'Accept-Language': 'fr;q=1, en-GB;q=0.8, th-TH;q=0.4',
    })
    await page.goto(`${baseUrl}/`)
    await expect(page).toHaveURL(`${baseUrl}/en`)

    await context.addCookies([{ name: 'NEXT_LOCALE', value: 'th', url: baseUrl }])
    await page.goto(`${baseUrl}/`)
    await expect(page).toHaveURL(`${baseUrl}/th`)

    await context.addCookies([{ name: 'NEXT_LOCALE', value: 'invalid', url: baseUrl }])
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'fr;q=1, en;q=0, th;q=0' })
    await page.goto(`${baseUrl}/`)
    await expect(page).toHaveURL(`${baseUrl}/th`)

    await page.setExtraHTTPHeaders({ 'Accept-Language': 'th-TH;q=0.8, en-US;q=0.8' })
    await page.goto(`${baseUrl}/`)
    await expect(page).toHaveURL(`${baseUrl}/th`)

    await saveHomepageEdition(page, 'en', englishHeading, englishIntro)

    await page.goto(`${baseUrl}/en`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('heading', { level: 1, name: englishHeading })).toBeVisible()
    await expect(page.getByText(englishIntro)).toBeVisible()
    await expect(page.locator('body')).not.toContainText(thaiHeading)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      englishIntro,
    )
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /index, follow/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://bilingual.internal/en',
    )
    await expect(page.locator('link[rel="alternate"][hreflang="th"]')).toHaveAttribute(
      'href',
      'https://bilingual.internal/th',
    )
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
      'href',
      'https://bilingual.internal/en',
    )

    await page.goto(`${baseUrl}/th`)
    await expect(page.locator('html')).toHaveAttribute('lang', 'th')
    await expect(page.getByRole('heading', { level: 1, name: thaiHeading })).toBeVisible()
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
      'href',
      'https://bilingual.internal/en',
    )

    const completeSitemap = await request.get(`${baseUrl}/sitemap.xml`)
    expect(completeSitemap.ok()).toBe(true)
    const completeXml = await completeSitemap.text()
    expect(completeXml).toContain('<loc>https://bilingual.internal/th</loc>')
    expect(completeXml).toContain('<loc>https://bilingual.internal/en</loc>')

    await page.getByRole('button', { name: 'English' }).click()
    await expect(page).toHaveURL(`${baseUrl}/en`)
    await page.setExtraHTTPHeaders({ 'Accept-Language': 'th' })
    await page.goto(`${baseUrl}/`)
    await expect(page).toHaveURL(`${baseUrl}/en`)

    await page.getByRole('button', { name: 'ไทย' }).click()
    await expect(page).toHaveURL(`${baseUrl}/th`)
    await page.goto(`${baseUrl}/`)
    await expect(page).toHaveURL(`${baseUrl}/th`)

    const unknownLocale = await page.goto(`${baseUrl}/fr`)
    expect(unknownLocale?.status()).toBe(404)

    const robots = await request.get(`${baseUrl}/robots.txt`)
    expect(robots.ok()).toBe(true)
    const robotsText = await robots.text()
    expect(robotsText).toContain('Allow: /')
    expect(robotsText).toContain('Disallow: /admin')
    expect(robotsText).toContain('Disallow: /api')
    expect(robotsText).toContain('Disallow: /my-route')
    expect(robotsText).not.toContain('Sitemap:')
  } finally {
    await context.close()
    await cleanupTestUser()
  }
})
