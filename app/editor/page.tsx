import type { Metadata } from "next"
import { cookies } from "next/headers"
import { CVEditor } from "@/components/cv-editor"
import { loadLocalCVs } from "@/lib/local-cvs"
import { APP_NAME } from "@/lib/brand"
import { LOCALE_COOKIE, parseLocale } from "@/lib/locale"

export const metadata: Metadata = {
  title: `Editor · ${APP_NAME}`,
}

// Se lee en cada petición para que los cambios en los archivos de data/ se vean al recargar.
export const dynamic = "force-dynamic"

export default async function EditorPage() {
  // Idioma con el que empieza un CV nuevo: el que la persona eligió en la página de inicio.
  const locale = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value) ?? "es"
  return <CVEditor localCVs={await loadLocalCVs()} initialLocale={locale} />
}
