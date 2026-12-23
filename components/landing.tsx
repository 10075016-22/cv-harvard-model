"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  Eye,
  FileCheck2,
  Github,
  GraduationCap,
  Languages,
  Lock,
  MousePointerClick,
  type LucideIcon,
} from "lucide-react"
import { Wordmark } from "@/components/logo"
import { PointerSpotlight } from "@/components/pointer-spotlight"
import { VitWalk } from "@/components/vit-walk"
import { Reveal, ScrollProgress } from "@/components/reveal"
import { ThemeToggle } from "@/components/theme-toggle"
import { HeroShowcase, Stats, TemplateCarousel } from "@/components/landing-parts"
import { getLandingText, sampleCV } from "@/lib/landing-content"
import { loadDraft } from "@/lib/cv-storage"
import { rememberLocale } from "@/lib/locale"
import { useClientValue } from "@/lib/hooks"
import { isBlankCV } from "@/lib/cv-format"
import { AtsView, Faq, LiveDemo, ProfileGuide, Tips } from "@/components/landing-sections"
import { ui } from "@/lib/i18n"
import type { CVLocale } from "@/types/cv"
import { cn } from "@/lib/utils"

const REPO_URL = "https://github.com/10075016-22/cv-harvard-model"
const FEATURE_ICONS: LucideIcon[] = [GraduationCap, Eye, FileCheck2, Lock, Languages, MousePointerClick]

const primaryButton =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"

function hasSavedCV() {
  const draft = loadDraft()
  return !!draft && !isBlankCV(draft)
}

