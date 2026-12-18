"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { toast } from "sonner"
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleDashed, CircleHelp, Cpu, FlaskConical, Plus, RotateCw, ShieldCheck, Sparkles, X } from "lucide-react"
import { Tooltip, TooltipProvider } from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { JOB_MAX, JOB_MIN, buildAnalysisInput, type Analysis, type AnalysisErrorCode, type AnalysisModel, type CVFix, type Requirement, type Rewrite } from "@/lib/cv-analysis"
import type { UIText } from "@/lib/i18n"
import type { CVData, CVLocale } from "@/types/cv"
import { cn } from "@/lib/utils"

const STATUS_STYLE = {
  met: { icon: CircleCheck, color: "text-emerald-600 dark:text-emerald-400" },
  partial: { icon: CircleDashed, color: "text-amber-600 dark:text-amber-400" },
  missing: { icon: CircleHelp, color: "text-slate-500 dark:text-slate-400" },
} as const

function TrialBadge({ t }: { t: UIText["analysis"] }) {
  return (
    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
      {t.trial}
    </span>
  )
}

/** Aparece subiendo y fundiéndose, con su turno dentro de la secuencia. Sin animación si se pide reducir movimiento. */
const enter = (delay: number) => ({
  className: "animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 motion-reduce:animate-none",
  style: { animationDelay: `${delay}ms` },
})

/** Separación entre un elemento y el siguiente. */
const STEP = 80

const RING = 2 * Math.PI * 52

/** Anillo que se llena mientras la cifra sube hasta el resultado. */
function ScoreRing({ percent }: { percent: number }) {
  const [shown, setShown] = useState(0)
  // Al cambiar la cifra (por ejemplo, al añadir algo con un clic) sube desde donde estaba, no desde cero.
  const current = useRef(0)

  useEffect(() => {
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1300
    const from = current.current
    let frame = 0
    let start: number | null = null
    const tick = (now: number) => {
      start ??= now
      const progress = duration ? Math.min((now - start) / duration, 1) : 1
      current.current = from + (percent - from) * (1 - Math.pow(1 - progress, 3))
      setShown(current.current)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [percent])

  return (
    <div className="relative size-32 shrink-0">
      <svg viewBox="0 0 120 120" aria-hidden className="size-full -rotate-90">
        <circle cx="60" cy="60" r="52" fill="none" strokeWidth="9" className="stroke-slate-200 dark:stroke-slate-700" />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={RING}
          strokeDashoffset={RING * (1 - shown / 100)}
          className={cn("stroke-blue-600 dark:stroke-blue-400", shown < 0.5 && "opacity-0")}
        />
      </svg>
      <p className="absolute inset-0 flex items-center justify-center text-3xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-slate-100">
        <span aria-hidden>{Math.round(shown)}%</span>
        <span className="sr-only">{percent}%</span>
      </p>
    </div>
  )
}

/** Espera: una hoja esquemática recorrida por una línea. No indica progreso, porque no se conoce. */
function Comparing({ t }: { t: UIText["analysis"] }) {
  return (
    <div role="status" className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-5 py-8 animate-in fade-in zoom-in-95 duration-500 motion-reduce:animate-none">
      <div aria-hidden className="relative w-44 rounded-xl border border-slate-200 bg-white p-5 shadow-lg dark:border-slate-700 dark:bg-slate-800">
        <div className="h-3 w-2/3 rounded bg-blue-600 dark:bg-blue-400" />
        {[88, 100, 72, 0, 94, 80, 100, 0, 66, 90].map((width, index) => (
          <div key={index} className="mt-2.5 h-1.5 animate-pulse rounded bg-slate-200 motion-reduce:animate-none dark:bg-slate-600" style={{ width: `${width}%`, animationDelay: `${index * 120}ms` }} />
        ))}
        <div className="analysis-scan absolute inset-x-2 h-0.5 rounded-full bg-sky-400 shadow-[0_0_14px_3px_rgba(56,189,248,0.55)]" />
      </div>
      <div className="text-center">
        <p className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.comparing}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t.wait}</p>
      </div>
    </div>
  )
}

