import { z } from "zod"
import { dateRange, printableEntries, splitBullets } from "@/lib/cv-format"
import type { CVData } from "@/types/cv"

// Reglas del análisis contra una vacante. El modelo propone; aquí se comprueba con código
// que cada afirmación salga de los textos reales y se calcula la compatibilidad.

export const JOB_MIN = 120
export const JOB_MAX = 12_000

export const analysisRequestSchema = z.object({
  locale: z.enum(["es", "en"]),
  job: z.string().trim().min(JOB_MIN).max(JOB_MAX),
  // Solo texto profesional: sin nombre, contacto, foto ni referencias (ver buildAnalysisInput).
  context: z.string().max(12_000),
  lines: z.array(z.object({ id: z.string().max(24), text: z.string().min(1).max(4_000) })).min(1).max(150),
})
export type AnalysisRequest = z.infer<typeof analysisRequestSchema>

const fixSchema = z.object({ kind: z.enum(["skill", "language", "none"]), group: z.string(), items: z.array(z.string()) })

/** Lo que devuelve el modelo, antes de comprobarlo. */
export const modelOutputSchema = z.object({
  isJobPosting: z.boolean(),
  requirements: z.array(
    z.object({
      label: z.string(),
      jobQuote: z.string(),
      optional: z.boolean(),
      status: z.enum(["met", "partial", "missing"]),
      cvQuote: z.string(),
      advice: z.string(),
      // Opcional para no rechazar una respuesta entera si el modelo lo omite.
      fix: fixSchema.optional(),
    })
  ),
  rewrites: z.array(z.object({ lineId: z.string(), suggestion: z.string(), reason: z.string() })),
})
export type ModelOutput = z.infer<typeof modelOutputSchema>


/** Cambio de un clic para un requisito que falta. Solo añade a listas (Habilidades, Idiomas): lo que la persona confirma que tiene. */
export type CVFix = { kind: "skill"; group: string; items: string[] } | { kind: "language"; language: string; level: string }
export type Requirement = { label: string; optional: boolean; status: "met" | "partial" | "missing"; cvQuote: string; advice: string; fix?: CVFix }
/** Modelo que responde, para mostrarlo en el panel. simulated: en desarrollo, sin llamar a la IA. */
export type AnalysisModel = { name: string; simulated: boolean }
export type Rewrite = { lineId: string; original: string; suggestion: string; reason: string }
export type Analysis = { requirements: Requirement[]; rewrites: Rewrite[]; met: number; partial: number; total: number; percent: number; /** Solo en desarrollo: no viene de la IA. */ simulated?: boolean }

/** quota: límite agotado (de Gemini o propio). unavailable: sin configurar o key rechazada. busy: fallo pasajero. */
export type AnalysisErrorCode = "quota" | "unavailable" | "busy" | "invalid" | "not_job"

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/** Quita nombre, emails, enlaces y teléfonos que la persona haya escrito dentro de un texto libre. */
function redact(text: string, name: string) {
  let result = text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[…]")
    .replace(/(?:https?:\/\/|www\.)\S+/gi, "[…]")
    .replace(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?){2}\d{3,4}\b/g, "[…]")
  if (name.trim().length > 3) result = result.replace(new RegExp(escapeRegExp(name.trim()), "gi"), "[…]")
  return result
}

const CONTEXT_LABELS = {
  es: { title: "Cargo", total: "Experiencia total según las fechas", job: "Trabajo", education: "Educación", skills: "Habilidades", language: "Idioma", certificate: "Certificación o curso", year: "año", years: "años", month: "mes", months: "meses" },
  en: { title: "Title", total: "Total experience according to the dates", job: "Job", education: "Education", skills: "Skills", language: "Language", certificate: "Certificate or course", year: "year", years: "years", month: "month", months: "months" },
} as const

const monthIndex = (date: string | undefined) => {
  const [year, month] = (date ?? "").split("-").map(Number)
  return year && month ? year * 12 + month - 1 : null
}

