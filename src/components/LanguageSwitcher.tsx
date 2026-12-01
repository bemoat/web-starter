import { locales, type Locale } from '@/lib/locale'

type LanguageSwitcherProps = {
  current: Locale
  changeLocale: (data: FormData) => Promise<void>
}

const labels: Record<Locale, string> = {
  th: 'ไทย',
  en: 'English',
}

export function LanguageSwitcher({ current, changeLocale }: LanguageSwitcherProps) {
  return (
    <nav aria-label={current === 'th' ? 'ภาษา' : 'Language'}>
      {locales.map((locale) => (
        <form action={changeLocale} key={locale}>
          <input name="locale" type="hidden" value={locale} />
          <button aria-current={current === locale ? 'page' : undefined} type="submit">
            {labels[locale]}
          </button>
        </form>
      ))}
    </nav>
  )
}
