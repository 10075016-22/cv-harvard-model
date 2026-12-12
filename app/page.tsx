import { cookies } from "next/headers"
import { Landing } from "@/components/landing"
import { LOCALE_COOKIE, parseLocale } from "@/lib/locale"

export default async function Page() {
  // Español por defecto; si la persona ya eligió idioma, se respeta desde el primer render.
  const locale = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value) ?? "es"
  return <Landing initialLocale={locale} />
}
