"use client"

import { useEffect, useState } from "react"
import { Download, Smartphone, X, Share } from "lucide-react"
import { Button } from "@/components/ui/button"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isIos, setIsIos] = useState(false)
  const [isStandalone, setIsStandalone] = useState(true)
  const [dismissed, setDismissed] = useState(true)
  const [showIosGuide, setShowIosGuide] = useState(false)

  useEffect(() => {
    // Register Service Worker for PWA installability
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {})
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true
    setIsStandalone(standalone)

    const ua = window.navigator.userAgent.toLowerCase()
    const iosDevice = /iphone|ipad|ipod/.test(ua) && !(window as any).MSStream
    setIsIos(iosDevice)

    const wasDismissed = localStorage.getItem("agendarpro-pwa-dismissed") === "1"
    setDismissed(wasDismissed)

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const handleInstalled = () => {
      setIsStandalone(true)
      setDeferredPrompt(null)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall)
    window.addEventListener("appinstalled", handleInstalled)
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall)
      window.removeEventListener("appinstalled", handleInstalled)
    }
  }, [])

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      if (choice.outcome === "accepted") {
        setIsStandalone(true)
      }
      setDeferredPrompt(null)
    } else if (isIos) {
      setShowIosGuide(true)
    }
  }

  const handleDismiss = () => {
    setDismissed(true)
    setShowIosGuide(false)
    localStorage.setItem("agendarpro-pwa-dismissed", "1")
  }

  if (isStandalone || dismissed) return null
  if (!deferredPrompt && !isIos) return null

  return (
    <div className="mb-4 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-3.5 sm:p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-md shadow-primary/20">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-black tracking-tight text-foreground truncate">
              Instale o App AgendarPro no seu telemóvel
            </p>
            <p className="text-xs text-muted-foreground leading-snug">
              Abre em ecrã inteiro sem barra do navegador, com ícone no ecrã inicial.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            onClick={handleInstall}
            className="rounded-xl font-bold h-9 px-3.5 shadow-md shadow-primary/20"
          >
            <Download className="h-4 w-4 mr-1.5" />
            Instalar App
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDismiss}
            className="h-8 w-8 rounded-lg text-muted-foreground"
            aria-label="Fechar aviso de instalação"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {showIosGuide && (
        <div className="mt-3 pt-3 border-t border-primary/15 text-xs text-foreground/90 flex items-center gap-2">
          <Share className="h-4 w-4 text-primary shrink-0" />
          <span>
            No Safari do iPhone: toque no botão <strong>Partilhar</strong> (barra inferior) e escolha{" "}
            <strong>&quot;Adicionar ao ecrã principal&quot;</strong>.
          </span>
        </div>
      )}
    </div>
  )
}
