import { MetadataRoute } from 'next'
import prisma from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://agendar.napp.pt'
  const reservedSlugs = ['admin', 'dashboard', 'auth', 'api', 'login', 'register', 'oferta-exclusiva', 'contacto', 'termos', 'privacidade', 'locais', 'parceiros', 'loja']

  let salons: Array<{ slug: string; updated_at: Date }> = []
  let leads: Array<{ slug: string; updated_at: Date }> = []

  try {
    // Busca todos os salões e leads ativos para gerar URLs dinâmicas
    ;[salons, leads] = await Promise.all([
      prisma.salon.findMany({
        where: {
          status: 'active',
          NOT: {
            slug: {
              in: reservedSlugs
            }
          }
        },
        select: {
          slug: true,
          updated_at: true,
        },
      }),
      prisma.lead.findMany({
        where: {
          status: 'active',
          NOT: {
            slug: {
              in: reservedSlugs
            }
          }
        },
        select: {
          slug: true,
          updated_at: true,
        },
      }),
    ])
  } catch (err) {
    console.warn('[sitemap] Database unavailable during build/render, falling back to static entries:', err)
  }

  const salonEntries: MetadataRoute.Sitemap = salons.map((salon) => ({
    url: `${baseUrl}/${salon.slug}`,
    lastModified: salon.updated_at,
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  const leadEntries: MetadataRoute.Sitemap = leads.map((lead) => ({
    url: `${baseUrl}/locais/${lead.slug}`,
    lastModified: lead.updated_at,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  return [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/locais`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/parceiros`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/loja`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contacto`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    ...salonEntries,
    ...leadEntries,
  ]
}
