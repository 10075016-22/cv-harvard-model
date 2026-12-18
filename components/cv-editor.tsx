"use client"

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, useWatch, type FieldErrors, type Resolver } from "react-hook-form"
import Link from "next/link"
import { Toaster, toast } from "sonner"
import { useTheme } from "next-themes"
import { ChevronsDownUp, ChevronsUpDown, CircleCheck, Copy, Download, Eraser, Loader2, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Wordmark } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { Form } from "@/components/ui/form"
import { AttachmentsSection } from "@/components/attachments-section"
import { VersionSwitcher } from "@/components/version-switcher"
import { AnalysisPanel } from "@/components/analysis-panel"
import { CVFormSections, SECTIONS, setSectionsOpen, type SectionId } from "@/components/cv-form"
import { CVPreviewPane } from "@/components/cv-preview"
import { Vit } from "@/components/vit"
import { createEmptyCV, cvSchemas, normalizeCV, type CVData, type CVLocale } from "@/types/cv"
import { fileBaseName, isBlankCV, printableEntries, resolveLocale, safeFileName, splitBullets } from "@/lib/cv-format"
import type { AnalysisModel, CVFix, Rewrite } from "@/lib/cv-analysis"
import { getFile } from "@/lib/cv-library"
import { downloadBlob, loadActiveId, loadDraft } from "@/lib/cv-storage"
import { appendPdfs } from "@/lib/pdf-attachments"
import { openLibrary, useCVLibrary, type Library } from "@/lib/use-cv-library"
import { ui } from "@/lib/i18n"
import { rememberLocale } from "@/lib/locale"
import { isHexColor, resolveTemplateId, templateHasReferences } from "@/lib/cv-templates"
import { cn } from "@/lib/utils"

/** Una sección cuenta como completa cuando tiene lo mínimo para aparecer en el CV. */
function completedSections(data: CVData): Record<Exclude<SectionId, "attachments">, boolean> {
  const entries = printableEntries(data)
  return {
    contact: !!(data.personalInfo.name && data.personalInfo.email && data.personalInfo.phone),
    profile: !!data.profile.trim(),
    experience: entries.experience.length > 0,
    education: entries.education.length > 0,
    skills: entries.skills.length > 0,
    complementary: entries.complementary.length > 0,
    languages: entries.languages.length > 0,
    references: entries.references.length > 0,
  }
}

type LocalCV = { name: string; data: CVData }

const LOCAL_CV_KEY = "cv-harvard:local-cv"
const LOCAL_SNAPSHOT_KEY = "cv-harvard:local-cv-snapshot"

const DOWNLOAD_TOAST = "download"
const LOCAL_VERSION_KEY = "cv-harvard:local-cv-version"

/** Recuerda qué archivo local está cargado, con qué contenido y en qué versión, para detectar cuándo cambia en disco. */
function rememberLocal(file: LocalCV, versionId: string) {
  window.localStorage.setItem(LOCAL_CV_KEY, file.name)
  window.localStorage.setItem(LOCAL_SNAPSHOT_KEY, JSON.stringify(file.data))
  window.localStorage.setItem(LOCAL_VERSION_KEY, versionId)
}

/** El archivo solo se sincroniza con la versión donde se cargó: nunca pisa otra. */
const isLinkedVersion = (versionId: string | null) => {
  const linked = window.localStorage.getItem(LOCAL_VERSION_KEY)
  return !linked || linked === versionId
}

const changedOnDisk = (file: LocalCV) => JSON.stringify(file.data) !== window.localStorage.getItem(LOCAL_SNAPSHOT_KEY)

/** Aviso de la descarga: el mismo Vit trabaja mientras se genera el PDF y celebra al terminar. */
function showDownload(text: string, done: boolean) {
  toast(
    <span className="flex items-center gap-3">
      <Vit action={done ? "celebrate" : "work"} loop={!done} className="-my-2 w-14" />
      {text}
    </span>,
    { id: DOWNLOAD_TOAST, duration: done ? 4000 : Infinity }
  )
}

