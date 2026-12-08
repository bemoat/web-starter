import type { GlobalConfig } from 'payload'

export const SeoSettings: GlobalConfig = {
  slug: 'seo-settings',
  label: 'SEO Settings',
  fields: [
    { name: 'siteTitle', label: 'Site title', type: 'text' },
    { name: 'metaDescription', label: 'Meta description', type: 'textarea' },
  ],
}
