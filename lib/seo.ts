import { routing } from '@/i18n/routing'

export const SITE_URL = 'https://agendar.napp.pt'

export function localizedPath(pathname: string, locale: string): string {
  const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`
  const cleanPath = normalized.length > 1 ? normalized.replace(/\/+$/, '') : '/'

  if (locale === routing.defaultLocale) {
    return cleanPath
  }

  return cleanPath === '/' ? `/${locale}` : `/${locale}${cleanPath}`
}

export function buildLocalizedAlternates(pathname: string, locale: string) {
  const languages = Object.fromEntries(
    routing.locales.map((loc) => [loc, localizedPath(pathname, loc)]),
  )

  return {
    canonical: localizedPath(pathname, locale),
    languages: {
      ...languages,
      'x-default': localizedPath(pathname, routing.defaultLocale),
    },
  }
}
