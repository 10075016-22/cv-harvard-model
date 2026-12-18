import type { AnalysisErrorCode, AnalysisRequest, ModelOutput } from "@/lib/cv-analysis"

// Imita a Gemini en desarrollo (GEMINI_SIMULATE=1) para trabajar en la interfaz sin gastar cuota.
// Compara palabras, no entiende el texto: sirve para ver pantallas, no para evaluar un CV.

/** Escribir "simular: limite", "simular: saturado" o "simular: construccion" en la oferta fuerza ese error. */
const FORCED: Record<string, AnalysisErrorCode> = { limite: "quota", saturado: "busy", construccion: "unavailable" }

export const simulationEnabled = () => process.env.NODE_ENV === "development" && process.env.GEMINI_SIMULATE === "1"

const words = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .match(/[a-z0-9+#.]{3,}/g)
    ?.map((word) => word.replace(/\.+$/, "").slice(0, 6)) ?? []

const COMMON = new Set(words("experiencia experience años years menos least manejo conocimientos knowledge nivel level requisitos con para the and with"))

const wait = () => new Promise((resolve) => setTimeout(resolve, 2200))

export async function simulate(request: AnalysisRequest): Promise<ModelOutput | AnalysisErrorCode> {
  await wait()
  const forced = request.job.match(/simular:\s*(\w+)/i)?.[1].toLowerCase()
  if (forced && FORCED[forced]) return FORCED[forced]

  const en = request.locale === "en"
  const cvLines = [...request.lines.map((line) => line.text), ...request.context.split("\n")]
  const optionalFrom = request.job.search(/deseable|valorable|nice to have|preferred/i)

  // Cada viñeta de la oferta es un requisito; sin viñetas, cada frase.
  const bullets = request.job.split("\n").filter((line) => /^\s*[-•*]/.test(line))
  const fragments = (bullets.length > 0 ? bullets : request.job.split(/[.\n]/))
    .map((line) => line.replace(/^\s*[-•*]\s*/, "").replace(/\.\s*$/, "").trim())
    .filter((line) => line.length > 3)
    .slice(0, 12)

  const requirements = fragments.map((fragment) => {
    const wanted = words(fragment).filter((word) => !COMMON.has(word))
    const scored = cvLines.map((line) => ({ line, hits: wanted.filter((word) => words(line).includes(word)).length }))
    const best = scored.reduce((top, item) => (item.hits > top.hits ? item : top), { line: "", hits: 0 })
    const status = best.hits === 0 ? "missing" : best.hits >= wanted.length * 0.75 ? "met" : "partial"
    return {
      label: fragment.length > 70 ? `${fragment.slice(0, 67)}…` : fragment,
      jobQuote: fragment,
      optional: optionalFrom >= 0 && request.job.indexOf(fragment) > optionalFrom,
      status: status as "met" | "partial" | "missing",
      cvQuote: best.line.slice(0, 140),
      advice: en
        ? "Simulated text. If you have this, add it to Skills and mention where you used it in Experience."
        : "Texto simulado. Si lo tienes, añádelo en Habilidades y menciona en Experiencia dónde lo usaste.",
      // Nada simulado puede acabar en un CV real: sin botones de añadir.
      fix: { kind: "none" as const, group: "", items: [] },
    }
  })

  // Nunca propone textos: aplicarlos metería contenido inventado en un CV que se puede enviar de verdad.
  return { isJobPosting: true, requirements, rewrites: [] }
}
