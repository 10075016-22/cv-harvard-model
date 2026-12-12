"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Github, Star } from "lucide-react"
import { Wordmark } from "@/components/logo"
import { APP_NAME } from "@/lib/brand"
import { LOCALE_EVENT } from "@/lib/locale"
import type { CVLocale } from "@/types/cv"

const labels = {
  es: { editor: "Editor", templates: "Plantillas", faq: "Preguntas", nav: "Pie de página" },
  en: { editor: "Editor", templates: "Templates", faq: "FAQ", nav: "Footer" },
} as const

/**
 * Pie común a todas las páginas. Sigue el idioma elegido en el encabezado: llega resuelto
 * desde el servidor y se actualiza al instante cuando la persona lo cambia.
 * Es oscuro en ambos temas porque el logotipo de Aria tiene las letras claras.
 */
export function SiteFooter({ initialLocale }: { initialLocale: CVLocale }) {
  const [locale, setLocale] = useState<CVLocale>(initialLocale)
  const t = labels[locale]

  useEffect(() => {
    const onChange = (event: Event) => setLocale((event as CustomEvent<CVLocale>).detail)
    window.addEventListener(LOCALE_EVENT, onChange)
    return () => window.removeEventListener(LOCALE_EVENT, onChange)
  }, [])

  return (
    <footer className="border-t border-slate-800 bg-slate-950 py-6 text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-5 px-4 text-xs sm:px-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/" aria-label={APP_NAME} className="rounded text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <Wordmark className="h-6" />
          </Link>
          <nav aria-label={t.nav} className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium">
            <Link href="/editor" className="transition-colors hover:text-white">{t.editor}</Link>
            <Link href="/#templates" className="transition-colors hover:text-white">{t.templates}</Link>
            <Link href="/#faq" className="transition-colors hover:text-white">{t.faq}</Link>
          </nav>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="group flex items-center gap-2">
            <span className="transition-colors group-hover:text-slate-200">Powered by</span>
            <Image
              src="/aria-logotype.png"
              alt="Aria"
              width={1255}
              height={274}
              className="h-4 w-auto select-none opacity-85 transition-opacity duration-200 group-hover:opacity-100"
              draggable={false}
            />
          </p>
          <a
            href="https://github.com/10075016-22/cv-harvard-model"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3.5 py-1.5 font-medium text-slate-200 transition-colors hover:border-amber-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Github className="size-3.5" />
            Star on GitHub
            <Star className="size-3.5 text-amber-400 transition-transform group-hover:scale-125 group-hover:fill-amber-400" />
          </a>
        </div>
      </div>
    </footer>
  )
}