/** Meses trabajados, contando una sola vez los periodos que se solapan. */
export function monthsOfExperience(jobs: { startDate: string; endDate?: string; isCurrent: boolean }[], now = new Date()) {
  const today = now.getFullYear() * 12 + now.getMonth()
  const ranges = jobs
    .map((job) => [monthIndex(job.startDate), job.isCurrent ? today : monthIndex(job.endDate)] as const)
    .filter((range): range is readonly [number, number] => range[0] !== null && range[1] !== null && range[1] >= range[0])
    .sort((x, y) => x[0] - y[0])
  let total = 0
  let reached = -Infinity
  for (const [start, end] of ranges) {
    // El mes final cuenta entero, como en la hoja: "Ene – Mar" son tres meses.
    total += Math.max(0, end + 1 - Math.max(start, reached))
    reached = Math.max(reached, end + 1)
  }
  return total
}

/** Prepara lo único que sale del navegador. Las líneas con id son las que se pueden reescribir. */
export function buildAnalysisInput(data: CVData) {
  const { experience, education, skills, languages, complementary } = printableEntries(data)
  const locale = data.locale === "en" ? "en" : "es"
  const t = CONTEXT_LABELS[locale]
  const clean = (text: string) => redact(text, data.personalInfo.name)
  const duration = (months: number) =>
    [
      months >= 12 && `${Math.floor(months / 12)} ${months < 24 ? t.year : t.years}`,
      months % 12 > 0 && `${months % 12} ${months % 12 === 1 ? t.month : t.months}`,
    ]
      .filter(Boolean)
      .join(" ")
  const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(", ")

  const lines: AnalysisRequest["lines"] = []
  if (data.profile.trim()) lines.push({ id: "profile", text: clean(data.profile.trim()) })
  experience.forEach((item, entry) =>
    splitBullets(item.description).forEach((text, bullet) => lines.push({ id: `e${entry}.${bullet}`, text: clean(text) }))
  )

  const total = duration(monthsOfExperience(experience))
  const context = [
    data.personalInfo.title && `${t.title}: ${data.personalInfo.title}`,
    total && `${t.total}: ${total}`,
    ...experience.map((item, entry) => {
      const time = duration(monthsOfExperience([item]))
      return `${t.job} e${entry}: ${join(item.position, item.company, dateRange(item, locale))}${time ? ` (${time})` : ""}`
    }),
    ...education.map((item) => `${t.education}: ${join(item.degree, item.institution, dateRange(item, locale), item.description)}`),
    ...skills.map((item) => `${t.skills}: ${item.category}: ${item.items.join(", ")}`),
    ...languages.map((item) => `${t.language}: ${item.language} ${item.level}`),
    ...complementary.map((item) => `${t.certificate}: ${join(item.title, item.institution, item.type, dateRange(item, locale))}`),
  ]
    .filter((line): line is string => !!line)
    .map(clean)
    .join("\n")

  return { context, lines }
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[“”«»"'’]/g, "")
    .replace(/\s+/g, " ")
    .trim()

/** Raíces de las palabras con contenido: "manteniendo" y "mantuve" comparten "mant". */
const stems = (text: string) =>
  new Set((normalize(text).match(/[a-z]+/g) ?? []).filter((word) => word.length >= 5).map((word) => word.slice(0, 4)))

const MAX_NEW_WORDS = 2

/**
 * true si la propuesta puede estar añadiendo datos: cifras, siglas o nombres que no están en la
 * línea original, palabras tomadas de la oferta, o demasiadas palabras nuevas para ser solo
 * un cambio de redacción. Prefiere descartar una propuesta buena antes que dejar pasar una inventada.
 */
export function addsFacts(original: string, suggestion: string, job: string) {
  const source = normalize(original)
  const numbers = (text: string) => text.match(/\d+(?:[.,]\d+)*/g) ?? []
  const known = new Set(numbers(original))
  if (numbers(suggestion).some((number) => !known.has(number))) return true

  const hasNewName = suggestion
    .split(/[\s,;:()/]+/)
    .map((word) => word.replace(/^[^\p{L}\d]+|[^\p{L}\d+#]+$/gu, ""))
    .some((word, index) => {
      const isName = /[A-ZÁÉÍÓÚÑ]/.test(index === 0 ? word.slice(1) : word) || /\p{L}[.+#]/u.test(word)
      return word.length > 1 && isName && !source.includes(normalize(word))
    })
  if (hasNewName) return true

  const before = stems(original)
  const wanted = stems(job)
  const added = [...stems(suggestion)].filter((stem) => !before.has(stem))
  return added.length > MAX_NEW_WORDS || added.some((stem) => wanted.has(stem))
}

const short = (text: string, max: number) => {
  const value = text.replace(/\s+/g, " ").trim()
  return value.length > 0 && value.length <= max ? value : ""
}

/** Lo que el CV ya dice de sí mismo, sacado del contexto enviado: para no proponer lo que ya está. */
function cvFacts(request: AnalysisRequest) {
  const labels = CONTEXT_LABELS[request.locale]
  const lines = request.context.split("\n")
  const skillLines = lines.filter((line) => line.startsWith(`${labels.skills}: `)).map((line) => line.slice(labels.skills.length + 2))
  return {
    listed: normalize(skillLines.join("\n")),
  }
}

/** Convierte la acción que propone el modelo en una que se puede aplicar, o la descarta. */
function toFix(fix: z.infer<typeof fixSchema> | undefined, facts: ReturnType<typeof cvFacts>): CVFix | undefined {
  if (!fix) return undefined
  const group = short(fix.group, 40)
  switch (fix.kind) {
    case "language": {
      const level = short(fix.items[0] ?? "", 30)
      return group && level ? { kind: "language", language: group, level } : undefined
    }
    case "skill": {
      const items = [...new Set(fix.items.map((item) => short(item, 40)).filter((item) => item && !facts.listed.includes(normalize(item))))].slice(0, 6)
      return group && items.length > 0 ? { kind: "skill", group, items } : undefined
    }
    default:
      return undefined
  }
}

/** Mejoras de redacción: solo las que cambian la forma, nunca los hechos. */
function verifyRewrites(output: { lineId: string; suggestion: string; reason: string }[], request: AnalysisRequest, forbidden: string): Rewrite[] {
  const originals = new Map(request.lines.map((line) => [line.id, line.text]))
  const used = new Set<string>()
  return output.flatMap((item): Rewrite[] => {
    const original = originals.get(item.lineId)
    const suggestion = item.suggestion.replace(/\s*\n\s*/g, " ").trim().replace(/^[•\-*·]\s*/, "")
    if (!original || !suggestion || used.has(item.lineId) || original.includes("[…]")) return []
    // Una marca de simulación jamás puede entrar en el CV.
    if (/simulad|simulated/i.test(suggestion)) return []
    if (normalize(original) === normalize(suggestion) || addsFacts(original, suggestion, forbidden)) return []
    used.add(item.lineId)
    return [{ lineId: item.lineId, original, suggestion, reason: item.reason.trim() }]
  })
}

/** Comprueba la respuesta del modelo contra los textos reales y calcula la compatibilidad. */
export function verifyAnalysis(output: ModelOutput, request: AnalysisRequest): Analysis {
  const job = normalize(request.job)
  const cv = normalize([request.context, ...request.lines.map((line) => line.text)].join("\n"))
  const seen = new Set<string>()
  const facts = cvFacts(request)

  const requirements = output.requirements.flatMap((item): Requirement[] => {
    const quote = normalize(item.jobQuote)
    const label = item.label.trim()
    // Un requisito que no está literalmente en la oferta, o repetido, no cuenta.
    if (!label || quote.length < 2 || !job.includes(quote) || seen.has(normalize(label))) return []
    seen.add(normalize(label))
    // Solo cuenta como cubierto si la prueba citada existe de verdad en el CV.
    const evidence = normalize(item.cvQuote)
    const proven = item.status !== "missing" && evidence.length > 1 && cv.includes(evidence)
    return [
      {
        label,
        optional: item.optional,
        status: proven ? item.status : "missing",
        // Sin la referencia interna de cada trabajo ("Trabajo e6:"), que solo sirve al modelo.
        cvQuote: proven ? item.cvQuote.trim().replace(/ e\d+(?=:)/g, "") : "",
        advice: item.advice.trim(),
        fix: proven && item.status === "met" ? undefined : toFix(item.fix, facts),
      },
    ]
  })

  const rewrites = verifyRewrites(output.rewrites, request, request.job)

  const met = requirements.filter((item) => item.status === "met").length
  const partial = requirements.filter((item) => item.status === "partial").length
  const total = requirements.length
  return { requirements, rewrites, met, partial, total, percent: total ? Math.round(((met + partial / 2) / total) * 100) : 0 }
}
