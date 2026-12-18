import { analysisRequestSchema, verifyAnalysis, type AnalysisErrorCode } from "@/lib/cv-analysis"
import { aiAnalysisEnabled } from "@/lib/ai-switch"
import { simulate, simulationEnabled } from "@/lib/analysis-simulator"
import { AnalysisError, askGemini } from "@/lib/gemini"
import { allowRequest } from "@/lib/rate-limit"

export const maxDuration = 60

const STATUS: Record<AnalysisErrorCode, number> = { invalid: 400, not_job: 422, quota: 429, busy: 502, unavailable: 503 }
const fail = (code: AnalysisErrorCode) => Response.json({ error: code }, { status: STATUS[code] })

/** Compara el CV con una vacante. No guarda nada: ni el CV, ni la oferta, ni el resultado. */
export async function POST(request: Request) {
  if (!aiAnalysisEnabled()) return fail("unavailable")

  // Solo desde la propia web: evita que otras páginas gasten la cuota.
  const origin = request.headers.get("origin")
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host")) return fail("invalid")

  const body = analysisRequestSchema.safeParse(await request.json().catch(() => null))
  if (!body.success) return fail("invalid")
  const data = body.data
  if (simulationEnabled()) {
    const output = await simulate(data)
    if (typeof output === "string") return fail(output)
    const analysis = verifyAnalysis(output, data)
    return analysis.total === 0 ? fail("not_job") : Response.json({ ...analysis, simulated: true })
  }

  if (!process.env.GEMINI_API_KEY?.trim()) return fail("unavailable")

  const client = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local"
  if (!allowRequest(client)) return fail("quota")

  try {
    const output = await askGemini(data)
    const analysis = verifyAnalysis(output, data)
    if (!output.isJobPosting || analysis.total === 0) return fail("not_job")
    return Response.json(analysis)
  } catch (error) {
    return fail(error instanceof AnalysisError ? error.code : "busy")
  }
}
