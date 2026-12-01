export const locales = ['th', 'en'] as const

export type Locale = (typeof locales)[number]

export const defaultLocale: Locale = 'th'
export const localeCookieName = 'NEXT_LOCALE'

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value)
}

export function localePath(locale: Locale): `/${Locale}` {
  return `/${locale}`
}

type LanguagePreference = {
  locale: Locale
  quality: number
  order: number
}

function parseLanguagePreference(value: string, order: number): LanguagePreference | undefined {
  const [rawTag, ...parameters] = value.split(';')
  const tag = rawTag.trim().toLowerCase()
  const subtags = tag.split('-')
  const language = subtags[0]

  if (!/^[a-z]{2,8}$/.test(language) || subtags.slice(1).some((part) => !/^[a-z0-9]{1,8}$/.test(part))) {
    return undefined
  }

  const locale = locales.find((supported) => supported === language)
  if (!locale) return undefined

  const qualityParameter = parameters.find((parameter) => /^\s*q\s*=/.test(parameter))
  const rawQuality = qualityParameter?.split('=')[1]?.trim()
  const validQuality = rawQuality === undefined || /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(rawQuality)

  if (!validQuality) return undefined

  const quality = rawQuality === undefined ? 1 : Number(rawQuality)
  if (quality <= 0) return undefined

  return { locale, quality, order }
}

export function resolveHomeLocale(input: {
  preference: string | undefined
  acceptLanguage: string | null
}): Locale {
  if (isLocale(input.preference)) return input.preference

  const preferences = (input.acceptLanguage ?? '')
    .split(',')
    .map(parseLanguagePreference)
    .filter((preference): preference is LanguagePreference => preference !== undefined)
    .sort((left, right) => right.quality - left.quality || left.order - right.order)

  return preferences[0]?.locale ?? defaultLocale
}
