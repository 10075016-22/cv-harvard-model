/**
 * Interruptor del análisis con IA. Solo se activa con AI_ANALYSIS_ENABLED=1 (en el servidor):
 * sin la variable, no se muestra en la web y la ruta no llama a Gemini aunque haya una key.
 */
export const aiAnalysisEnabled = () => process.env.AI_ANALYSIS_ENABLED?.trim() === "1"

/** Modelos de Gemini en orden: si el primero está saturado o no contesta a tiempo, se prueba el siguiente. */
export const analysisModels = () => [...new Set([process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"])]

/** Lo que ve la persona en el panel: el modelo principal y si se está simulando (GEMINI_SIMULATE=1 en desarrollo); null si el análisis está apagado. */
export const analysisModelLabel = () =>
  aiAnalysisEnabled() ? { name: analysisModels()[0], simulated: process.env.NODE_ENV === "development" && process.env.GEMINI_SIMULATE === "1" } : null
