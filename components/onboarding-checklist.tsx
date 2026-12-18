"use client"

import { useState } from "react"
import Link from "next/link"
import {
  CheckCircle2,
  Circle,
  Sparkles,
  Lightbulb,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ExternalLink,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"

interface OnboardingChecklistProps {
  locale: string
  salonName: string
  salonSlug: string
  bookingUrl: string
  hasDescription: boolean
  hasAddressAndPhone: boolean
  hasLogoOrCover: boolean
  hasWorkingHours: boolean
  servicesCount: number
  staffCount: number
}

interface StepItem {
  id: string
  title: string
  done: boolean
  href: string
  ctaLabel: string
  tipTitle: string
  tipText: string
  copyTemplate?: string
  copyLabel?: string
}

export default function OnboardingChecklist({
  locale,
  salonName,
  salonSlug,
  bookingUrl,
  hasDescription,
  hasAddressAndPhone,
  hasLogoOrCover,
  hasWorkingHours,
  servicesCount,
  staffCount,
}: OnboardingChecklistProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [linkShared, setLinkShared] = useState(false)

  const descriptionExample = `Bem-vindo(a) ao ${salonName}! Somos um espaço dedicado ao seu cuidado e bem-estar, com atendimento personalizado, profissionais experientes e produtos de alta qualidade. Reserve o seu horário online em segundos, 24h por dia, sem esperas.`

  const instagramBioExample = `✂️ Marcações online 24h (sem espera):\n👇 ${bookingUrl}`

  const steps: StepItem[] = [
    {
      id: "description",
      title: "Escrever a descrição do seu espaço",
      done: hasDescription,
      href: `/${locale}/dashboard/configuracoes`,
      ctaLabel: "Editar descrição",
      tipTitle: "Dica de preenchimento (use como modelo)",
      tipText:
        "Diga em 2 ou 3 frases qual é a sua especialidade, o ambiente do espaço e convide o cliente a marcar online. Pode copiar o modelo pronto abaixo e adaptar:",
      copyTemplate: descriptionExample,
      copyLabel: "Copiar modelo de descrição",
    },
    {
      id: "contact",
      title: "Preencher morada e telemóvel/WhatsApp",
      done: hasAddressAndPhone,
      href: `/${locale}/dashboard/configuracoes`,
      ctaLabel: "Completar contactos",
      tipTitle: "Por que isto é essencial?",
      tipText:
        "A morada ajuda os clientes a encontrarem-no no mapa e o número de telemóvel ativa os botões de contacto e lembretes de WhatsApp.",
    },
    {
      id: "visual",
      title: "Adicionar logótipo ou foto de capa",
      done: hasLogoOrCover,
      href: `/${locale}/dashboard/configuracoes`,
      ctaLabel: "Enviar imagem",
      tipTitle: "Dica rápida de foto",
      tipText:
        "Não precisa de foto profissional: uma foto bem iluminada da fachada, da cadeira ou do seu logótipo já aumenta muito a confiança de quem agenda online.",
    },
    {
      id: "hours",
      title: "Confirmar horários de funcionamento",
      done: hasWorkingHours,
      href: `/${locale}/dashboard/configuracoes`,
      ctaLabel: "Definir horários",
      tipTitle: "Como configurar sem erro",
      tipText:
        "Marque os dias em que abre e a hora de início e fim (ex.: Terça a Sábado, 09:00 às 19:00). O sistema só mostra horários livres dentro desse intervalo.",
    },
    {
      id: "services",
      title: `Cadastrar os seus serviços (${servicesCount} cadastrado${servicesCount === 1 ? "" : "s"})`,
      done: servicesCount > 0,
      href: `/${locale}/dashboard/servicos`,
      ctaLabel: "Adicionar serviços",
      tipTitle: "Dica para a descrição dos serviços",
      tipText:
        "Comece pelos 3 a 5 serviços mais pedidos (ex.: Corte Masculino — 30 min — 15€; Barba — 20 min — 10€). Na descrição, explique o que está incluído (ex.: lavagem + finalização).",
    },
    {
      id: "team",
      title: `Configurar equipa (${staffCount} profissional${staffCount === 1 ? "" : "is"})`,
      done: staffCount > 0,
      href: `/${locale}/dashboard/equipa`,
      ctaLabel: "Gerir equipa",
      tipTitle: "Mesmo trabalhando sozinho(a)",
      tipText:
        "Cadastre o seu próprio nome na equipa e associe os serviços que realiza — é isso que libera os horários na página pública de marcação.",
    },
  ]

  const completedCount = steps.filter((s) => s.done).length
  const totalCount = steps.length
  const pendingSteps = steps.filter((s) => !s.done)
  const percent = Math.round((completedCount / totalCount) * 100)

  // Se tudo estiver completo, não polui o dashboard
  if (pendingSteps.length === 0) return null

  const handleCopy = async (id: string, text: string, successMsg: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      if (id === "booking-link") setLinkShared(true)
      toast.success(successMsg)
      setTimeout(() => setCopiedId(null), 2500)
    } catch {
      toast.error("Não foi possível copiar automaticamente.")
    }
  }

  return (
    <Card className="border-2 border-primary/25 bg-gradient-to-br from-primary/5 via-card to-card shadow-sm rounded-2xl overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base sm:text-lg font-extrabold tracking-tight">
                  Faltam {pendingSteps.length} {pendingSteps.length === 1 ? "passo" : "passos"} para deixar o seu espaço pronto
                </CardTitle>
                <Badge variant="secondary" className="font-bold text-xs">
                  {completedCount}/{totalCount} ({percent}%)
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Complete os dados abaixo com as nossas dicas prontas para começar a receber marcações online.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleCopy("booking-link", bookingUrl, "Link da agenda copiado!")}
              className="rounded-xl text-xs font-bold h-9"
            >
              {copiedId === "booking-link" || linkShared ? (
                <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 mr-1.5" />
              )}
              Copiar Link da Agenda
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(!collapsed)}
              className="h-9 w-9 rounded-xl"
              aria-label={collapsed ? "Expandir checklist" : "Minimizar checklist"}
            >
              {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Barra de progresso */}
        <div className="w-full h-2 bg-muted rounded-full overflow-hidden mt-3">
          <div
            className="h-full bg-primary transition-all duration-500 rounded-full"
            style={{ width: `${percent}%` }}
          />
        </div>
      </CardHeader>

      {!collapsed && (
        <CardContent className="pt-1 space-y-3">
          {steps.map((step) => (
            <div
              key={step.id}
              className={`rounded-xl border p-3.5 transition-all ${
                step.done
                  ? "bg-muted/30 border-border/50 opacity-70"
                  : "bg-background border-primary/20 shadow-xs"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {step.done ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-primary shrink-0" />
                  )}
                  <span
                    className={`text-sm font-bold ${
                      step.done ? "line-through text-muted-foreground" : "text-foreground"
                    }`}
                  >
                    {step.title}
                  </span>
                </div>

                {!step.done && (
                  <Button asChild size="sm" className="rounded-xl h-8 px-3 text-xs font-bold shrink-0">
                    <Link href={step.href}>
                      {step.ctaLabel}
                      <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Link>
                  </Button>
                )}
              </div>

              {!step.done && (
                <div className="mt-2.5 pl-7 space-y-2">
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-2.5 text-xs text-foreground/90">
                    <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400 mb-1">
                      <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                      <span>{step.tipTitle}</span>
                    </div>
                    <p className="leading-relaxed text-muted-foreground">{step.tipText}</p>

                    {step.copyTemplate && (
                      <div className="mt-2 p-2 rounded-md bg-background/90 border text-[11px] font-medium text-foreground/90 space-y-2">
                        <p className="italic">&ldquo;{step.copyTemplate}&rdquo;</p>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            handleCopy(step.id, step.copyTemplate!, "Modelo copiado! Cole nas Configurações.")
                          }
                          className="h-7 text-[11px] font-bold rounded-lg"
                        >
                          {copiedId === step.id ? (
                            <Check className="h-3 w-3 mr-1 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3 mr-1" />
                          )}
                          {step.copyLabel || "Copiar modelo"}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Dica extra para bio do Instagram / WhatsApp */}
          <div className="rounded-xl bg-primary/5 border border-primary/15 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <ExternalLink className="h-4 w-4 text-primary shrink-0" />
              <span>
                <strong className="text-foreground">Dica extra:</strong> coloque o link da sua agenda na bio do Instagram e na resposta automática do WhatsApp.
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleCopy("bio", instagramBioExample, "Texto para bio do Instagram copiado!")}
              className="rounded-lg h-8 text-xs font-bold shrink-0"
            >
              {copiedId === "bio" ? <Check className="h-3.5 w-3.5 mr-1 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
              Copiar texto p/ Bio
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  )
}