export function CVEditor({
  localCVs = [],
  initialLocale = "es",
  analysis = null,
}: {
  localCVs?: LocalCV[]
  initialLocale?: CVLocale
  /** Muestra la comparación con una vacante (necesita la API de Gemini configurada). */
  /** Modelo de IA que hace el análisis y si se simula; null si está apagado. */
  analysis?: AnalysisModel | null
}) {
  // El borrador vive en localStorage, que no existe en el servidor: se lee tras montar.
  const [initial, setInitial] = useState<{ data: CVData; library: Library } | null>(null)
  const started = useRef(false)

  useEffect(() => {
    // En desarrollo React ejecuta este efecto dos veces; la biblioteca se abre una sola.
    if (started.current) return
    started.current = true

    const draft = loadDraft()
    const hasDraft = !!draft && !isBlankCV(draft)
    // En desarrollo: el archivo local enlazado es el último elegido; si no hay, el que coincide
    // con lo guardado (mismo nombre e idioma); y con el formulario vacío, el primero.
    const remembered = window.localStorage.getItem(LOCAL_CV_KEY)
    const linked =
      localCVs.find((file) => file.name === remembered) ??
      (hasDraft
        ? localCVs.find((file) => file.data.personalInfo.name === draft.personalInfo.name && file.data.locale === draft.locale)
        : localCVs[0])

    // El archivo manda cuando aún no hay nada, o cuando cambió en disco y la versión abierta es la suya.
    const useLocal = !!linked && (loadActiveId() ? isLinkedVersion(loadActiveId()) && changedOnDisk(linked) : !hasDraft || changedOnDisk(linked))
    const base = useLocal ? linked.data : draft

    // Plantilla elegida en la página de inicio: /editor?template=modern
    const params = new URLSearchParams(window.location.search)
    const template = params.get("template")
    const color = params.get("color")
    if (template) window.history.replaceState(null, "", window.location.pathname)

    // Un CV nuevo empieza en el idioma elegido; uno ya empezado conserva el suyo.
    openLibrary(base, { ...createEmptyCV(), locale: initialLocale }, ui[initialLocale].versions.first).then(({ library, data }) => {
      if (useLocal) rememberLocal(linked, library.activeId)
      const styled = template ? { ...data, template: resolveTemplateId(template), ...(isHexColor(color) ? { color } : null) } : data
      setInitial({ library, data: styled })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!initial) return <div className="min-h-screen bg-slate-50 dark:bg-slate-950" />
  return <Editor initialData={initial.data} library={initial.library} localCVs={localCVs} initialLocale={initialLocale} analysis={analysis} />
}

function Editor({
  initialData,
  library: initialLibrary,
  localCVs: initialLocalCVs,
  initialLocale,
  analysis,
}: {
  initialData: CVData
  library: Library
  localCVs: LocalCV[]
  initialLocale: CVLocale
  analysis: AnalysisModel | null
}) {
  // Un solo idioma para todo (interfaz y hoja): el que la persona eligió en el encabezado,
  // aquí o en la página de inicio. Solo cambia cuando ella lo cambia.
  const [locale, setUiLocale] = useState<CVLocale>(initialLocale)
  // El resolver lee el idioma actual para que los mensajes de validación salgan traducidos.
  const localeRef = useRef(initialLocale)
  const resolver = useCallback<Resolver<CVData>>(
    (values, context, options) => zodResolver(cvSchemas[localeRef.current])(values, context, options),
    []
  )
  const form = useForm<CVData>({ resolver, defaultValues: initialData })

  const values = useWatch({ control: form.control })
  const data = useMemo(() => normalizeCV(values) ?? createEmptyCV(), [values])
  const previewData = useDeferredValue(data)
  const t = ui[locale]

  // El CV se dibuja siempre en el idioma elegido, también al cargar uno guardado en otro idioma.
  useEffect(() => {
    if (resolveLocale(data.locale) !== locale) form.setValue("locale", locale, { shouldDirty: true })
  }, [data.locale, locale, form])

  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === "dark"
  const [tab, setTab] = useState<"edit" | "preview">("edit")
  const [exporting, setExporting] = useState(false)
  const [allCollapsed, setAllCollapsed] = useState(false)
  const [activeSection, setActiveSection] = useState<SectionId>("contact")
  const navListRef = useRef<HTMLUListElement>(null)
  const clickedSection = useRef<{ id: SectionId; at: number } | null>(null)

  // La barra de secciones se desliza sola para que la sección activa quede siempre a la vista.
  useEffect(() => {
    const list = navListRef.current
    const link = list?.querySelector<HTMLElement>(`a[href="#${activeSection}"]`)
    if (!list || !link) return
    const offset = link.getBoundingClientRect().left - list.getBoundingClientRect().left
    list.scrollTo({ left: list.scrollLeft + offset - (list.clientWidth - link.offsetWidth) / 2, behavior: "smooth" })
  }, [activeSection])

  // Resalta en la barra la sección que está a la vista mientras se hace scroll.
  useEffect(() => {
    // Al final de la página las últimas secciones no pueden subir hasta la zona observada:
    // ahí manda la que se acaba de pulsar o, si se llegó con scroll, la última.
    const atEnd = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
    let pinned: SectionId | null = null
    const observer = new IntersectionObserver(
      (entries) => {
        if (pinned && atEnd()) return
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActiveSection(visible[0].target.id as SectionId)
      },
      // En móvil la cabecera lleva además las pestañas, así que la zona tapada por arriba es mayor.
      { rootMargin: `-${window.matchMedia("(min-width: 1024px)").matches ? 140 : 172}px 0px -55% 0px` }
    )
    SECTIONS.forEach(({ id }) => {
      const element = document.getElementById(id)
      if (element) observer.observe(element)
    })
    const handleScroll = () => {
      if (!atEnd()) {
        pinned = null
        return
      }
      const clicked = clickedSection.current
      if (clicked && performance.now() - clicked.at < 1500) pinned = clicked.id
      pinned ??= SECTIONS[SECTIONS.length - 1].id
      setActiveSection(pinned)
    }
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", handleScroll)
    }
  }, [])
  const [localCVs, setLocalCVs] = useState(initialLocalCVs)
  const [localName, setLocalName] = useState(() => window.localStorage.getItem(LOCAL_CV_KEY) ?? "")
  const [reloading, setReloading] = useState(false)

  useEffect(() => {
    localeRef.current = locale
    document.documentElement.lang = locale
    document.title = `Editor · ${ui[locale].appTitle}`
    // Si ya hay errores a la vista, se revalida para mostrarlos en el nuevo idioma.
    if (form.formState.submitCount > 0) form.trigger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale])

  const saveError = t.versions.saveError
  const library = useCVLibrary({
    initial: initialLibrary,
    data,
    locale,
    onOpen: (next) => {
      // Los "Deshacer" pendientes son de la otra versión: aplicarlos aquí mezclaría los dos CVs.
      toast.dismiss()
      form.reset(next)
    },
    onSaveError: useCallback(() => void toast.error(saveError, { id: "save-error" }), [saveError]),
  })
  const { attachments, includeAttachments } = library
  const included = includeAttachments ? attachments : []

  const removeVersion = (id: string) => {
    const name = library.items.find((item) => item.id === id)?.name ?? ""
    const undo = library.remove(id, t.versions.first)
    toast(t.versions.removed(name), { action: { label: t.undo, onClick: undo } })
  }

  const duplicateVersion = (id: string) => {
    const name = library.items.find((item) => item.id === id)?.name ?? ""
    library.duplicate(id, t.versions.copy)
    toast(t.versions.duplicated(name))
  }

  // Se recuerda para toda la app, incluida la página de inicio.
  const setLocale = (next: CVLocale) => {
    rememberLocale(next)
    setUiLocale(next)
  }

  /** Cambia una línea por la propuesta aceptada. Se busca por su texto, porque las entradas pueden haberse reordenado. */
  const applyRewrite = ({ lineId, original, suggestion }: Rewrite) => {
    const replace = (from: string, to: string) => {
      if (lineId === "profile") {
        if (form.getValues("profile").trim() !== from) return false
        form.setValue("profile", to, { shouldDirty: true })
        return true
      }
      const entries = form.getValues("experience")
      const index = entries.findIndex((entry) => splitBullets(entry.description).includes(from))
      if (index < 0) return false
      let done = false
      const description = entries[index].description
        .split("\n")
        .map((line) => {
          if (done || splitBullets(line)[0] !== from) return line
          done = true
          return to
        })
        .join("\n")
      form.setValue(`experience.${index}.description`, description, { shouldDirty: true })
      return true
    }
    return replace(original, suggestion) ? () => void replace(suggestion, original) : null
  }

  /** Añade a Habilidades o Idiomas lo que la persona confirma tener. Devuelve cómo deshacerlo, o null si ya estaba. */
  const applyFix = (fix: CVFix) => {
    const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
    if (fix.kind === "skill") {
      const previous = form.getValues("skills")
      const owned = previous.flatMap((group) => group.items)
      const items = fix.items.filter((item) => !owned.some((have) => same(have, item)))
      if (items.length === 0) return null
      const index = previous.findIndex((group) => same(group.category, fix.group))
      const blank = previous.findIndex((group) => !group.category.trim() && group.items.length === 0)
      const next =
        index >= 0
          ? previous.map((group, i) => (i === index ? { ...group, items: [...group.items, ...items] } : group))
          : blank >= 0
            ? previous.map((group, i) => (i === blank ? { category: fix.group, items } : group))
            : [...previous, { category: fix.group, items }]
      form.setValue("skills", next, { shouldDirty: true })
      return () => form.setValue("skills", previous, { shouldDirty: true })
    }
    const previous = form.getValues("languages")
    const index = previous.findIndex((item) => same(item.language, fix.language))
    if (index >= 0 && same(previous[index].level, fix.level)) return null
    const blank = previous.findIndex((item) => !item.language.trim() && !item.level.trim())
    const entry = { language: index >= 0 ? previous[index].language : fix.language, level: fix.level }
    const at = index >= 0 ? index : blank
    const next = at >= 0 ? previous.map((item, i) => (i === at ? entry : item)) : [...previous, entry]
    form.setValue("languages", next, { shouldDirty: true })
    return () => form.setValue("languages", previous, { shouldDirty: true })
  }

  const handleClear = () => {
    const previous = form.getValues()
    const files = attachments
    form.reset({ ...createEmptyCV(), locale })
    library.setAttachments(() => [])
    toast(t.cleared, {
      action: {
        label: t.undo,
        onClick: () => {
          form.reset(previous)
          library.setAttachments(() => files)
        },
      },
    })
  }

  const applyLocal = (file: LocalCV, message: string) => {
    const previous = form.getValues()
    rememberLocal(file, library.activeId)
    setLocalName(file.name)
    form.reset(file.data)
    toast(message, { action: { label: t.undo, onClick: () => form.reset(previous) } })
  }

  const handleLoadLocal = (name: string) => {
    const file = localCVs.find((item) => item.name === name)
    if (file) applyLocal(file, t.localLoaded(name))
  }

  const fetchLocalCVs = async () => {
    const response = await fetch("/api/local-cvs", { cache: "no-store" })
    if (!response.ok) throw new Error(String(response.status))
    const files = (await response.json()) as LocalCV[]
    setLocalCVs(files)
    return files
  }

  /** Vuelve a leer los JSON del disco y recarga el formulario y la vista previa, sin recargar la página. */
  const handleReloadLocal = async () => {
    setReloading(true)
    try {
      const files = await fetchLocalCVs()
      const file = files.find((item) => item.name === localName) ?? files[0]
      if (file) applyLocal(file, t.localReloaded(file.name))
    } catch (error) {
      console.error(error)
      toast.error(t.localReloadError)
    } finally {
      setReloading(false)
    }
  }

  // En desarrollo: al volver a la pestaña (por ejemplo, tras editar el JSON en el editor de código)
  // se comprueba si el archivo cargado cambió en disco y, si es así, se actualiza solo.
  const syncLocalRef = useRef<() => void>(() => {})
  // Se renueva tras cada render para que los avisos de foco usen siempre el estado más reciente.
  useEffect(() => {
    syncLocalRef.current = async () => {
      if (!localName || !isLinkedVersion(library.activeId) || document.visibilityState !== "visible") return
      try {
        const file = (await fetchLocalCVs()).find((item) => item.name === localName)
        if (file && changedOnDisk(file)) applyLocal(file, t.localReloaded(file.name))
      } catch {
        // Sin servidor de desarrollo no hay nada que sincronizar.
      }
    }
  })

  useEffect(() => {
    if (initialLocalCVs.length === 0) return
    const sync = () => syncLocalRef.current()
    window.addEventListener("focus", sync)
    document.addEventListener("visibilitychange", sync)
    return () => {
      window.removeEventListener("focus", sync)
      document.removeEventListener("visibilitychange", sync)
    }
  }, [initialLocalCVs.length])

  const handleDownload = async (valid: CVData) => {
    setExporting(true)
    showDownload(t.generating, false)
    try {
      // El motor de PDF pesa bastante: se carga solo cuando se va a descargar.
      const [{ pdf }, { CVDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/components/cv-document"),
      ])
      let blob = await pdf(<CVDocument data={valid} />).toBlob()
      if (included.length > 0) {
        const files: Uint8Array[] = []
        for (const file of included) {
          const bytes = await getFile(file.id).catch(() => undefined)
          // Mejor avisar que entregar un documento al que le falta algo.
          if (!bytes) {
            toast.dismiss(DOWNLOAD_TOAST)
            toast.error(t.attachments.missing(file.name))
            return
          }
          files.push(bytes)
        }
        blob = await appendPdfs(blob, files)
      }
      downloadBlob(blob, `${safeFileName(library.active.name) || fileBaseName(valid)}.pdf`)
      showDownload(t.pdfReady, true)
    } catch (error) {
      console.error(error)
      toast.dismiss(DOWNLOAD_TOAST)
      toast.error(t.pdfError)
    } finally {
      setExporting(false)
    }
  }

  const handleInvalid = (errors: FieldErrors<CVData>) => {
    toast.error(t.formHasErrors)
    setTab("edit")
    const first = SECTIONS.find((section) => section.errorKey && errors[section.errorKey])
    // Se espera un frame para que la columna de edición ya esté visible en móvil.
    if (first) requestAnimationFrame(() => document.getElementById(first.id)?.scrollIntoView({ behavior: "smooth", block: "start" }))
  }

  const completed = completedSections(data)
  const errors = form.formState.errors

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Toaster position="bottom-center" richColors closeButton theme={isDark ? "dark" : "light"} />

      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-3 px-4 max-[319px]:gap-1.5 max-[319px]:px-2 sm:px-6">
          <Link
            href="/"
            aria-label={t.backHome}
            title={t.backHome}
            className="rounded-lg text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-100"
          >
            <Wordmark />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="sr-only">{t.appTitle}</h1>
            <p className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
              <CircleCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" /> {t.autosaved}
            </p>
          </div>

          {localCVs.length > 0 && (
            <div className="hidden items-center gap-1.5 text-xs text-muted-foreground md:flex">
              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold uppercase tracking-wide text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                dev
              </span>
              <select
                aria-label={t.localCv}
                value={localCVs.some((file) => file.name === localName) ? localName : ""}
                onChange={(event) => handleLoadLocal(event.target.value)}
                className="h-8 rounded-md border border-slate-200 bg-transparent px-2 text-xs text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:text-slate-200"
              >
                <option value="" disabled>
                  {t.localCv}
                </option>
                {localCVs.map((file) => (
                  <option key={file.name} value={file.name}>
                    {file.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleReloadLocal}
                disabled={reloading}
                aria-label={t.localReload}
                title={t.localReload}
                className="flex size-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <RefreshCw className={cn("size-3.5", reloading && "animate-spin")} />
              </button>
            </div>
          )}

          <div role="group" aria-label={t.language} className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-sm font-medium">
            {(["es", "en"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={locale === option}
                onClick={() => setLocale(option)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                  locale === option ? "bg-white text-slate-900 shadow-sm dark:bg-slate-600 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                )}
              >
                {option}
              </button>
            ))}
          </div>
          <ThemeToggle labels={{ dark: t.darkMode, light: t.lightMode }} />
          <Button type="button" variant="ghost" size="sm" onClick={handleClear} aria-label={t.clear}>
            <Eraser /> <span className="hidden md:inline">{t.clear}</span>
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={exporting}
            aria-label={exporting ? t.generating : t.downloadPdf}
            onClick={form.handleSubmit(handleDownload, handleInvalid)}
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            {exporting ? <Loader2 className="animate-spin" /> : <Download />}
            <span className="hidden sm:inline">{exporting ? t.generating : t.downloadPdf}</span>
          </Button>
        </div>

        <div className="mx-auto flex max-w-[1500px] px-4 pb-2 sm:px-6 lg:hidden">
          <div role="tablist" className="grid w-full grid-cols-2 rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-sm font-medium">
            {(["edit", "preview"] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={tab === option}
                onClick={() => setTab(option)}
                className={cn(
                  "rounded-md py-1.5 transition-colors",
                  tab === option ? "bg-white text-slate-900 shadow-sm dark:bg-slate-600 dark:text-white" : "text-slate-500 dark:text-slate-400"
                )}
              >
                {option === "edit" ? t.tabEdit : t.tabPreview}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1500px] grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className={cn(tab === "preview" && "hidden lg:block")}>
          <div className="flex items-center justify-between gap-2 pb-2">
            <VersionSwitcher
              items={library.items}
              activeId={library.activeId}
              locale={locale}
              t={t}
              onSelect={library.select}
              onCreate={() => library.create(t.versions.create)}
              onDuplicate={duplicateVersion}
              onRename={library.rename}
              onRemove={removeVersion}
            />
            <Button type="button" variant="ghost" size="sm" className="shrink-0" onClick={() => duplicateVersion(library.activeId)}>
              <Copy /> {t.versions.duplicate}
            </Button>
          </div>
          <nav
            aria-label={t.sectionsNav}
            className="sticky top-[6.75rem] z-20 mb-4 bg-slate-50/95 py-2 backdrop-blur dark:bg-slate-950/95 lg:top-16"
          >
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <ul ref={navListRef} className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {SECTIONS.map(({ id, errorKey }) => {
                  const hasError = !!errorKey && !!errors[errorKey]
                  const active = activeSection === id
                  return (
                    <li key={id} className="shrink-0">
                      <a
                        href={`#${id}`}
                        onClick={() => {
                          clickedSection.current = { id, at: performance.now() }
                          setActiveSection(id)
                          setSectionsOpen(true, id)
                        }}
                        aria-current={active ? "location" : undefined}
                        className={cn(
                          "flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                          active
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-200"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "size-1.5 rounded-full transition-colors duration-200",
                            hasError ? "bg-red-500" : (id === "attachments" ? attachments.length > 0 : completed[id]) ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
                          )}
                        />
                        {t.nav[id]}
                        {hasError && <span className="sr-only">: {t.sectionHasErrors}</span>}
                      </a>
                    </li>
                  )
                })}
              </ul>
              <span aria-hidden className="h-5 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />
              <button
                type="button"
                onClick={() => {
                  setSectionsOpen(allCollapsed)
                  setAllCollapsed(!allCollapsed)
                }}
                aria-label={allCollapsed ? t.expandAll : t.collapseAll}
                title={allCollapsed ? t.expandAll : t.collapseAll}
                className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                {allCollapsed ? <ChevronsUpDown className="size-4" /> : <ChevronsDownUp className="size-4" />}
              </button>
            </div>
          </nav>

          {analysis && <AnalysisPanel key={library.activeId} model={analysis} data={data} locale={locale} t={t} onApply={applyRewrite} onFix={applyFix} />}

          <Form {...form}>
            <form noValidate onSubmit={(event) => event.preventDefault()}>
              <CVFormSections form={form} t={t} locale={locale} cvId={library.activeId}>
                <AttachmentsSection
                  files={attachments}
                  include={includeAttachments}
                  locale={locale}
                  t={t}
                  onChange={library.setAttachments}
                  onIncludeChange={library.setIncludeAttachments}
                />
              </CVFormSections>
            </form>
          </Form>
        </div>

        <aside className={cn("lg:sticky lg:top-20 lg:h-[calc(100vh-6.5rem)]", tab === "edit" && "hidden lg:block")}>
          <CVPreviewPane
            data={previewData}
            attachments={included}
            t={t}
            onTemplateChange={(id) => {
              form.setValue("template", id, { shouldDirty: true })
              // Que no parezca que se borraron al pasar a una plantilla que no las lleva.
              if (!templateHasReferences(id) && printableEntries(data).references.length > 0) toast(t.referencesHiddenToast)
            }}
            onColorChange={(color) => form.setValue("color", color, { shouldDirty: true })}
          />
        </aside>
      </main>
    </div>
  )
}