function RequirementList({
  status,
  items,
  delay,
  fixed,
  onFix,
  undoLabel,
  t,
}: {
  status: Requirement["status"]
  items: Requirement[]
  /** Cuándo empieza a aparecer el grupo, en milisegundos. */
  delay: number
  /** Requisitos ya añadidos con un clic, cada uno con la forma de deshacerlo. */
  fixed: Record<string, (() => void) | undefined>
  onFix: (key: string, fix?: CVFix) => void
  undoLabel: string
  t: UIText["analysis"]
}) {
  if (items.length === 0) return null
  return (
    <section>
      <h3 {...enter(delay)} className={cn(enter(delay).className, "text-sm font-semibold text-slate-900 dark:text-slate-100")}>
        {t.groups[status]} <span className="font-normal text-muted-foreground">({items.length})</span>
      </h3>
      <ul className="mt-2 space-y-3">
        {items.map((item, index) => {
          const undo = fixed[item.label]
          const { icon: Icon, color } = STATUS_STYLE[undo ? "met" : status]
          return (
          <li key={item.label} {...enter(delay + (index + 1) * STEP)} className={cn(enter(0).className, "flex gap-2.5 text-sm")}>
            <Icon className={cn("mt-0.5 size-4 shrink-0 transition-colors", color)} />
            <div className="min-w-0 break-words">
              <p className="text-slate-900 dark:text-slate-100">
                {item.label}
                {item.optional && <span className="text-muted-foreground"> · {t.optional}</span>}
              </p>
              {item.cvQuote && (
                <p className="mt-0.5 text-muted-foreground">
                  {t.inYourCv}: “{item.cvQuote}”
                </p>
              )}
              {item.status !== "met" && item.advice && !undo && (
                <p className="mt-1 text-slate-700 dark:text-slate-300">
                  <span className="font-medium text-blue-700 dark:text-blue-300">{t.advice}:</span> {item.advice}
                </p>
              )}
              {item.fix && <FixControl fix={item.fix} undo={undo} onFix={() => onFix(item.label, item.fix)} undoLabel={undoLabel} t={t} />}
            </div>
          </li>
          )
        })}
      </ul>
    </section>
  )
}

function fixLabel(fix: CVFix, t: UIText["analysis"]) {
  switch (fix.kind) {
    case "skill":
      return t.fixSkill(fix.items.join(", "), fix.group)
    case "language":
      return t.fixLanguage(fix.language, fix.level)
  }
}

/** Botón de un clic, o "Aplicado" con Deshacer cuando ya se aplicó. */
function FixControl({ fix, undo, onFix, undoLabel, t }: { fix: CVFix; undo?: () => void; onFix: () => void; undoLabel: string; t: UIText["analysis"] }) {
  if (undo) {
    return (
      <div className="mt-2 flex items-center gap-2 text-sm">
        <p className="flex items-center gap-1.5 pr-1 font-medium text-emerald-700 dark:text-emerald-400">
          <Check className="size-4" /> {t.added}
        </p>
        <Button type="button" size="sm" variant="ghost" onClick={undo}>
          {undoLabel}
        </Button>
      </div>
    )
  }
  return (
    <div className="mt-2">
      <Button type="button" size="sm" variant="outline" onClick={onFix} className="h-auto min-h-9 whitespace-normal py-1.5 text-left">
        <Plus /> {fixLabel(fix, t)}
      </Button>
      <p className="mt-1 text-xs text-muted-foreground">{t.onlyIfTrue}</p>
    </div>
  )
}

