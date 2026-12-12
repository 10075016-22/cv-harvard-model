import { APP_NAME } from "@/lib/brand"

// Dirección pública del sitio. Hace falta para que el enlace canónico, el sitemap y las
// imágenes al compartir lleven una URL completa. En Vercel se toma sola; en otro
// alojamiento, define NEXT_PUBLIC_SITE_URL.
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3001")

export const siteTitle = `${APP_NAME} · Crea tu hoja de vida en PDF`
export const siteDescription =
  "Crea tu hoja de vida en el navegador: elige entre 16 plantillas, mira la vista previa mientras escribes y descárgala en PDF. Gratis y sin registro."
