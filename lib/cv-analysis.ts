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
    })
  ),
  rewrites: z.array(z.object({ lineId: z.string(), suggestion: z.string(), reason: z.string() })),
})
export type ModelOutput = z.infer<typeof modelOutputSchema>

export type Requirement = { label: string; optional: boolean; status: "met" | "partial" | "missing"; cvQuote: string; advice: string }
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

/** Comprueba la respuesta del modelo contra los textos reales y calcula la compatibilidad. */
export function verifyAnalysis(output: ModelOutput, request: AnalysisRequest): Analysis {
  const job = normalize(request.job)
  const cv = normalize([request.context, ...request.lines.map((line) => line.text)].join("\n"))
  const seen = new Set<string>()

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
      },
    ]
  })

  const originals = new Map(request.lines.map((line) => [line.id, line.text]))
  const used = new Set<string>()
  const rewrites = output.rewrites.flatMap((item): Rewrite[] => {
    const original = originals.get(item.lineId)
    const suggestion = item.suggestion.replace(/\s*\n\s*/g, " ").trim().replace(/^[•\-*·]\s*/, "")
    if (!original || !suggestion || used.has(item.lineId) || original.includes("[…]")) return []
    if (normalize(original) === normalize(suggestion) || addsFacts(original, suggestion, request.job)) return []
    used.add(item.lineId)
    return [{ lineId: item.lineId, original, suggestion, reason: item.reason.trim() }]
  })

  const met = requirements.filter((item) => item.status === "met").length
  const partial = requirements.filter((item) => item.status === "partial").length
  const total = requirements.length
  return { requirements, rewrites, met, partial, total, percent: total ? Math.round(((met + partial / 2) / total) * 100) : 0 }
}