function RewriteCard({
  item,
  delay,
  onUndo,
  undoLabel,
  onApply,
  onDismiss,
  t,
}: {
  item: Rewrite
  delay: number
  /** Presente cuando la propuesta ya está aplicada. */
  onUndo?: () => void
  undoLabel: string
  onApply: () => void
  onDismiss: () => void
  t: UIText["analysis"]
}) {
  return (
    <li
      {...enter(delay)}
      className={cn(
        enter(delay).className,
        "rounded-lg border p-3 text-sm transition-colors duration-500",
        onUndo ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-500/40 dark:bg-emerald-500/10" : "border-slate-200 dark:border-slate-700"
      )}
    >
      <p className="text-xs font-medium text-muted-foreground">{t.now}</p>
      <p className="mt-0.5 break-words text-slate-600 dark:text-slate-400">{item.original}</p>
      <p className="mt-2 text-xs font-medium text-blue-700 dark:text-blue-300">{t.suggestion}</p>
      <p className="mt-0.5 break-words text-slate-900 dark:text-slate-100">{item.suggestion}</p>
      {item.reason && <p className="mt-2 text-muted-foreground">{item.reason}</p>}
      <div className="mt-3 flex gap-2">
        {onUndo ? (
          <>
            <p className="flex items-center gap-1.5 pr-2 font-medium text-emerald-700 dark:text-emerald-400">
              <Check className="size-4" /> {t.applied}
            </p>
            <Button type="button" size="sm" variant="ghost" onClick={onUndo}>
              {undoLabel}
            </Button>
          </>
        ) : (
          <>
            <Button type="button" size="sm" onClick={onApply} className="bg-blue-600 text-white hover:bg-blue-700">
              {t.apply}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={onDismiss}>
              {t.dismiss}
            </Button>
          </>
        )}
      </div>
    </li>
  )
}

