import type { PDFArray, PDFPage } from "@cantoo/pdf-lib"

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

/**
 * Lleva una página al tamaño de las del CV, centrada y sin deformarla. Las apaisadas siguen apaisadas.
 * Se transforma la página en vez de dibujarla dentro de otra para conservar sus enlaces.
 */
function fitPage(lib: Awaited<ReturnType<typeof loadLibrary>>, page: PDFPage, sheet: { width: number; height: number }) {
  const box = page.getCropBox()
  const sideways = Math.abs(page.getRotation().angle) % 180 === 90
  const landscape = sideways ? box.height > box.width : box.width > box.height
  // Las medidas de la página van sin girar: si el visor la gira, ancho y alto se intercambian.
  const [width, height] = landscape !== sideways ? [sheet.height, sheet.width] : [sheet.width, sheet.height]
  const scale = Math.min(width / box.width, height / box.height)
  const dx = (width - box.width * scale) / 2 - box.x * scale
  const dy = (height - box.height * scale) / 2 - box.y * scale

  const { context } = page.doc
  const start = context.contentStream([
    lib.pushGraphicsState(),
    lib.concatTransformationMatrix(scale, 0, 0, scale, dx, dy),
    // Lo que estaba recortado en el original sigue sin verse en los márgenes nuevos.
    lib.rectangle(box.x, box.y, box.width, box.height),
    lib.clip(),
    lib.endPath(),
  ])
  page.node.wrapContentStreams(context.register(start), context.register(context.contentStream([lib.popGraphicsState()])))

  const move = (list: PDFArray | undefined) => {
    for (let i = 0; list && i < list.size(); i++) {
      list.set(i, lib.PDFNumber.of(list.lookup(i, lib.PDFNumber).asNumber() * scale + (i % 2 === 0 ? dx : dy)))
    }
  }
  const annotations = page.node.Annots()
  for (let i = 0; annotations && i < annotations.size(); i++) {
    const annotation = annotations.lookupMaybe(i, lib.PDFDict)
    move(annotation?.lookupMaybe(lib.PDFName.of("Rect"), lib.PDFArray))
    move(annotation?.lookupMaybe(lib.PDFName.of("QuadPoints"), lib.PDFArray))
  }

  page.node.delete(lib.PDFName.of("UserUnit"))
  page.setMediaBox(0, 0, width, height)
  page.setCropBox(0, 0, width, height)
  page.setBleedBox(0, 0, width, height)
  page.setTrimBox(0, 0, width, height)
  page.setArtBox(0, 0, width, height)
}

/** Añade los documentos, en orden y al tamaño de página del CV, después de su última página. */
export async function appendPdfs(cv: Blob, files: Uint8Array[]) {
  const lib = await loadLibrary()
  const { PDFDocument } = lib
  const result = await PDFDocument.load(await cv.arrayBuffer(), { updateMetadata: false })
  const sheet = result.getPage(0).getSize()
  for (const bytes of files) {
    const source = await PDFDocument.load(bytes, { updateMetadata: false })
    try {
      // Los formularios rellenados se convierten en contenido fijo: si no, sus datos se perderían al copiar.
      source.getForm().flatten()
    } catch {
      // Sin formulario, o con uno que no se puede convertir: se copian las páginas tal cual.
    }
    for (const page of await result.copyPages(source, source.getPageIndices())) {
      fitPage(lib, page, sheet)
      result.addPage(page)
    }
  }
  return new Blob([(await result.save()) as Uint8Array<ArrayBuffer>], { type: "application/pdf" })
}
