import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'

import { getHomepageSnapshot } from '@/globals/Homepage'
import { createHomepageSitemap, getSeoConfig } from '@/lib/seo'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const seo = getSeoConfig()
  if (!seo.indexingEnabled) return []

  await headers()
  const homepage = await getHomepageSnapshot()
  return createHomepageSitemap(homepage, seo)
}
