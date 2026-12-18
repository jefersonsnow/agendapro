"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getGlobalConfig, updateGlobalConfig } from "@/lib/actions/admin"
import {
  importLeadsFromCsv,
  getLeadsStats,
  getCompetitorFilters,
  addCompetitorFilter,
  deleteCompetitorFilter,
} from "@/lib/actions/admin-leads"
import {
  Save,
  Loader2,
  CreditCard,
  Smartphone,
  Sparkles,
  Search,
  Database,
  Mail,
  ShieldCheck,
  Copy,
  Check,
  Plus,
  Trash2,
  Upload,
  FileSpreadsheet,
  MessageCircle,
  Globe,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react"
import { toast } from "sonner"

function safeParse(val: any, fallback: any = {}) {
  if (!val) return fallback
  if (typeof val === "object") return val
  try {
    return JSON.parse(val)
  } catch {
    return fallback
  }
}

export default function CentralCore() {
  const params = useParams()
  const locale = (params?.locale as string) || "pt"

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [copiedWebhook, setCopiedWebhook] = useState(false)

  // Preservar estrutura completa de landing_page para não perder campos existentes
  const [rawLanding, setRawLanding] = useState<any>({})

  // 1. Planos & MB Way & Promoção
  const [monthlyPrice, setMonthlyPrice] = useState(19.9)
  const [founderPrice, setFounderPrice] = useState(14.9)
  const [trialDays, setTrialDays] = useState(14)
  const [mbwayOffers, setMbwayOffers] = useState({
    enabled: true,
    mbway_phone: "351910664744",
    setup_enabled: true,
    setup_price: 19.99,
    setup_title: "Setup Expresso em 24h",
    setup_desc: "Configuramos tudo por si + 1.º mês incluído",
    annual_enabled: true,
    annual_price: 149,
    annual_title: "Plano Anual MB Way",
    annual_desc: "12 meses completos com desconto exclusivo",
  })
  const [promoEnabled, setPromoEnabled] = useState(false)
  const [promoText, setPromoText] = useState("")

  // 2. Stripe
  const [stripeConfig, setStripeConfig] = useState({
    publishableKey: "",
    secretKey: "",
    webhookSecret: "",
    productMinimoId: "",
    productBasicId: "",
    productPremiumId: "",
  })

  // 3. SEO & Suporte
  const [supportWhatsapp, setSupportWhatsapp] = useState("")
  const [seoConfig, setSeoConfig] = useState({
    metaTitle: "",
    metaDescription: "",
    metaKeywords: "",
    fbPixelId: "",
    googleAnalyticsId: "",
    ogImageUrl: "",
  })

  // 4. E-mail de Boas-vindas & Página de Vendas
  const [welcomeEmail, setWelcomeEmail] = useState({
    enableExtraContent: false,
    extraHtmlContent: "",
  })
  const [salesPageConfig, setSalesPageConfig] = useState<any>({})

  // 5. Leads & Filtros de Concorrentes
  const [leadsStats, setLeadsStats] = useState<any>(null)
  const [competitors, setCompetitors] = useState<{ id: string; domain: string }[]>([])
  const [newDomain, setNewDomain] = useState("")
  const [addingDomain, setAddingDomain] = useState(false)
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [importingCsv, setImportingCsv] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)

  useEffect(() => {
    async function loadAll() {
      try {
        const [cfg, stats, filters] = await Promise.all([
          getGlobalConfig(),
          getLeadsStats().catch(() => null),
          getCompetitorFilters().catch(() => []),
        ])

        const lp = safeParse(cfg?.landing_page, {})
        setRawLanding(lp)
        setMonthlyPrice(Number(lp?.plans?.premium?.price ?? lp?.monthly_price ?? 19.9))
        setFounderPrice(Number(lp?.founder_price ?? 14.9))
        setMbwayOffers((prev) => ({ ...prev, ...(lp?.mbway_offers || {}) }))

        const promo = safeParse(cfg?.promotion_config, {})
        setPromoEnabled(Boolean(promo.enabled))
        setPromoText(promo.promo_text || "")
        setTrialDays(Number(promo.trial_days ?? 14))

        const st = safeParse(cfg?.stripe_configs, {})
        setStripeConfig((prev) => ({ ...prev, ...st }))

        const sup = safeParse(cfg?.support_config, {})
        setSupportWhatsapp(sup.whatsappNumber || "")

        const seo = safeParse(cfg?.seo_config, {})
        setSeoConfig((prev) => ({ ...prev, ...seo }))

        const we = safeParse(cfg?.welcome_email_config, {})
        setWelcomeEmail({
          enableExtraContent: Boolean(we.enableExtraContent),
          extraHtmlContent: we.extraHtmlContent || "",
        })

        setSalesPageConfig(safeParse(cfg?.sales_page_config, {}))
        setLeadsStats(stats)
        setCompetitors(Array.isArray(filters) ? filters : [])
      } catch (err) {
        console.error(err)
        toast.error("Erro ao carregar configurações do Central Core.")
      } finally {
        setLoading(false)
      }
    }
    loadAll()
  }, [])

  async function handleSaveAll() {
    setSaving(true)
    try {
      const mergedLanding = {
        ...rawLanding,
        monthly_price: monthlyPrice,
        founder_price: founderPrice,
        mbway_offers: mbwayOffers,
        plans: {
          ...(rawLanding?.plans || {}),
          premium: {
            ...(rawLanding?.plans?.premium || {}),
            price: monthlyPrice,
          },
        },
      }

      await updateGlobalConfig({
        landing_page: mergedLanding,
        stripe_configs: stripeConfig,
        support_config: { whatsappNumber: supportWhatsapp.replace(/\s+/g, "") },
        promotion_config: {
          enabled: promoEnabled,
          promo_text: promoText,
          trial_days: trialDays,
        },
        seo_config: seoConfig,
        welcome_email_config: welcomeEmail,
        sales_page_config: salesPageConfig,
      })

      setRawLanding(mergedLanding)
      toast.success("Todas as configurações do Central Core foram gravadas!")
    } catch (err: any) {
      toast.error(err?.message || "Erro ao gravar alterações.")
    } finally {
      setSaving(false)
    }
  }

  async function handleAddCompetitor(e: React.FormEvent) {
    e.preventDefault()
    const clean = newDomain.trim().toLowerCase()
    if (!clean) return
    setAddingDomain(true)
    try {
      const res: any = await addCompetitorFilter(clean)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Filtro "${clean}" adicionado!`)
        setNewDomain("")
        const updated = await getCompetitorFilters().catch(() => [])
        setCompetitors(Array.isArray(updated) ? updated : [])
      }
    } catch (err: any) {
      toast.error(err?.message || "Erro ao adicionar filtro.")
    } finally {
      setAddingDomain(false)
    }
  }

  async function handleDeleteCompetitor(id: string, domain: string) {
    try {
      await deleteCompetitorFilter(id)
      setCompetitors((prev) => prev.filter((c) => c.id !== id))
      toast.success(`Filtro "${domain}" removido.`)
    } catch (err: any) {
      toast.error(err?.message || "Erro ao remover filtro.")
    }
  }

  async function handleCsvUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!csvFile) return
    setImportingCsv(true)
    setImportResult(null)
    try {
      const text = await csvFile.text()
      const res = await importLeadsFromCsv(text)
      setImportResult(res)
      toast.success("CSV de leads importado com sucesso!")
      const stats = await getLeadsStats().catch(() => null)
      if (stats) setLeadsStats(stats)
    } catch (err: any) {
      toast.error(err?.message || "Erro ao importar CSV.")
    } finally {
      setImportingCsv(false)
    }
  }

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhooks/stripe`
      : "https://agendar.napp.pt/api/webhooks/stripe"

  const copyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl)
      setCopiedWebhook(true)
      toast.success("URL do Webhook copiada!")
      setTimeout(() => setCopiedWebhook(false), 2000)
    } catch {}
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[55vh] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm font-semibold text-muted-foreground">A carregar Central Core...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header fixo de comando */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-black tracking-tight uppercase italic">
              Central <span className="text-primary">Core</span>
            </h1>
            <Badge variant="outline" className="font-bold text-[10px] uppercase tracking-widest border-emerald-500/40 text-emerald-600 bg-emerald-500/5">
              AgendarPro SaaS
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Controlo unificado de planos, MB Way, Stripe, leads, SEO, e-mails e infraestrutura.
          </p>
        </div>

        <Button
          onClick={handleSaveAll}
          disabled={saving}
          className="h-12 px-7 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/20 shrink-0"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
          {saving ? "A gravar..." : "Gravar Todas as Alterações"}
        </Button>
      </div>

      {/* KPIs rápidos do ecossistema */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="rounded-2xl">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Plano Único</p>
              <p className="text-xl font-black mt-0.5">{monthlyPrice.toFixed(2).replace(".", ",")}€/mês</p>
              <p className="text-[11px] text-muted-foreground">Fundador: {founderPrice.toFixed(2).replace(".", ",")}€</p>
            </div>
            <CreditCard className="h-7 w-7 text-primary/70" />
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Ofertas MB Way</p>
              <p className="text-xl font-black mt-0.5">{mbwayOffers.enabled ? "Ativas" : "Desativadas"}</p>
              <p className="text-[11px] text-muted-foreground">Setup {mbwayOffers.setup_price}€ · Anual {mbwayOffers.annual_price}€</p>
            </div>
            <Smartphone className="h-7 w-7 text-emerald-600/80" />
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Base de Leads</p>
              <p className="text-xl font-black mt-0.5">{leadsStats?.total ?? "—"}</p>
              <p className="text-[11px] text-muted-foreground">Reivindicados: {leadsStats?.claimed ?? 0}</p>
            </div>
            <Database className="h-7 w-7 text-blue-600/80" />
          </CardContent>
        </Card>
        <Card className="rounded-2xl">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Filtros Concorrentes</p>
              <p className="text-xl font-black mt-0.5">{competitors.length}</p>
              <p className="text-[11px] text-muted-foreground">Domínios bloqueados</p>
            </div>
            <ShieldCheck className="h-7 w-7 text-amber-600/80" />
          </CardContent>
        </Card>
      </div>

      {/* 6 Abas Organizadas */}
      <Tabs defaultValue="planos" className="w-full space-y-6">
        <TabsList className="bg-muted/60 p-1.5 rounded-2xl h-auto flex flex-wrap gap-1 border">
          <TabsTrigger value="planos" className="rounded-xl px-4 py-2.5 font-bold text-xs uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="h-4 w-4" /> Planos & MB Way
          </TabsTrigger>
          <TabsTrigger value="stripe" className="rounded-xl px-4 py-2.5 font-bold text-xs uppercase tracking-wider flex items-center gap-2">
            <CreditCard className="h-4 w-4" /> Stripe
          </TabsTrigger>
          <TabsTrigger value="leads" className="rounded-xl px-4 py-2.5 font-bold text-xs uppercase tracking-wider flex items-center gap-2">
            <Database className="h-4 w-4" /> Leads & Concorrentes
          </TabsTrigger>
          <TabsTrigger value="seo" className="rounded-xl px-4 py-2.5 font-bold text-xs uppercase tracking-wider flex items-center gap-2">
            <Search className="h-4 w-4" /> SEO & Suporte
          </TabsTrigger>
          <TabsTrigger value="emails" className="rounded-xl px-4 py-2.5 font-bold text-xs uppercase tracking-wider flex items-center gap-2">
            <Mail className="h-4 w-4" /> E-mails
          </TabsTrigger>
          <TabsTrigger value="infra" className="rounded-xl px-4 py-2.5 font-bold text-xs uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" /> Infraestrutura
          </TabsTrigger>
        </TabsList>

        {/* ABA 1: PLANOS, MB WAY & PROMOÇÃO */}
        <TabsContent value="planos" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" /> Plano Único & Período de Teste
                </CardTitle>
                <CardDescription>Valores exibidos na página inicial e no painel dos clientes.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>Preço Mensal (€)</Label>
                    <Input
                      type="number"
                      step="0.10"
                      value={monthlyPrice}
                      onChange={(e) => setMonthlyPrice(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Preço Fundador (€)</Label>
                    <Input
                      type="number"
                      step="0.10"
                      value={founderPrice}
                      onChange={(e) => setFounderPrice(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Dias de Teste Grátis</Label>
                    <Input
                      type="number"
                      min={1}
                      max={90}
                      value={trialDays}
                      onChange={(e) => setTrialDays(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="font-bold">Banner Promocional Global</Label>
                      <p className="text-xs text-muted-foreground">Exibe faixa de destaque promocional no site.</p>
                    </div>
                    <Switch checked={promoEnabled} onCheckedChange={setPromoEnabled} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Texto da Promoção</Label>
                    <Input
                      value={promoText}
                      onChange={(e) => setPromoText(e.target.value)}
                      placeholder="Ex.: Oferta Fundadores: 14,90€/mês vitalício com cupão FUNDADOR"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Smartphone className="h-5 w-5 text-emerald-600" /> Ofertas Diretas MB Way
                    </CardTitle>
                    <CardDescription>Setup Expresso 24h e Plano Anual exibidos no site e no painel do cliente.</CardDescription>
                  </div>
                  <Switch
                    checked={mbwayOffers.enabled}
                    onCheckedChange={(v) => setMbwayOffers({ ...mbwayOffers, enabled: v })}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Número WhatsApp / MB Way (com indicativo, ex.: 351910664744)</Label>
                  <Input
                    value={mbwayOffers.mbway_phone}
                    onChange={(e) => setMbwayOffers({ ...mbwayOffers, mbway_phone: e.target.value.replace(/\D/g, "") })}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t">
                  <div className="space-y-2.5 p-3 rounded-xl bg-muted/40 border">
                    <div className="flex items-center justify-between">
                      <Label className="font-bold text-xs uppercase">Setup Expresso 24h</Label>
                      <Switch
                        checked={mbwayOffers.setup_enabled}
                        onCheckedChange={(v) => setMbwayOffers({ ...mbwayOffers, setup_enabled: v })}
                      />
                    </div>
                    <Input
                      type="number"
                      step="0.01"
                      value={mbwayOffers.setup_price}
                      onChange={(e) => setMbwayOffers({ ...mbwayOffers, setup_price: Number(e.target.value) })}
                      placeholder="19.99"
                    />
                    <Input
                      value={mbwayOffers.setup_title}
                      onChange={(e) => setMbwayOffers({ ...mbwayOffers, setup_title: e.target.value })}
                      placeholder="Título"
                    />
                    <Input
                      value={mbwayOffers.setup_desc}
                      onChange={(e) => setMbwayOffers({ ...mbwayOffers, setup_desc: e.target.value })}
                      placeholder="Descrição curta"
                    />
                  </div>

                  <div className="space-y-2.5 p-3 rounded-xl bg-muted/40 border">
                    <div className="flex items-center justify-between">
                      <Label className="font-bold text-xs uppercase">Plano Anual MB Way</Label>
                      <Switch
                        checked={mbwayOffers.annual_enabled}
                        onCheckedChange={(v) => setMbwayOffers({ ...mbwayOffers, annual_enabled: v })}
                      />
                    </div>
                    <Input
                      type="number"
                      step="1"
                      value={mbwayOffers.annual_price}
                      onChange={(e) => setMbwayOffers({ ...mbwayOffers, annual_price: Number(e.target.value) })}
                      placeholder="149"
                    />
                    <Input
                      value={mbwayOffers.annual_title}
                      onChange={(e) => setMbwayOffers({ ...mbwayOffers, annual_title: e.target.value })}
                      placeholder="Título"
                    />
                    <Input
                      value={mbwayOffers.annual_desc}
                      onChange={(e) => setMbwayOffers({ ...mbwayOffers, annual_desc: e.target.value })}
                      placeholder="Descrição curta"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ABA 2: STRIPE */}
        <TabsContent value="stripe" className="space-y-6">
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-lg">Integração Stripe (Assinatura Recorrente)</CardTitle>
              <CardDescription>Chaves da API, Webhook e ID do Produto/Preço do Plano Único Completo.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3.5 rounded-xl bg-muted/50 border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase text-muted-foreground">Endpoint do Webhook Stripe</p>
                  <p className="text-xs font-mono truncate">{webhookUrl}</p>
                </div>
                <Button type="button" size="sm" variant="outline" onClick={copyWebhook} className="rounded-xl shrink-0">
                  {copiedWebhook ? <Check className="h-4 w-4 mr-1.5 text-emerald-600" /> : <Copy className="h-4 w-4 mr-1.5" />}
                  Copiar URL
                </Button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Publishable Key (`pk_live_...`)</Label>
                  <Input
                    value={stripeConfig.publishableKey}
                    onChange={(e) => setStripeConfig({ ...stripeConfig, publishableKey: e.target.value })}
                    placeholder="pk_live_..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Secret Key (`sk_live_...`)</Label>
                  <Input
                    type="password"
                    value={stripeConfig.secretKey}
                    onChange={(e) => setStripeConfig({ ...stripeConfig, secretKey: e.target.value })}
                    placeholder="sk_live_..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Webhook Secret (`whsec_...`)</Label>
                  <Input
                    type="password"
                    value={stripeConfig.webhookSecret}
                    onChange={(e) => setStripeConfig({ ...stripeConfig, webhookSecret: e.target.value })}
                    placeholder="whsec_..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Price ID — Plano Único Completo (`price_...`)</Label>
                  <Input
                    value={stripeConfig.productPremiumId}
                    onChange={(e) => setStripeConfig({ ...stripeConfig, productPremiumId: e.target.value })}
                    placeholder="price_..."
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ABA 3: LEADS & FILTROS DE CONCORRENTES */}
        <TabsContent value="leads" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5 text-primary" /> Importação de Leads (CSV)
                </CardTitle>
                <CardDescription>Importe novas listas de salões para o diretório público `/locais/[slug]`.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleCsvUpload} className="space-y-3">
                  <Input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                  />
                  <Button type="submit" disabled={!csvFile || importingCsv} className="w-full rounded-xl font-bold">
                    {importingCsv ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                    {importingCsv ? "A importar CSV..." : "Importar Leads Agora"}
                  </Button>
                </form>

                {importResult && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-1">
                    <p className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" /> Importação concluída
                    </p>
                    <pre className="text-[11px] overflow-x-auto">{JSON.stringify(importResult, null, 2)}</pre>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-amber-600" /> Filtros de Concorrentes ({competitors.length})
                </CardTitle>
                <CardDescription>Domínios bloqueados automaticamente na importação de leads (Booksy, Fresha, Noona, etc.).</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleAddCompetitor} className="flex gap-2">
                  <Input
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value)}
                    placeholder="Ex.: planity.com"
                  />
                  <Button type="submit" disabled={addingDomain} className="rounded-xl shrink-0">
                    {addingDomain ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
                    Adicionar
                  </Button>
                </form>

                <div className="max-h-64 overflow-y-auto flex flex-wrap gap-2 p-2 rounded-xl border bg-muted/30">
                  {competitors.map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-background border text-xs font-medium"
                    >
                      {c.domain}
                      <button
                        type="button"
                        onClick={() => handleDeleteCompetitor(c.id, c.domain)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                        title="Remover filtro"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  {competitors.length === 0 && (
                    <p className="text-xs text-muted-foreground p-2">Nenhum filtro cadastrado.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ABA 4: SEO & SUPORTE */}
        <TabsContent value="seo" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Globe className="h-5 w-5 text-primary" /> SEO Global & Pixels
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Meta Title Global</Label>
                  <Input
                    value={seoConfig.metaTitle}
                    onChange={(e) => setSeoConfig({ ...seoConfig, metaTitle: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Meta Description Global</Label>
                  <Textarea
                    rows={3}
                    value={seoConfig.metaDescription}
                    onChange={(e) => setSeoConfig({ ...seoConfig, metaDescription: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Palavras-chave (Keywords)</Label>
                  <Input
                    value={seoConfig.metaKeywords}
                    onChange={(e) => setSeoConfig({ ...seoConfig, metaKeywords: e.target.value })}
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Meta Pixel ID (Facebook)</Label>
                    <Input
                      value={seoConfig.fbPixelId}
                      onChange={(e) => setSeoConfig({ ...seoConfig, fbPixelId: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Google Analytics ID (`G-...`)</Label>
                    <Input
                      value={seoConfig.googleAnalyticsId}
                      onChange={(e) => setSeoConfig({ ...seoConfig, googleAnalyticsId: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>URL da Imagem OG (Partilha Social)</Label>
                  <Input
                    value={seoConfig.ogImageUrl}
                    onChange={(e) => setSeoConfig({ ...seoConfig, ogImageUrl: e.target.value })}
                    placeholder="https://agendar.napp.pt/og-banner.png"
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MessageCircle className="h-5 w-5 text-emerald-600" /> Canal Oficial de Suporte
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>WhatsApp Oficial de Suporte (com código do país)</Label>
                  <Input
                    value={supportWhatsapp}
                    onChange={(e) => setSupportWhatsapp(e.target.value)}
                    placeholder="351910664744"
                  />
                  <p className="text-xs text-muted-foreground">
                    Usado nos botões de ajuda do painel do cliente e página de contacto.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ABA 5: E-MAILS */}
        <TabsContent value="emails" className="space-y-6">
          <Card className="rounded-2xl">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">E-mail de Boas-Vindas (Conteúdo Extra)</CardTitle>
                  <CardDescription>Bloco opcional enviado após o registo de novos salões (`contato@napp.pt`).</CardDescription>
                </div>
                <Switch
                  checked={welcomeEmail.enableExtraContent}
                  onCheckedChange={(v) => setWelcomeEmail({ ...welcomeEmail, enableExtraContent: v })}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Label>HTML / Mensagem Adicional</Label>
              <Textarea
                rows={6}
                value={welcomeEmail.extraHtmlContent}
                onChange={(e) => setWelcomeEmail({ ...welcomeEmail, extraHtmlContent: e.target.value })}
                placeholder="Ex.: Links de tutorial, grupo de clientes ou oferta de Setup Expresso..."
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* ABA 6: INFRAESTRUTURA & ATALHOS */}
        <TabsContent value="infra" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">Estado do Ecossistema</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Domínio Principal</span>
                  <span className="font-mono font-bold">agendar.napp.pt</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Remetente Transacional</span>
                  <span className="font-mono font-bold">contato@napp.pt (Brevo + DKIM)</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-muted-foreground">Proteção de Borda</span>
                  <span className="font-bold text-emerald-600">Cloudflare WAF + Rate Limit</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-muted-foreground">Backup PostgreSQL</span>
                  <span className="font-bold text-emerald-600">Diário 03:00 (14 dias)</span>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">Atalhos Administrativos</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2.5">
                <Button asChild variant="outline" className="justify-between rounded-xl">
                  <Link href={`/${locale}/admin/salons`}>
                    Gerir Salões Cadastrados <ExternalLink className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="justify-between rounded-xl">
                  <Link href={`/${locale}/admin/announcements`}>
                    Comunicados Globais no Dashboard <ExternalLink className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" className="justify-between rounded-xl">
                  <Link href={`/${locale}/admin/tickets`}>
                    Tickets de Suporte <ExternalLink className="h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
