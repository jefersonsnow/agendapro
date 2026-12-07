import type { Metadata } from "next"
import Link from "next/link"
import { MapPin, Scissors, ChevronLeft, ChevronRight, Sparkles } from "lucide-react"
import prisma from "@/lib/prisma"
import { Button } from "@/components/ui/button"
import { routing } from "@/i18n/routing"
import { buildLocalizedAlternates, localizedPath } from "@/lib/seo"

export const dynamic = "force-dynamic"

const PAGE_SIZE = 60

interface PageProps {
  params: Promise<{ locale: string }> | { locale: string }
  searchParams:
    | Promise<{ page?: string; city?: string }>
    | { page?: string; city?: string }
}

function buildDirectoryUrl(locale: string, page: number, city: string): string {
  const base = localizedPath("/locais", locale)
  const qs = new URLSearchParams()
  if (city) qs.set("city", city)
  if (page > 1) qs.set("page", String(page))
  const query = qs.toString()
  return query ? `${base}?${query}` : base
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await Promise.resolve(params)
  const resolvedSearch = await Promise.resolve(searchParams)
  const locale = resolvedParams?.locale || routing.defaultLocale
  const city = (resolvedSearch?.city || "").trim()
  const rawPage = Number.parseInt(resolvedSearch?.page || "1", 10)
  const page = Number.isFinite(rawPage) && rawPage > 1 ? rawPage : 1

  const titlePrefix = city
    ? `Salões e Barbearias em ${city}`
    : "Diretório de Salões e Barbearias em Portugal"
  const title =
    page > 1
      ? `${titlePrefix} - Página ${page} | AgendarPro`
      : `${titlePrefix} | AgendarPro`

  const description = city
    ? `Encontre salões de beleza, cabeleireiros e barbearias em ${city}. Consulte moradas, contactos e perfis verificados no AgendarPro.`
    : "Explore o diretório completo de salões de beleza, cabeleireiros, estética e barbearias em Portugal no AgendarPro."

  if (!city && page === 1) {
    return {
      title,
      description,
      alternates: buildLocalizedAlternates("/locais", locale),
    }
  }

  return {
    title,
    description,
    alternates: {
      canonical: buildDirectoryUrl(locale, page, city),
    },
  }
}

