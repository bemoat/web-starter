import React from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { isLocale } from '@/lib/locale'
import { getSeoConfig } from '@/lib/seo'
import '../../(frontend)/styles.css'

const seo = getSeoConfig()

export const metadata: Metadata = {
  ...(seo.siteUrl ? { metadataBase: seo.siteUrl } : {}),
  robots: { index: false, follow: false },
  title: { default: seo.siteName || 'Home', template: `%s | ${seo.siteName || 'Home'}` },
}

type LocaleLayoutProps = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()

  return (
    <html lang={locale}>
      <body>
        <main>{children}</main>
      </body>
    </html>
  )
}