/** Compara el CV con una vacante. Nada sale del navegador hasta que la persona acepta y pulsa Analizar. */
export function AnalysisPanel({
  model,
  data,
  locale,
  t: text,
  onApply,
  onFix,
}: {
  model: AnalysisModel
  data: CVData
  locale: CVLocale
  t: UIText
  /** Sustituye la línea en el CV. Devuelve cómo deshacerlo, o null si la línea ya cambió. */
  onApply: (rewrite: Rewrite) => (() => void) | null
  /** Aplica un cambio que la persona confirma. Devuelve cómo deshacerlo, o null si no hay nada que cambiar. */
  onFix: (fix: CVFix) => (() => void) | null
}) {
  const t = text.analysis
  const [open, setOpen] = useState(false)
  const [job, setJob] = useState("")
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<Analysis | null>(null)
  // Cada análisis pedido suma uno; el efecto de abajo lo envía y cancela el anterior si sigue en curso.
  const [request, setRequest] = useState(0)
  const [requestedIn, setRequestedIn] = useState(locale)
  // Propuestas aplicadas, cada una con la forma de deshacerla.
  const [applied, setApplied] = useState<Record<string, () => void>>({})
  const [dismissed, setDismissed] = useState<string[]>([])
  const [fixed, setFixed] = useState<Record<string, () => void>>({})

  // El idioma del CV se sincroniza un instante después que el de la interfaz: manda el de la interfaz.
  const input = buildAnalysisInput({ ...data, locale })
  const length = job.trim().length
  const missing = input.lines.length === 0 ? t.needsCv : length < JOB_MIN ? t.needsJob(JOB_MIN) : !consent ? t.needsConsent : ""

  const analyze = () => {
    setLoading(true)
    setRequest((count) => count + 1)
  }

  // La IA responde en el idioma de la petición. Si cambias de idioma con un resultado en pantalla,
  // se repite el análisis con la misma oferta para verlo en el idioma nuevo.
  if (requestedIn !== locale) {
    setRequestedIn(locale)
    if ((result || loading) && !missing) analyze()
  }

  const payload = useEffectEvent(() => JSON.stringify({ locale, job: job.trim(), ...input }))
  const receive = useEffectEvent((outcome: { ok: boolean; body: unknown } | "failed") => {
    setLoading(false)
    const body = outcome === "failed" ? null : (outcome.body as (Analysis & { error?: AnalysisErrorCode }) | null)
    if (outcome === "failed" || !outcome.ok || !body) {
      toast(t.errors[body?.error ?? "busy"] ?? t.errors.busy, { duration: 9000 })
      return
    }
    setResult(body)
    setApplied({})
    setDismissed([])
    setFixed({})
  })

  useEffect(() => {
    if (request === 0) return
    // Si se pide otro análisis o se cierra el editor, este se cancela y no llega a mostrarse.
    const controller = new AbortController()
    fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload(), signal: controller.signal })
      .then(async (response) => ({ ok: response.ok, body: await response.json().catch(() => null) }))
      .then(
        (outcome) => !controller.signal.aborted && receive(outcome),
        () => !controller.signal.aborted && receive("failed")
      )
    return () => controller.abort()
  }, [request])

  const apply = (item: Rewrite) => {
    // Lo simulado no se aplica nunca a un CV.
    if (result?.simulated) return
    const undo = onApply(item)
    if (!undo) {
      toast(t.lineChanged)
      return
    }
    const revert = () => {
      undo()
      setApplied((current) => Object.fromEntries(Object.entries(current).filter(([id]) => id !== item.lineId)))
    }
    setApplied((current) => ({ ...current, [item.lineId]: revert }))
    toast(t.appliedToast, { action: { label: text.undo, onClick: revert } })
  }

  const fix = (key: string, change?: CVFix) => {
    if (!change || result?.simulated) return
    const undo = onFix(change)
    if (!undo) {
      toast(t.alreadyThere)
      return
    }
    const revert = () => {
      undo()
      setFixed((current) => Object.fromEntries(Object.entries(current).filter(([id]) => id !== key)))
    }
    setFixed((current) => ({ ...current, [key]: revert }))
    toast(t.addedToast, { action: { label: text.undo, onClick: revert } })
  }

  // Lo añadido con un clic cuenta como cubierto: la cifra se recalcula al momento, sin volver a preguntar a la IA.
  const requirements = result?.requirements.map((item) => (fixed[item.label] ? { ...item, status: "met" as const } : item)) ?? []
  const met = requirements.filter((item) => item.status === "met").length
  const partial = requirements.filter((item) => item.status === "partial").length
  const percent = requirements.length ? Math.round(((met + partial / 2) / requirements.length) * 100) : 0

  const rewrites = result?.rewrites.filter((item) => !dismissed.includes(item.lineId)) ?? []
  const changed = Object.keys(applied).length > 0

  // Los grupos entran en orden, uno detrás de otro, después de la cifra.
  const groups = (["met", "partial", "missing"] as const).map((status) => ({
    status,
    items: result?.requirements.filter((item) => item.status === status) ?? [],
    delay: 0,
  }))
  let rewritesDelay = 600
  for (const group of groups) {
    group.delay = rewritesDelay
    if (group.items.length > 0) rewritesDelay += (group.items.length + 1) * STEP
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="group mb-5 flex w-full items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/60 px-5 py-4 text-left transition-colors hover:border-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-blue-500/30 dark:bg-blue-500/10 dark:hover:border-blue-400">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
          <Sparkles className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold leading-tight text-slate-900 dark:text-slate-100">
            {t.title} <TrialBadge t={t} />
          </span>
          <span className="mt-0.5 block text-sm text-slate-600 dark:text-slate-300">{t.teaser}</span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-blue-700 transition-transform group-hover:translate-x-0.5 dark:text-blue-300" />
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/50 data-[state=open]:animate-in data-[state=open]:fade-in data-[state=closed]:animate-out data-[state=closed]:fade-out" />
        <Dialog.Content
          // Los toasts viven fuera del panel: pulsar "Deshacer" no debe cerrarlo.
          onInteractOutside={(event) => {
            if ((event.target as HTMLElement).closest("[data-sonner-toaster]")) event.preventDefault()
          }}
          className="fixed inset-y-0 right-0 z-40 flex w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl outline-none duration-300 data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right dark:border-slate-800 dark:bg-slate-900"
        >
          <header className="flex items-start gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="flex flex-wrap items-center gap-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                {t.title} <TrialBadge t={t} />
              </Dialog.Title>
              <Dialog.Description className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Cpu aria-hidden className="size-3.5" />
                  <span className="sr-only">{t.model}:</span>
                  <span className="font-mono text-xs">{model.name}</span>
                </span>
                {model.simulated && (
                  <TooltipProvider delayDuration={200}>
                    <Tooltip label={t.simulatedHint}>
                      <span
                        tabIndex={0}
                        aria-label={`${t.simulatedModel}. ${t.simulatedHint}`}
                        className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:bg-violet-500/15 dark:text-violet-300"
                      >
                        <FlaskConical aria-hidden className="size-3" /> {t.simulatedModel}
                      </span>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label={t.close}
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="size-4" />
            </Dialog.Close>
          </header>

          {loading ? (
            <Comparing t={t} />
          ) : result ? (
            <div key="result" className="min-h-0 flex-1 space-y-7 overflow-y-auto px-5 py-6">
              <section aria-label={t.compatibility} className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
                <div className="animate-in fade-in zoom-in-75 duration-500 motion-reduce:animate-none">
                  <ScoreRing percent={percent} />
                </div>
                <div {...enter(250)}>
                  {result.simulated && <SimulatedBadge t={t} />}
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t.compatibility}</p>
                  <p className="mt-1 text-lg font-semibold leading-snug text-slate-900 dark:text-slate-100">{t.summary(met, partial, requirements.length)}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{t.howCalculated}</p>
                </div>
              </section>
              {groups.map((group) => (
                <RequirementList key={group.status} {...group} fixed={fixed} onFix={fix} undoLabel={text.undo} t={t} />
              ))}
              <section>
                <div {...enter(rewritesDelay)}>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.rewrites}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{rewrites.length > 0 ? t.rewritesHint : t.noRewrites}</p>
                </div>
                <ul className="mt-3 space-y-3">
                  {rewrites.map((item, index) => (
                    <RewriteCard
                      key={item.lineId}
                      item={item}
                      delay={rewritesDelay + (index + 1) * STEP}
                      undoLabel={text.undo}
                      onUndo={applied[item.lineId]}
                      onApply={() => apply(item)}
                      onDismiss={() => setDismissed((list) => [...list, item.lineId])}
                      t={t}
                    />
                  ))}
                </ul>
              </section>

              {/* Con la misma oferta: el porcentaje se recalcula sobre el CV tal como está ahora. */}
              <div className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
                {changed && <p className="text-sm text-muted-foreground">{t.outdated}</p>}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant={changed ? "default" : "outline"} disabled={!!missing} onClick={analyze}>
                    <RotateCw /> {t.reanalyze}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setResult(null)}>
                    <ArrowLeft /> {t.again}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="min-h-0 flex-1 animate-in fade-in duration-300 space-y-5 overflow-y-auto px-5 py-5">
                <label className="block">
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{t.jobLabel}</span>
                  <Textarea
                    value={job}
                    maxLength={JOB_MAX}
                    onChange={(event) => setJob(event.target.value)}
                    placeholder={t.jobPlaceholder}
                    className="mt-1.5 min-h-[200px]"
                  />
                  <span className="mt-1 block text-right text-xs tabular-nums text-muted-foreground">
                    {length} / {JOB_MAX}
                  </span>
                </label>

                <section>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.rulesTitle}</h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {t.rules.map((rule) => (
                      <li key={rule} className="flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-300" /> {rule}
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <ShieldCheck className="size-4 text-blue-600 dark:text-blue-300" /> {t.privacyTitle}
                  </h3>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{t.privacySent}</p>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{t.privacyNotSent}</p>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                    {t.privacyGoogle}{" "}
                    <a
                      href="https://ai.google.dev/gemini-api/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-blue-700 underline underline-offset-4 dark:text-blue-300"
                    >
                      {t.privacyTerms}
                    </a>
                  </p>
                  <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                    <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-blue-600" />
                    {t.consent}
                  </label>
                </section>
              </div>

              <footer className="border-t border-slate-200 px-5 py-4 dark:border-slate-800">
                <Button type="button" disabled={!!missing} onClick={analyze} className="w-full bg-blue-600 text-white hover:bg-blue-700">
                  <Sparkles /> {t.analyze}
                </Button>
                <p aria-live="polite" className="mt-2 min-h-5 text-center text-sm text-muted-foreground">
                  {missing}
                </p>
              </footer>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function SimulatedBadge({ t }: { t: UIText["analysis"] }) {
  return <span className="mb-2 inline-block rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-700 dark:text-slate-200">{t.simulated}</span>
}