export function Landing({ initialLocale, aiAnalysis }: { initialLocale: CVLocale; aiAnalysis: boolean }) {
  // El idioma llega ya resuelto desde el servidor (cookie), así no cambia a la vista al cargar.
  const [locale, setLocaleState] = useState<CVLocale>(initialLocale)
  const setLocale = (next: CVLocale) => {
    setLocaleState(next)
    rememberLocale(next)
  }
  // Con un CV ya empezado en este navegador, el botón principal invita a continuarlo.
  const hasDraft = useClientValue(hasSavedCV, false)
  const t = getLandingText(locale, aiAnalysis)

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = ui[locale].pageTitle
  }, [locale])

  return (
    <div className="relative overflow-hidden bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <ScrollProgress />
      {/* Fondo decorativo */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[720px]">
        <div className="absolute left-1/2 top-[-220px] h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-br from-blue-200/70 via-sky-200/50 to-transparent blur-3xl dark:from-blue-600/25 dark:via-sky-600/15" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(100,116,139,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(100,116,139,0.08)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      </div>

      <PointerSpotlight />
      <VitWalk />

      <header className="relative z-10 mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
          <Wordmark className="h-9 text-slate-900 dark:text-slate-100" />
        </Link>
        <nav className="ml-6 hidden items-center gap-4 whitespace-nowrap text-sm font-medium text-slate-600 dark:text-slate-300 md:flex lg:gap-6">
          <a href="#features" className="transition-colors hover:text-slate-900 dark:hover:text-white">{t.navFeatures}</a>
          <a href="#templates" className="transition-colors hover:text-slate-900 dark:hover:text-white">{t.navTemplates}</a>
          <a href="#how" className="transition-colors hover:text-slate-900 dark:hover:text-white">{t.navHow}</a>
          <a href="#faq" className="transition-colors hover:text-slate-900 dark:hover:text-white">{t.navFaq}</a>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div role="group" aria-label={t.language} className="flex rounded-lg bg-slate-100 p-0.5 text-sm font-medium dark:bg-slate-800">
            {(["es", "en"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={locale === option}
                onClick={() => setLocale(option)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                  locale === option
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-600 dark:text-white"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                )}
              >
                {option}
              </button>
            ))}
          </div>
          <ThemeToggle labels={{ dark: t.darkMode, light: t.lightMode }} />
          <Link href="/editor" className={cn(primaryButton, "h-9 px-3.5 text-sm max-[374px]:hidden")}>
            {t.cta}
          </Link>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-12 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-20">
          {/* Sin animación de entrada: el titular es lo más grande de la pantalla y debe pintarse cuanto antes. */}
          <div>
            <p className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200">
              {t.badge}
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              {t.heroTitle}{" "}
              <span className="landing-gradient bg-gradient-to-r from-blue-600 via-sky-400 to-blue-600 bg-clip-text text-transparent dark:from-blue-400 dark:via-cyan-300 dark:to-blue-400">
                {t.heroTitleAccent}
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">{t.heroText}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/editor" className={cn(primaryButton, "h-12 px-6 text-base")}>
                {hasDraft ? t.continueCta : t.ctaPrimary} <ArrowRight className="size-4" />
              </Link>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-base font-semibold text-slate-700 transition-colors duration-200 hover:border-slate-400 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:text-white"
              >
                <Github className="size-4" /> {t.ctaSecondary}
              </a>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <Lock className="size-3.5" /> {t.heroNote}
            </p>
          </div>

          {/* Muestra del CV: la hoja real, rotando entre plantillas */}
          <HeroShowcase sample={sampleCV[locale]} locale={locale} t={t} />
        </section>

        {/* Cifras */}
        <section className="border-t border-slate-200 py-12 dark:border-slate-800">
          <Stats t={t} />
        </section>

        {/* Orden: nunca dos secciones con hojas de CV seguidas (portada, plantillas, estilos, texto del PDF y demo): entre ellas va una de texto. */}
        {/* Características */}
        <section id="features" className="scroll-mt-8 border-t border-slate-200 bg-slate-50 py-20 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.featuresTitle}</h2>
              <p className="mt-3 text-lg text-slate-600 dark:text-slate-300">{t.featuresText}</p>
            </Reveal>
            <ul className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {t.features.map((feature, index) => {
                const Icon = FEATURE_ICONS[index]
                return (
                  <Reveal as="li" key={feature.title} delay={(index % 3) * 90}>
                    <div className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500/60 h-full">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors duration-300 group-hover:bg-blue-600 group-hover:text-white dark:bg-blue-500/15 dark:text-blue-300">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="mt-4 text-lg font-semibold">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{feature.text}</p>
                    </div>
                  </Reveal>
                )
              })}
            </ul>
          </div>
        </section>

        {/* Plantillas: cada tarjeta es la hoja real con esa plantilla */}
        <section id="templates" className="scroll-mt-8 border-t border-slate-200 py-20 dark:border-slate-800">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.templatesTitle}</h2>
              <p className="mt-3 text-lg text-slate-600 dark:text-slate-300">{t.templatesText}</p>
            </Reveal>
            <Reveal className="mt-10">
              <TemplateCarousel sample={sampleCV[locale]} locale={locale} t={t} />
            </Reveal>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="how" className="scroll-mt-8 border-t border-slate-200 bg-slate-50 py-20 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.howTitle}</h2>
            </Reveal>
            <ol className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
              {t.steps.map((step, index) => (
                <Reveal as="li" key={step.title} delay={index * 120} className="relative border-t-2 border-blue-600 pt-6 dark:border-blue-400">
                  <span className="text-sm font-semibold tabular-nums text-blue-600 dark:text-blue-300">0{index + 1}</span>
                  <h3 className="mt-2 text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-300">{step.text}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* Plantillas por estilo */}
        <section id="guide" className="scroll-mt-8 border-t border-slate-200 py-20 dark:border-slate-800">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <ProfileGuide sample={sampleCV[locale]} locale={locale} t={t} />
          </div>
        </section>

        {/* Consejos */}
        <section id="tips" className="scroll-mt-8 border-t border-slate-200 bg-slate-50 py-20 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Tips t={t} />
          </div>
        </section>

        {/* Texto del PDF */}
        <section id="ats" className="scroll-mt-8 border-t border-slate-200 py-20 dark:border-slate-800">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <AtsView sample={sampleCV[locale]} t={t} />
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section id="faq" className="scroll-mt-8 border-t border-slate-200 bg-slate-50 py-20 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Faq t={t} />
          </div>
        </section>

        {/* Demo interactiva */}
        <section id="demo" className="scroll-mt-8 border-t border-slate-200 py-20 dark:border-slate-800">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <LiveDemo sample={sampleCV[locale]} locale={locale} t={t} />
          </div>
        </section>
      </main>
    </div>
  )
}
