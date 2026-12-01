import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { localeCookieName, localePath, resolveHomeLocale } from '@/lib/locale'
import { createRouteMetadata, getSeoConfig } from '@/lib/seo'

export function generateMetadata() {
  return createRouteMetadata({ path: '/', publicReady: false }, getSeoConfig())
}

export default async function HomePage() {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()])
  const locale = resolveHomeLocale({
    preference: cookieStore.get(localeCookieName)?.value,
    acceptLanguage: requestHeaders.get('accept-language'),
  })

  redirect(localePath(locale))
}
