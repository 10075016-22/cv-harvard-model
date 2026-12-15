// Lectura y unión de PDF en el navegador. La librería pesa, así que se carga solo al usarla.
const loadLibrary = () => import("@cantoo/pdf-lib")

const MB = 1024 * 1024
export const MAX_FILE = 10 * MB
export const MAX_TOTAL = 25 * MB

export type AttachmentProblem = "type" | "size" | "total" | "protected" | "broken"

export const formatSize = (bytes: number, locale: string) =>
  bytes < MB
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / MB).toLocaleString(locale, { maximumFractionDigits: 1 })} MB`

/** Comprueba que el archivo se pueda unir y cuenta sus páginas. */
export async function readPdf(file: File): Promise<{ bytes: Uint8Array; pages: number } | AttachmentProblem> {
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return "type"
  if (file.size > MAX_FILE) return "size"
  const { PDFDocument } = await loadLibrary()
  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    // Con ignoreEncryption se abre para poder distinguir "protegido" de "dañado".
    const document = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })
    if (document.isEncrypted) return "protected"
    const pages = document.getPageCount()
    return pages > 0 ? { bytes, pages } : "broken"
  } catch {
    return "broken"
  }
}

/** Añade los documentos, en orden, después de la última página del CV. */
export async function appendPdfs(cv: Blob, files: Uint8Array[]) {
  const { PDFDocument } = await loadLibrary()
  const result = await PDFDocument.load(await cv.arrayBuffer(), { updateMetadata: false })
  for (const bytes of files) {
    const source = await PDFDocument.load(bytes, { updateMetadata: false })
    try {
      // Los formularios rellenados se convierten en contenido fijo: si no, sus datos se perderían al copiar.
      source.getForm().flatten()
    } catch {
      // Sin formulario, o con uno que no se puede convertir: se copian las páginas tal cual.
    }
    for (const page of await result.copyPages(source, source.getPageIndices())) result.addPage(page)
  }
  return new Blob([(await result.save()) as Uint8Array<ArrayBuffer>], { type: "application/pdf" })
}
