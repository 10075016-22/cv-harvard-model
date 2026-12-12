import type { CVLocale } from "@/types/cv"

// Idioma de la interfaz elegido por la persona. Va en una cookie (y no solo en el navegador)
// para que el servidor ya pinte la página en ese idioma y no haya un cambio visible al cargar.
export const LOCALE_COOKIE = "cvit-locale"

export const parseLocale = (value: unknown): CVLocale | null => (value === "en" || value === "es" ? value : null)

/** Guarda la elección durante un año. Solo en el navegador. */
export function rememberLocale(locale: CVLocale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`
}
