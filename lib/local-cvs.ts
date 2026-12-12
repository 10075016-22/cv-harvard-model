import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { normalizeCV, type CVData } from "@/types/cv"

export type LocalCV = { name: string; data: CVData }

/**
 * Solo en desarrollo: lee los CVs que tengas en data/*.json para el selector "dev" del editor.
 * La carpeta data/ está en .gitignore y en producción esta función no lee nada,
 * así que tus datos no salen de tu equipo.
 */
export async function loadLocalCVs(): Promise<LocalCV[]> {
  if (process.env.NODE_ENV !== "development") return []
  const dir = path.join(process.cwd(), "data")
  try {
    const names = (await readdir(dir)).filter((name) => name.endsWith(".json")).sort()
    const files = await Promise.all(
      names.map(async (name) => {
        try {
          const data = normalizeCV(JSON.parse(await readFile(path.join(dir, name), "utf8")))
          return data ? { name: name.replace(/\.json$/, ""), data } : null
        } catch {
          return null
        }
      })
    )
    return files.filter((file): file is LocalCV => file !== null)
  } catch {
    return []
  }
}
