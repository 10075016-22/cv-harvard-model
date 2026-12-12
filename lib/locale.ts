import type { CVLocale } from "@/types/cv"

// Idioma de la interfaz elegido por la persona. Va en una cookie (y no solo en el navegador)
// para que el servidor ya pinte la página en ese idioma y no haya un cambio visible al cargar.
export const LOCALE_COOKIE = "cvit-locale"

export const parseLocale = (value: unknown): CVLocale | null => (value === "en" || value === "es" ? value : null)

/** Aviso para las partes de la página que no cuelgan del encabezado (el pie). */
export const LOCALE_EVENT = "cvit:locale"

/** Guarda la elección durante un año y avisa del cambio. Solo en el navegador. */
export function rememberLocale(locale: CVLocale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`
  window.dispatchEvent(new CustomEvent<CVLocale>(LOCALE_EVENT, { detail: locale }))
}
