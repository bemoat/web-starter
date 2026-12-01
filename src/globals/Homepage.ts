import { cache } from 'react'
import type { GlobalConfig } from 'payload'

import { locales, type Locale } from '@/lib/locale'

export type HomepageEdition = Readonly<{
  heading: string
  intro: string
}>

export type HomepageSnapshot = Readonly<Partial<Record<Locale, HomepageEdition>>>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function localizedText(field: unknown, locale: Locale): string | undefined {
  if (!isRecord(field)) return undefined

  const value = field[locale]
  return typeof value === 'string' && value.trim() ? value : undefined
}

function parseHomepageSnapshot(document: unknown): HomepageSnapshot {
  if (!isRecord(document)) return {}

  const editions: Partial<Record<Locale, HomepageEdition>> = {}

  for (const locale of locales) {
    const heading = localizedText(document.heading, locale)
    const intro = localizedText(document.intro, locale)

    if (heading && intro) editions[locale] = { heading, intro }
  }

  return editions
}

export const Homepage: GlobalConfig = {
  slug: 'homepage',
  access: {
    read: () => true,
    update: ({ req }) => Boolean(req.user),
  },
  fields: [
    { name: 'heading', type: 'text', localized: true, required: true },
    { name: 'intro', type: 'textarea', localized: true, required: true },
  ],
}

export const getHomepageSnapshot = cache(async (): Promise<HomepageSnapshot> => {
  const [{ default: configModule }, { getPayload }] = await Promise.all([
    import('../payload.config'),
    import('payload'),
  ])
  const payload = await getPayload({ config: await configModule })
  const document: unknown = await payload.findGlobal({
    slug: 'homepage',
    locale: 'all',
    fallbackLocale: false,
    overrideAccess: false,
    depth: 0,
    select: { heading: true, intro: true },
  })

  return parseHomepageSnapshot(document)
})