export default async function LocaisDirectoryPage({
  params,
  searchParams,
}: PageProps) {
  const resolvedParams = await Promise.resolve(params)
  const resolvedSearch = await Promise.resolve(searchParams)
  const locale = resolvedParams?.locale || routing.defaultLocale

  const parsedPage = Number.parseInt(resolvedSearch?.page || "1", 10)
  const rawPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const activeCity = (resolvedSearch?.city || "").trim()

  const baseWhere = {
    status: "active",
  }

  const activeWhere = activeCity
    ? {
        ...baseWhere,
        city: {
          equals: activeCity,
          mode: "insensitive" as const,
        },
      }
    : baseWhere

  const [totalCount, cityGroups] = await Promise.all([
    prisma.lead.count({ where: activeWhere }).catch(() => 0),
    prisma.lead
      .groupBy({
        by: ["city"],
        where: {
          ...baseWhere,
          city: { not: null },
        },
        _count: { city: true },
        orderBy: {
          _count: { city: "desc" },
        },
        take: 40,
      })
      .catch(() => []),
  ])

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const currentPage = Math.min(rawPage, totalPages)

  const leads = await prisma.lead
    .findMany({
      where: activeWhere,
      select: {
        id: true,
        name: true,
        slug: true,
        city: true,
        address: true,
        category: true,
      },
      orderBy: [{ updated_at: "desc" }, { id: "asc" }],
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    })
    .catch(() => [])

  const cities = cityGroups.flatMap((g) =>
    g.city && g.city.trim()
      ? [{ city: g.city.trim(), count: g._count.city }]
      : [],
  )

  const homeHref = localizedPath("/", locale)
  const directoryHref = localizedPath("/locais", locale)

  const pageNumbers: Array<number | "ellipsis"> = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pageNumbers.push(i)
  } else {
    pageNumbers.push(1)
    if (currentPage > 3) pageNumbers.push("ellipsis")
    const start = Math.max(2, currentPage - 1)
    const end = Math.min(totalPages - 1, currentPage + 1)
    for (let i = start; i <= end; i++) pageNumbers.push(i)
    if (currentPage < totalPages - 2) pageNumbers.push("ellipsis")
    pageNumbers.push(totalPages)
  }

  return (
    <div className="theme-magenta min-h-screen bg-background text-foreground selection:bg-primary/30">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/60 backdrop-blur-xl">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href={homeHref} className="flex items-center gap-2 group">
            <div className="h-9 w-9 rounded-lg overflow-hidden shadow-lg transition-transform group-hover:scale-105">
              <img
                src="/favicon.png"
                alt="AgendarPro"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="font-bold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70 uppercase">
              AgendarPro
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
            <Link
              href={`${homeHref}#planos`}
              className="text-sm font-black uppercase tracking-[0.2em] text-primary hover:opacity-70 transition-opacity"
            >
              Planos
            </Link>
            <Link
              href={localizedPath("/parceiros", locale)}
              className="text-sm font-black uppercase tracking-[0.2em] text-primary hover:opacity-70 transition-opacity"
            >
              Parceiros
            </Link>
            <Link
              href={localizedPath("/loja", locale)}
              className="text-sm font-black uppercase tracking-[0.2em] text-primary hover:opacity-70 transition-opacity"
            >
              Loja
            </Link>
            <Link
              href={localizedPath("/contacto", locale)}
              className="text-sm font-black uppercase tracking-[0.2em] text-primary hover:opacity-70 transition-opacity"
            >
              Contacto
            </Link>
          </nav>
          <Button variant="ghost" asChild className="rounded-xl text-xs font-bold uppercase tracking-wider">
            <Link href={homeHref}>Início</Link>
          </Button>
        </div>
      </header>

      <main className="relative pt-10 pb-24">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/5 via-background to-background" />

        <div className="container mx-auto px-4 max-w-6xl">
          <nav className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground mb-6">
            <Link href={homeHref} className="hover:text-primary transition-colors">
              Início
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <Link href={directoryHref} className="hover:text-primary transition-colors">
              Diretório de Salões
            </Link>
            {activeCity ? (
              <>
                <ChevronRight className="h-3 w-3 shrink-0" />
                <span className="text-primary">{activeCity}</span>
              </>
            ) : null}
          </nav>

          <div className="mb-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-black uppercase tracking-widest">
              <Sparkles className="h-3.5 w-3.5" />
              Diretório Nacional
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight">
              {activeCity
                ? `Salões e Barbearias em ${activeCity}`
                : "Salões, Barbearias e Estética em Portugal"}
            </h1>
            <p className="text-muted-foreground text-base md:text-lg max-w-2xl">
              {totalCount > 0
                ? `${totalCount} estabelecimentos registados${activeCity ? ` em ${activeCity}` : ""} — página ${currentPage} de ${totalPages}.`
                : "Explore estabelecimentos de beleza e bem-estar registados no AgendarPro."}
            </p>
          </div>

          {cities.length > 0 && (
            <section aria-label="Filtrar por cidade" className="mb-10">
              <div className="flex flex-wrap gap-2">
                <Link
                  href={directoryHref}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                    !activeCity
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border/60 hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  Todas as cidades
                </Link>
                {cities.map((c) => {
                  const isActive =
                    activeCity.toLowerCase() === c.city.toLowerCase()
                  return (
                    <Link
                      key={c.city}
                      href={buildDirectoryUrl(locale, 1, c.city)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                        isActive
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card text-muted-foreground border-border/60 hover:border-primary/40 hover:text-foreground"
                      }`}
                    >
                      {c.city} ({c.count})
                    </Link>
                  )
                })}
              </div>
            </section>
          )}

          {leads.length === 0 ? (
            <div className="rounded-3xl border bg-card p-12 text-center space-y-4">
              <Scissors className="h-10 w-10 text-muted-foreground mx-auto" />
              <h2 className="text-xl font-bold">Nenhum estabelecimento encontrado</h2>
              <p className="text-sm text-muted-foreground">
                Experimente limpar o filtro de cidade ou voltar à listagem completa.
              </p>
              <Button asChild className="rounded-xl">
                <Link href={directoryHref}>Ver todos os locais</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {leads.map((lead) => (
                <Link
                  key={lead.id}
                  href={localizedPath(`/locais/${lead.slug}`, locale)}
                  className="group rounded-2xl border border-border/60 bg-card p-5 hover:border-primary/50 hover:shadow-lg transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black uppercase tracking-widest text-primary">
                        {lead.category || "Salão & Beleza"}
                      </span>
                      {lead.city ? (
                        <span className="text-xs font-medium text-muted-foreground truncate">
                          {lead.city}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="text-lg font-bold tracking-tight group-hover:text-primary transition-colors line-clamp-2">
                      {lead.name}
                    </h2>
                    {lead.address ? (
                      <p className="text-xs text-muted-foreground flex items-start gap-1.5 line-clamp-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/70" />
                        <span>{lead.address}</span>
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center text-xs font-bold text-primary pt-2 border-t border-border/40">
                    Ver contactos e detalhes
                    <ChevronRight className="h-3.5 w-3.5 ml-1 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <nav
              aria-label="Paginação do diretório"
              className="mt-12 flex flex-wrap items-center justify-center gap-2"
            >
              {currentPage > 1 ? (
                <Button variant="outline" size="sm" asChild className="rounded-xl">
                  <Link href={buildDirectoryUrl(locale, currentPage - 1, activeCity)}>
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Anterior
                  </Link>
                </Button>
              ) : null}

              {pageNumbers.map((item, idx) =>
                item === "ellipsis" ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-2 text-sm text-muted-foreground"
                  >
                    ...
                  </span>
                ) : (
                  <Button
                    key={item}
                    variant={item === currentPage ? "default" : "outline"}
                    size="sm"
                    asChild
                    className="rounded-xl min-w-[2.25rem]"
                  >
                    <Link href={buildDirectoryUrl(locale, item, activeCity)}>
                      {item}
                    </Link>
                  </Button>
                ),
              )}

              {currentPage < totalPages ? (
                <Button variant="outline" size="sm" asChild className="rounded-xl">
                  <Link href={buildDirectoryUrl(locale, currentPage + 1, activeCity)}>
                    Seguinte
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Link>
                </Button>
              ) : null}
            </nav>
          )}
        </div>
      </main>
    </div>
  )
}
