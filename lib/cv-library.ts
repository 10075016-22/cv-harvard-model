import { openDB, type DBSchema, type IDBPDatabase } from "idb"
import type { CVData } from "@/types/cv"

// Biblioteca de CVs en IndexedDB: las versiones y los PDF adjuntos.
// Es la única pieza que sabe dónde se guardan. Si algún día hay cuentas, se cambia
// por una implementación contra el servidor con estas mismas funciones.

export type Attachment = { id: string; name: string; size: number; pages: number }

export type StoredCV = {
  id: string
  name: string
  data: CVData
  updatedAt: number
  attachments: Attachment[]
  /** false: los adjuntos se conservan, pero no se añaden al descargar. */
  includeAttachments: boolean
}

interface LibraryDB extends DBSchema {
  cvs: { key: string; value: StoredCV }
  // El contenido va aparte: así guardar el texto no reescribe varios megas en cada cambio.
  files: { key: string; value: Uint8Array }
}

let connection: Promise<IDBPDatabase<LibraryDB>> | null = null
const db = () =>
  (connection ??= openDB<LibraryDB>("cvit", 1, {
    upgrade(database) {
      database.createObjectStore("cvs")
      database.createObjectStore("files")
    },
  }))

export const newId = () => crypto.randomUUID()

/** Todas las versiones, la más reciente primero. */
export const listCVs = async () => (await (await db()).getAll("cvs")).sort((a, b) => b.updatedAt - a.updatedAt)
export const getCV = async (id: string) => (await db()).get("cvs", id)
export const putCV = async (cv: StoredCV) => void (await (await db()).put("cvs", cv, cv.id))
export const deleteCV = async (id: string) => (await db()).delete("cvs", id)
export const getFile = async (id: string) => (await db()).get("files", id)
export const putFile = async (id: string, bytes: Uint8Array) => void (await (await db()).put("files", bytes, id))

/**
 * Borra los archivos que ya no usa ninguna versión. Se hace al abrir el editor y no al
 * eliminar, para que "Deshacer" siempre pueda recuperarlos.
 */
export async function cleanFiles(cvs: StoredCV[]) {
  const used = new Set(cvs.flatMap((cv) => cv.attachments.map((file) => file.id)))
  const database = await db()
  for (const key of await database.getAllKeys("files")) if (!used.has(key)) await database.delete("files", key)
}
