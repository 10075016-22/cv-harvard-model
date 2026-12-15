"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useMediaQuery } from "@/lib/hooks"
import Link from "next/link"
import useEmblaCarousel from "embla-carousel-react"
import Autoplay from "embla-carousel-autoplay"
import { ArrowLeft, ArrowRight, Camera, FileDown, Languages, Palette, Pause, Play } from "lucide-react"
import { TemplateThumbnail } from "@/components/cv-preview"
import { Vit } from "@/components/vit"
import { TEMPLATE_IDS, templateHasPhoto, type TemplateId } from "@/lib/cv-templates"
import type { LandingText } from "@/lib/landing-content"
import { ui } from "@/lib/i18n"
import type { CVData, CVLocale } from "@/types/cv"
import { cn } from "@/lib/utils"

const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

// Plantillas que rota la portada: una muestra variada (clásica, con color, con foto, a dos columnas).
const SHOWCASE: TemplateId[] = ["harvard", "modern", "wave", "banner", "elegant", "sidebar", "creative"]

/**
 * Hoja de la portada: va cambiando de plantilla cada pocos segundos para mostrar
 * que el mismo contenido sirve para todas. Se detiene al pasar el cursor.
 */
export function HeroShowcase({ sample, locale, t }: { sample: CVData; locale: CVLocale; t: LandingText }) {
  const [index, setIndex] = useState(0)
  // Por defecto rota sola, salvo que el sistema pida reducir movimiento; el botón de pausa manda sobre ambos.
  // hovering: pausa momentánea al pasar el cursor.
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")
  const [choice, setChoice] = useState<boolean | null>(null)
  const playing = choice ?? !reducedMotion
  const setPlaying = setChoice
  const [hovering, setHovering] = useState(false)
  const template = SHOWCASE[index]

  useEffect(() => {
    if (!playing || hovering) return
    // Depende de index para que, tras elegir una plantilla a mano, el siguiente cambio espere el intervalo completo.
    const timer = window.setTimeout(() => setIndex((index + 1) % SHOWCASE.length), 3200)
    return () => window.clearTimeout(timer)
  }, [playing, hovering, index])

  const go = (position: number) => setIndex((position + SHOWCASE.length) % SHOWCASE.length)

  const control =
    "flex size-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-colors duration-200 hover:border-blue-400 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-300"

  return (
    <div
      className="relative mx-auto mt-8 w-full max-w-[540px] lg:mt-0 animate-in fade-in slide-in-from-bottom-8 duration-1000"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") go(index - 1)
        if (event.key === "ArrowRight") go(index + 1)
      }}
    >
      <div aria-hidden className="landing-glow pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-blue-500/25 via-sky-400/20 to-cyan-300/20 blur-2xl" />

      {/* Sin movimiento, Vit se queda de pie sobre la hoja; si no, desde aquí empieza su paseo (components/vit-walk.tsx). */}
      {reducedMotion && <Vit action="wave" className="absolute bottom-full right-4 -mb-1 w-28 sm:right-10 sm:w-32 [&_[data-part=ground]]:hidden" />}

      <div
        data-vit-start
        role="img"
        aria-label={t.previewAlt}
        className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-blue-900/10 dark:border-slate-700"
        style={{ aspectRatio: "595 / 610" }}
      >
        {/* La hoja se escala al ancho disponible, así en móvil se ve entera y no recortada.
            La clave cambia con la plantilla para que cada hoja entre con su propia animación. */}
        <div key={template} className="absolute inset-0 animate-in fade-in zoom-in-95 duration-700">
          <TemplateThumbnail data={{ ...sample, template }} eager />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </div>

      {/* Controles: plantilla a la vista, anterior / pausa / siguiente y un punto por plantilla */}
      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {ui[locale].template}:{" "}
          <span key={template} className="inline-block font-semibold text-slate-900 animate-in fade-in slide-in-from-bottom-1 duration-500 dark:text-white">
            {ui[locale].templates[template]}
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-0.5">
            {SHOWCASE.map((id, position) => (
              <button
                key={id}
                type="button"
                aria-label={ui[locale].templates[id]}
                title={ui[locale].templates[id]}
                aria-current={position === index}
                onClick={() => go(position)}
                className="group flex h-8 min-w-6 items-center justify-center focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "block h-2 rounded-full transition-all duration-500 group-focus-visible:ring-2 group-focus-visible:ring-blue-500 group-focus-visible:ring-offset-2 dark:group-focus-visible:ring-offset-slate-950",
                    position === index ? "w-7 bg-blue-600 dark:bg-blue-400" : "w-2 bg-slate-300 group-hover:bg-slate-500 dark:bg-slate-600 dark:group-hover:bg-slate-400"
                  )}
                />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button type="button" className={control} aria-label={t.previous} title={t.previous} onClick={() => go(index - 1)}>
              <ArrowLeft className="size-4" />
            </button>
            <button
              type="button"
              className={control}
              aria-label={playing ? t.pause : t.play}
              title={playing ? t.pause : t.play}
              aria-pressed={!playing}
              onClick={() => setPlaying(!playing)}
            >
              {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            </button>
            <button type="button" className={control} aria-label={t.next} title={t.next} onClick={() => go(index + 1)}>
              <ArrowRight className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Etiquetas flotantes: cosas que la app hace de verdad */}
      <FloatingChip className="-top-4 left-8" icon={Palette} delay="0s">{t.chips.templates}</FloatingChip>
      <FloatingChip className="-right-4 top-32 sm:-right-8 lg:-right-4 xl:-right-8" icon={Camera} delay="1.2s">{t.chips.photo}</FloatingChip>
      <FloatingChip className="-left-4 bottom-36 sm:-left-8 lg:-left-4 xl:-left-8" icon={Languages} delay="2.1s">{t.chips.languages}</FloatingChip>
      <FloatingChip className="-right-6 bottom-24 sm:-right-10 lg:-right-4 xl:-right-10" icon={FileDown} delay="0.6s">{t.chips.pdf}</FloatingChip>
    </div>
  )
}

