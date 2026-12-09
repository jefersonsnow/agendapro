import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard', '/admin', '/auth', '/api',
        '/pt/dashboard', '/pt/admin', '/pt/auth', '/pt/api',
        '/en/dashboard', '/en/admin', '/en/auth', '/en/api',
        '/es/dashboard', '/es/admin', '/es/auth', '/es/api',
        '/fr/dashboard', '/fr/admin', '/fr/auth', '/fr/api',
        '/it/dashboard', '/it/admin', '/it/auth', '/it/api',
        '/de/dashboard', '/de/admin', '/de/auth', '/de/api',
      ],
    },
    sitemap: 'https://agendar.napp.pt/sitemap.xml',
  }
}
