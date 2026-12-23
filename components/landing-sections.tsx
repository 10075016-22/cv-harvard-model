"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlignLeft, ArrowRight, Camera, Check, ChevronDown, Columns2, FileText, LayoutList, type LucideIcon, Palette, X } from "lucide-react"
import { TemplateThumbnail } from "@/components/cv-preview"
import { Reveal } from "@/components/reveal"
import {
  COLOR_PRESETS,
  defaultColorOf,
  templateIsColorable,
  type TemplateId,
} from "@/lib/cv-templates"
import { contactLines, dateRange, fileBaseName, getLabels, isBlankCV, languagesLine, printableEntries, splitBullets } from "@/lib/cv-format"
import { loadDraft, saveDraft } from "@/lib/cv-storage"
import type { LandingText } from "@/lib/landing-content"
import { ui } from "@/lib/i18n"
import { createEmptyCV, type CVData, type CVLocale } from "@/types/cv"
import { cn } from "@/lib/utils"

const sectionTitle = "text-3xl font-bold tracking-tight sm:text-4xl"
const sectionText = "mt-3 text-lg text-slate-600 dark:text-slate-300"
const card = "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"

/* ------------------------------------------------------------------ */
/* Demo: escribir nombre y cargo, cambiar plantilla y color            */
/* ------------------------------------------------------------------ */

const DEMO_TEMPLATES: TemplateId[] = ["harvard", "modern", "wave", "banner", "sidebar", "creative"]

/**
 * Prueba del producto dentro de la página: lo que se escribe aparece en la hoja al instante.
 * Al continuar, el editor abre con ese nombre, cargo, plantilla y color (sin pisar un CV ya empezado).
 */