function FloatingChip({
  icon: Icon,
  className,
  delay,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  className?: string
  delay: string
  children: React.ReactNode
}) {
  return (
    <div
      aria-hidden
      style={{ animationDelay: delay }}
      className={cn(
        "landing-float absolute hidden items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-lg shadow-blue-900/10 backdrop-blur sm:flex dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100",
        className
      )}
    >
      <span className="flex size-5 items-center justify-center rounded-full bg-blue-600 text-white">
        <Icon className="size-3" />
      </span>
      {children}
    </div>
  )
}

/** Carrusel de plantillas: avanza solo, se arrastra y tiene flechas. Cada tarjeta abre el editor con esa plantilla. */
export function TemplateCarousel({ sample, locale, t }: { sample: CVData; locale: CVLocale; t: LandingText }) {
  // El avance automático se decide una vez: con "reducir movimiento" el carrusel solo se mueve a mano.
  const [plugins] = useState(() => (prefersReducedMotion() ? [] : [Autoplay({ delay: 2600, stopOnInteraction: false, stopOnMouseEnter: true })]))
  const [viewportRef, embla] = useEmblaCarousel({ loop: true, align: "start" }, plugins)
  const [selected, setSelected] = useState(0)

  const onSelect = useCallback(() => {
    if (embla) setSelected(embla.selectedScrollSnap())
  }, [embla])

  useEffect(() => {
    if (!embla) return
    // El carrusel empieza en la primera plantilla, igual que el contador; a partir de ahí lo actualiza el evento.
    embla.on("select", onSelect)
    embla.on("reInit", onSelect)
    return () => {
      embla.off("select", onSelect)
      embla.off("reInit", onSelect)
    }
  }, [embla, onSelect])

  const arrow =
    "flex size-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-400 hover:text-blue-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-300"

  return (
    <div role="region" aria-roledescription="carousel" aria-label={t.templatesTitle}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <p aria-live="polite" className="text-sm font-medium tabular-nums text-slate-500 dark:text-slate-400">
          {selected + 1} / {TEMPLATE_IDS.length}
        </p>
        <div className="flex gap-2">
          <button type="button" className={arrow} aria-label={t.previous} onClick={() => embla?.scrollPrev()}>
            <ArrowLeft className="size-4" />
          </button>
          <button type="button" className={arrow} aria-label={t.next} onClick={() => embla?.scrollNext()}>
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>

      {/* El margen negativo y el relleno dejan sitio a la sombra y al desplazamiento al pasar el cursor. */}
      <div ref={viewportRef} className="-mx-3 overflow-hidden px-3 py-3">
        <div className="-ml-5 flex touch-pan-y">
          {TEMPLATE_IDS.map((id, position) => (
            <div
              key={id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${position + 1} / ${TEMPLATE_IDS.length}`}
              className="min-w-0 shrink-0 grow-0 basis-[62%] pl-5 sm:basis-[38%] md:basis-[30%] lg:basis-[23%]"
            >
              <Link
                href={`/editor?template=${id}`}
                draggable={false}
                className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-4 dark:focus-visible:ring-offset-slate-950"
              >
                <div
                  className="relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all duration-300 group-hover:-translate-y-1.5 group-hover:border-blue-400 group-hover:shadow-xl dark:border-slate-700"
                  style={{ aspectRatio: "595 / 720" }}
                >
                  <TemplateThumbnail data={{ ...sample, template: id }} />
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />
                  {templateHasPhoto(id) && (
                    <span className="absolute left-2 top-2 flex size-6 items-center justify-center rounded-full bg-slate-900/75 text-white">
                      <Camera className="size-3.5" />
                      <span className="sr-only">{ui[locale].withPhoto}</span>
                    </span>
                  )}
                  <span className="absolute inset-x-3 bottom-3 flex translate-y-3 items-center justify-center gap-1.5 rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                    {t.useTemplate} <ArrowRight className="size-3.5" />
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold">{ui[locale].templates[id]}</p>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{t.templateNotes[id]}</p>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Número que cuenta desde cero hasta su valor la primera vez que entra en pantalla. */
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(0)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        if (prefersReducedMotion() || value === 0) return setShown(value)
        const start = performance.now()
        const duration = 900
        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1)
          // Desaceleración al final para que el número "frene" al llegar.
          setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))))
          if (progress < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      },
      { threshold: 0.6 }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [value])

  return <span ref={ref} className="tabular-nums">{shown}</span>
}

/** Franja de cifras reales del producto. */
export function Stats({ t }: { t: LandingText }) {
  const values = [TEMPLATE_IDS.length, 2, 3, 0]
  return (
    <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-8 px-4 sm:px-6 md:grid-cols-4">
      {t.stats.map((label, index) => (
        <div key={label} className="flex flex-col-reverse gap-1 border-l-2 border-blue-600/70 pl-4 dark:border-blue-400/70">
          <dt className="text-sm text-slate-600 dark:text-slate-300">{label}</dt>
          <dd className="text-4xl font-bold tracking-tight">
            <CountUp value={values[index]} />
          </dd>
        </div>
      ))}
    </dl>
  )
}
