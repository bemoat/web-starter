import { cookies, headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import type { Metadata } from 'next'

import { getHomepageSnapshot } from '@/globals/Homepage'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { isLocale, localeCookieName, localePath } from '@/lib/locale'
import { createHomepageMetadata, getSeoConfig } from '@/lib/seo'

type LocalePageProps = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: LocalePageProps): Promise<Metadata> {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  await headers()
  const homepage = await getHomepageSnapshot()

  return createHomepageMetadata(locale, homepage, getSeoConfig())
}

export default async function LocaleHomePage({ params }: LocalePageProps) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  await headers()
  const homepage = await getHomepageSnapshot()
  const edition = homepage[locale]

  async function changeLocale(data: FormData): Promise<void> {
    'use server'

    const nextLocale = data.get('locale')
    if (!isLocale(nextLocale)) redirect(localePath(locale))

    const cookieStore = await cookies()
    cookieStore.set(localeCookieName, nextLocale, {
      httpOnly: true,
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    })
    redirect(localePath(nextLocale))
  }

  return (
    <div className="home">
      <div className="content">
        <LanguageSwitcher changeLocale={changeLocale} current={locale} />
        {edition ? (
          <section aria-labelledby="homepage-heading">
            <h1 id="homepage-heading">{edition.heading}</h1>
            <p>{edition.intro}</p>
          </section>
        ) : (
          <p role="status">
            {locale === 'th' ? 'หน้านี้ยังไม่พร้อมใช้งาน' : 'This homepage is not available yet.'}
          </p>
        )}
      </div>
    </div>
  )
}