export function LiveDemo({ sample, locale, t }: { sample: CVData; locale: CVLocale; t: LandingText }) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [title, setTitle] = useState("")
  const [template, setTemplate] = useState<TemplateId>("modern")
  const [color, setColor] = useState("")
  // Tras elegir plantilla a mano la hoja ya está a la vista: se pinta sin esperar.
  const [touched, setTouched] = useState(false)
  const colorable = templateIsColorable(template)
  const activeColor = (color || defaultColorOf(template)).toLowerCase()

  const data: CVData = {
    ...sample,
    template,
    color: colorable ? color : "",
    personalInfo: {
      ...sample.personalInfo,
      name: name.trim() || sample.personalInfo.name,
      title: title.trim() || sample.personalInfo.title,
    },
  }

  const start = () => {
    const existing = loadDraft()
    // Solo se crea un borrador nuevo si no hay un CV empezado: nunca se pisa el trabajo de alguien.
    if (!existing || isBlankCV(existing)) {
      const empty = createEmptyCV()
      saveDraft({
        ...empty,
        locale,
        template,
        color: colorable ? color : "",
        personalInfo: { ...empty.personalInfo, name: name.trim(), title: title.trim() },
      })
    }
    const query = new URLSearchParams({ template })
    if (colorable && color) query.set("color", color)
    router.push(`/editor?${query}`)
  }

  const field =
    "h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base text-slate-900 shadow-sm transition-colors placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
  const chooseTemplate = (id: TemplateId) => {
    setTemplate(id)
    setTouched(true)
  }

  return (
    <div>
      <Reveal className="max-w-2xl">
        <h2 className={sectionTitle}>{t.demoTitle}</h2>
        <p className={sectionText}>{t.demoText}</p>
      </Reveal>

      {/* Un editor en miniatura: controles a la izquierda y la hoja sobre su mesa a la derecha, como en la app. */}
      <Reveal delay={120} className={cn(card, "mt-10 overflow-hidden shadow-xl shadow-blue-900/10")}>
        {/* Barra: el nombre que tendrá el PDF cambia mientras se escribe. */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-2.5 dark:border-slate-800 sm:px-5">
          <FileText className="size-4 shrink-0 text-blue-600 dark:text-blue-300" />
          <p className="min-w-0 flex-1 truncate font-mono text-xs text-slate-600 dark:text-slate-300">{fileBaseName(data)}.pdf</p>
          <p className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            {t.demoLive}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <div className="flex flex-col gap-5 p-5 sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <label className="block text-sm font-medium">
                {ui[locale].fullName}
                <input
                  className={cn(field, "mt-1.5")}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={sample.personalInfo.name}
                  autoComplete="name"
                />
              </label>
              <label className="block text-sm font-medium">
                {ui[locale].professionalTitle}
                <input
                  className={cn(field, "mt-1.5")}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={sample.personalInfo.title}
                  autoComplete="organization-title"
                />
              </label>
            </div>

            <div>
              <p className="text-sm font-medium">{ui[locale].template}</p>
              <div role="radiogroup" aria-label={ui[locale].template} className="mt-2 flex flex-wrap gap-2">
                {DEMO_TEMPLATES.map((id) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={template === id}
                    onClick={() => chooseTemplate(id)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900",
                      template === id
                        ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                        : "border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-300"
                    )}
                  >
                    {ui[locale].templates[id]}
                  </button>
                ))}
              </div>
            </div>

            {/* El color solo aparece en las plantillas que lo admiten; el alto fijo evita saltos al cambiar. */}
            <div className="min-h-[4.25rem]">
              {colorable ? (
                <div className="animate-in fade-in slide-in-from-bottom-1 duration-300">
                  <p className="text-sm font-medium">{ui[locale].color}</p>
                  <div role="radiogroup" aria-label={ui[locale].color} className="mt-2 flex flex-wrap gap-2">
                    {COLOR_PRESETS.map((preset) => {
                      const selected = activeColor === preset.toLowerCase()
                      return (
                        <button
                          key={preset}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={preset}
                          title={preset}
                          onClick={() => setColor(preset)}
                          className={cn(
                            "flex size-8 items-center justify-center rounded-full ring-1 ring-black/10 transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:ring-white/30 dark:focus-visible:ring-offset-slate-900",
                            selected && "ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-slate-900"
                          )}
                          style={{ backgroundColor: preset }}
                        >
                          {selected && <Check className="size-4 text-white" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <p className="pt-1 text-sm text-slate-500 dark:text-slate-400">{t.demoNoColor}</p>
              )}
            </div>

            <button
              type="button"
              onClick={start}
              className="mt-auto inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-base font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              {t.demoCta} <ArrowRight className="size-4" />
            </button>
          </div>

          {/* La mesa: la hoja se ve como papel sobre un fondo, igual que la vista previa del editor.
              En pantallas estrechas va arriba, para ver el cambio al tocar una plantilla o un color. */}
          <div className="order-first border-b border-slate-200 bg-slate-100 p-5 dark:border-slate-800 dark:bg-slate-950/70 sm:p-8 lg:order-none lg:border-b-0 lg:border-l">
            <div
              role="img"
              aria-label={t.previewAlt}
              className="relative mx-auto w-full max-w-[560px] overflow-hidden rounded-md bg-white shadow-lg ring-1 ring-slate-900/10"
              style={{ aspectRatio: "595 / 560" }}
            >
              {/* La clave cambia con la plantilla para que cada hoja entre con su propia animación. */}
              <div key={template} className="absolute inset-0 animate-in fade-in zoom-in-95 duration-500">
                <TemplateThumbnail data={data} eager={touched} />
              </div>
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />
            </div>
          </div>
        </div>
      </Reveal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Plantillas agrupadas por estilo                                     */
/* ------------------------------------------------------------------ */

// Grupos por estilo: describen cómo es cada plantilla, sin afirmar para quién es mejor.
const PROFILES: { icon: LucideIcon; templates: TemplateId[] }[] = [
  { icon: AlignLeft, templates: ["harvard", "elegant", "academic"] },
  { icon: Palette, templates: ["modern", "creative", "technical"] },
  { icon: Camera, templates: ["classicPhoto", "modernPhoto", "banner"] },
  { icon: Columns2, templates: ["sidebar", "colorSidebar", "wave"] },
  { icon: LayoutList, templates: ["timeline", "executive", "compact"] },
]

export function ProfileGuide({ sample, locale, t }: { sample: CVData; locale: CVLocale; t: LandingText }) {
  const [active, setActive] = useState(0)
  const [template, setTemplate] = useState<TemplateId>(PROFILES[0].templates[0])
  const choose = (index: number) => {
    setActive(index)
    setTemplate(PROFILES[index].templates[0])
  }

  return (
    <div>
      <Reveal className="max-w-2xl">
        <h2 className={sectionTitle}>{t.guideTitle}</h2>
        <p className={sectionText}>{t.guideText}</p>
      </Reveal>

      <Reveal className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <ul className="space-y-3">
          {PROFILES.map((profile, index) => {
            const Icon = profile.icon
            const open = index === active
            return (
              <li key={index} className={cn(card, "transition-colors duration-300", open && "border-blue-400 dark:border-blue-500/70")}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => choose(index)}
                  className="flex w-full items-center gap-3 rounded-2xl px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300",
                      open ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300"
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="flex-1 text-base font-semibold">{t.guide[index].title}</span>
                  <ChevronDown className={cn("size-4 text-slate-400 transition-transform duration-300", open && "rotate-180")} />
                </button>
                <div
                  inert={!open}
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
                    open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="px-5 pb-5">
                      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{t.guide[index].text}</p>
                      <div role="radiogroup" aria-label={ui[locale].template} className="mt-3 flex flex-wrap gap-2">
                        {profile.templates.map((id) => (
                          <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={template === id}
                            onClick={() => setTemplate(id)}
                            className={cn(
                              "rounded-full border px-3 py-1 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                              template === id
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-300 text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-300"
                            )}
                          >
                            {ui[locale].templates[id]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>

        <div className="mx-auto w-full max-w-[380px] lg:sticky lg:top-8 lg:self-start">
          <Link
            href={`/editor?template=${template}`}
            className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 dark:focus-visible:ring-offset-slate-950"
          >
            <div
              className="relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg transition-all duration-300 group-hover:-translate-y-1 group-hover:border-blue-400 group-hover:shadow-xl dark:border-slate-700"
              style={{ aspectRatio: "595 / 720" }}
            >
              <div key={template} className="absolute inset-0 animate-in fade-in zoom-in-95 duration-500">
                <TemplateThumbnail data={{ ...sample, template }} />
              </div>
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />
            </div>
            <p className="mt-3 flex items-center justify-between text-sm font-semibold">
              {ui[locale].templates[template]}
              <span className="flex items-center gap-1 text-blue-600 dark:text-blue-300">
                {t.useTemplate} <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-1" />
              </span>
            </p>
          </Link>
        </div>
      </Reveal>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* El texto que contiene el PDF                                        */
/* ------------------------------------------------------------------ */

/** El CV como texto plano, en el orden en que queda guardado en el PDF. */
function plainText(data: CVData) {
  const labels = getLabels(data.locale)
  const info = data.personalInfo
  const entries = printableEntries(data)
  const lines: { text: string; heading?: boolean }[] = [
    { text: info.name, heading: true },
    { text: info.title },
    ...contactLines(info).map((line) => ({ text: line.map((part) => part.text).join("  •  ") })),
    { text: labels.profile.toUpperCase(), heading: true },
    { text: data.profile },
    { text: labels.experience.toUpperCase(), heading: true },
  ]
  entries.experience.forEach((item) => {
    lines.push({ text: `${item.company}   ${item.location ?? ""}` })
    lines.push({ text: `${item.position}   ${dateRange(item, data.locale)}` })
    splitBullets(item.description).forEach((point) => lines.push({ text: `• ${point}` }))
  })
  lines.push({ text: labels.education.toUpperCase(), heading: true })
  entries.education.forEach((item) => {
    lines.push({ text: `${item.institution}   ${item.location ?? ""}` })
    lines.push({ text: `${item.degree}   ${dateRange(item, data.locale)}` })
  })
  lines.push({ text: labels.skills.toUpperCase(), heading: true })
  entries.skills.forEach((item) => lines.push({ text: `${item.category}: ${item.items.join(", ")}` }))
  if (entries.languages.length > 0) lines.push({ text: `${labels.languages}: ${languagesLine(entries.languages)}` })
  if (entries.complementary.length > 0) lines.push({ text: labels.complementary.toUpperCase(), heading: true })
  entries.complementary.forEach((item) =>
    lines.push({ text: `${[item.title, item.institution, item.type].filter(Boolean).join(", ")}   ${dateRange(item, data.locale)}` })
  )
  return lines.filter((line) => line.text.trim())
}

export function AtsView({ sample, t }: { sample: CVData; t: LandingText }) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const data = { ...sample, template: "harvard" as const }
  const lines = plainText(data)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div>
      <Reveal className="max-w-2xl">
        <h2 className={sectionTitle}>{t.atsTitle}</h2>
        <p className={sectionText}>{t.atsText}</p>
      </Reveal>

      <div ref={ref} className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Reveal>
          <p className="mb-2 text-sm font-semibold">{t.atsSheet}</p>
          <div
            className="relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700"
            style={{ aspectRatio: "595 / 600" }}
          >
            <TemplateThumbnail data={data} />
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />
          </div>
        </Reveal>

        <div aria-hidden className="hidden items-center lg:flex">
          <span className="flex size-10 items-center justify-center rounded-full bg-blue-600 text-white shadow-md">
            <ArrowRight className="size-4" />
          </span>
        </div>

        <Reveal delay={150}>
          <p className="mb-2 text-sm font-semibold">{t.atsPlain}</p>
          {/* Las líneas aparecen una a una. */}
          {/* Sin alto ni proporción fijos: el panel ocupa el ancho disponible y crece con su texto. */}
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 p-5 font-mono text-[11px] leading-relaxed text-slate-300 shadow-sm">
            {lines.map((line, index) => (
              <p
                key={index}
                style={{ transitionDelay: visible ? `${index * 70}ms` : undefined }}
                className={cn(
                  "truncate transition-[opacity,transform] duration-500 motion-reduce:transition-none",
                  visible ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0 motion-reduce:translate-x-0 motion-reduce:opacity-100",
                  line.heading && "mt-2 font-semibold text-sky-300 first:mt-0"
                )}
              >
                {line.text}
              </p>
            ))}
          </div>
        </Reveal>
      </div>

      <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {t.atsPoints.map((point, index) => (
          <Reveal as="li" key={point} delay={index * 90} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Check className="size-3" />
            </span>
            {point}
          </Reveal>
        ))}
      </ul>
      <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{t.atsNote}</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Consejos de redacción                                               */
/* ------------------------------------------------------------------ */

// Guía de la que salen las tres recomendaciones. Comprobada el 11 de diciembre de 2026.
const TIPS_SOURCE_URL = "https://careerservices.fas.harvard.edu/resources/create-a-strong-resume"

export function Tips({ t }: { t: LandingText }) {
  return (
    <div>
      <Reveal className="max-w-2xl">
        <h2 className={sectionTitle}>{t.tipsTitle}</h2>
        <p className={sectionText}>{t.tipsText}</p>
      </Reveal>
      <ul className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
        {t.tips.map((tip, index) => (
          <Reveal as="li" key={tip.title} delay={index * 100}>
            <div className={cn(card, "h-full p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md")}>
              <h3 className="text-lg font-semibold">{tip.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{tip.text}</p>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{t.tipsExample}</p>
              <p className="mt-2 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-900 dark:bg-red-500/10 dark:text-red-200">
                <X className="mt-0.5 size-4 shrink-0" />
                <span className="line-through decoration-red-400/70">{tip.before}</span>
              </p>
              <p className="mt-2 flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
                <Check className="mt-0.5 size-4 shrink-0" />
                <span>{tip.after}</span>
              </p>
            </div>
          </Reveal>
        ))}
      </ul>
      <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
        {t.tipsSourceLabel}:{" "}
        <a
          href={TIPS_SOURCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-blue-700 underline underline-offset-4 hover:text-blue-900 dark:text-blue-300 dark:hover:text-blue-100"
        >
          {t.tipsSource}
        </a>
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Preguntas frecuentes                                                */
/* ------------------------------------------------------------------ */

export function Faq({ t }: { t: LandingText }) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)]">
      <Reveal>
        <h2 className={sectionTitle}>{t.faqTitle}</h2>
        <p className={sectionText}>{t.faqText}</p>
      </Reveal>
      <ul className="space-y-3">
        {t.faq.map((item, index) => {
          const expanded = open === index
          return (
            <Reveal as="li" key={item.question} delay={index * 60}>
              <div className={cn(card, "transition-colors duration-300", expanded && "border-blue-400 dark:border-blue-500/70")}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`faq-${index}`}
                    onClick={() => setOpen(expanded ? null : index)}
                    className="flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    {item.question}
                    <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition-transform duration-300", expanded && "rotate-180")} />
                  </button>
                </h3>
                <div
                  id={`faq-${index}`}
                  inert={!expanded}
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
                    expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.answer}</p>
                  </div>
                </div>
              </div>
            </Reveal>
          )
        })}
      </ul>
    </div>
  )
}
