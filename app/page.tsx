import { cookies } from "next/headers"
import { aiAnalysisEnabled } from "@/lib/ai-switch"
import { Landing } from "@/components/landing"
import { LOCALE_COOKIE, parseLocale } from "@/lib/locale"
import { APP_NAME } from "@/lib/brand"
import { getLandingText } from "@/lib/landing-content"
import { siteDescription, siteUrl } from "@/lib/site"

const structuredData = (aiAnalysis: boolean) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: APP_NAME,
      url: siteUrl,
      description: siteDescription,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: ["es", "en"],
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "FAQPage",
      // Las mismas preguntas y respuestas que se ven en la página, sin añadir nada.
      mainEntity: getLandingText("es", aiAnalysis).faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    },
  ],
})

export default async function Page() {
  // Español por defecto; si la persona ya eligió idioma, se respeta desde el primer render.
  const locale = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value) ?? "es"
  const aiAnalysis = aiAnalysisEnabled()
  return (
    <>
      {/* Datos estructurados para buscadores: qué es la app y las preguntas frecuentes que muestra la página. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(aiAnalysis)).replace(/</g, "\\u003c") }} />
      <Landing initialLocale={locale} aiAnalysis={aiAnalysis} />
    </>
  )
}
