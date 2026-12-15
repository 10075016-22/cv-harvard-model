/**
 * Interruptor del análisis con IA. Solo se activa con AI_ANALYSIS_ENABLED=1 (en el servidor):
 * sin la variable, no se muestra en la web y la ruta no llama a Gemini aunque haya una key.
 */
export const aiAnalysisEnabled = () => process.env.AI_ANALYSIS_ENABLED?.trim() === "1"
