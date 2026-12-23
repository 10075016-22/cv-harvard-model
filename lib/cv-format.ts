import type { CVData, CVLocale, DatedSection } from "@/types/cv"

// Textos y formato compartidos por la vista previa y el PDF, para que no diverjan.
// Los títulos de sección usan nombres comunes.
// Van en minúsculas: cada plantilla decide si los muestra en mayúsculas.
export const labels = {
  es: {
    dateLocale: "es-ES",
    present: "Presente",
    profile: "Perfil profesional",
    experience: "Experiencia laboral",
    education: "Educación",
    skills: "Habilidades",
    complementary: "Certificaciones y cursos",
    references: "Referencias",
    referenceKind: { work: "Laboral", personal: "Personal" },
    languages: "Idiomas",
    about: "Sobre mí",
    contact: { location: "Ubicación", phone: "Teléfono", email: "Correo", linkedin: "LinkedIn", website: "Sitio web" },
  },
  en: {
    dateLocale: "en-US",
    present: "Present",
    profile: "Professional summary",
    experience: "Work experience",
    education: "Education",
    skills: "Skills",
    complementary: "Certifications & courses",
    references: "References",
    referenceKind: { work: "Professional", personal: "Personal" },
    languages: "Languages",
    about: "About me",
    contact: { location: "Location", phone: "Phone", email: "Email", linkedin: "LinkedIn", website: "Website" },
  },
} as const

export const resolveLocale = (locale: CVData["locale"]): CVLocale => (locale === "en" ? "en" : "es")

export const getLabels = (locale: CVData["locale"]) => labels[resolveLocale(locale)]

/**
 * "2024-03" -> "Mar 2024"; con día, "2024-03-15" -> "15 Mar 2024" o "Mar 15, 2024".
 * Usa UTC para evitar saltos de zona horaria.
 */
export function formatDate(dateString: string | undefined, locale: CVData["locale"]) {
  if (!dateString) return ""
  const [year, month, day] = dateString.split("-")
  const date = new Date(Date.UTC(parseInt(year), parseInt(month) - 1, 1))
  if (Number.isNaN(date.getTime())) return ""

  const monthName = date
    .toLocaleDateString(getLabels(locale).dateLocale, { month: "short", timeZone: "UTC" })
    .replace(".", "")
  const monthLabel = `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)}`
  const dayNumber = day ? parseInt(day) : NaN
  if (Number.isNaN(dayNumber)) return `${monthLabel} ${date.getUTCFullYear()}`
  return resolveLocale(locale) === "en"
    ? `${monthLabel} ${dayNumber}, ${date.getUTCFullYear()}`
    : `${dayNumber} ${monthLabel} ${date.getUTCFullYear()}`
}

type Dated = { startDate?: string; endDate?: string; isCurrent?: boolean }

/** Sin la fecha exacta activada, el día guardado no se muestra: "2024-03-15" queda en "2024-03". */
export function visibleDates<T extends Dated>(item: T, exact: boolean): T {
  if (exact) return item
  return { ...item, startDate: item.startDate?.slice(0, 7), endDate: item.endDate?.slice(0, 7) }
}

/** Lo más reciente primero: lo actual, luego por fecha de fin (o de inicio si no hay fin). Lo que no tiene fechas va al final. */
function newestFirst<T extends Dated>(items: T[]) {
  const recency = (item: T) => (item.isCurrent ? "9999" : item.endDate || item.startDate || "")
  return [...items].sort((a, b) => {
    const byEnd = recency(b).localeCompare(recency(a))
    return byEnd !== 0 ? byEnd : (b.startDate ?? "").localeCompare(a.startDate ?? "")
  })
}

/** Cómo sale una sección con fechas en la hoja: con o sin día, y ordenada por fecha salvo que se pida el orden manual. */
function datedEntries<T extends Dated>(data: CVData, section: DatedSection, items: T[]) {
  const shown = items.map((item) => visibleDates(item, data.exactDates?.includes(section) === true))
  return data.manualOrder?.includes(section) ? shown : newestFirst(shown)
}

/** "Feb 2021 – Presente", "Feb 2021 – Jul 2022" o solo "Feb 2021" si no hay rango. */
export function dateRange(
  item: { startDate?: string; endDate?: string; isCurrent?: boolean },
  locale: CVData["locale"]
) {
  const start = formatDate(item.startDate, locale)
  const end = item.isCurrent
    ? getLabels(locale).present
    : item.endDate && item.endDate !== item.startDate
      ? formatDate(item.endDate, locale)
      : ""
  return [start, end].filter(Boolean).join(" – ")
}

export const displayUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")

/** Una viñeta por línea; ignora líneas vacías y quita viñetas que el usuario haya escrito a mano. */
export const splitBullets = (text: string | undefined) =>
  (text ?? "")
    .split("\n")
    .map((line) => line.trim().replace(/^([•\-*·]\s*)+/, ""))
    .filter(Boolean)

export type ContactKind = "location" | "phone" | "email" | "linkedin" | "website"
export type ContactPart = { kind: ContactKind; text: string; href?: string }

/**
 * Encabezado en dos líneas para que no se parta a mitad: primero ubicación, teléfono y email;
 * debajo los enlaces. Las líneas vacías se omiten.
 */
export function contactLines(info: CVData["personalInfo"]): ContactPart[][] {
  const basics: ContactPart[] = []
  if (info.location?.trim()) basics.push({ kind: "location", text: info.location.trim() })
  if (info.phone?.trim()) basics.push({ kind: "phone", text: info.phone.trim() })
  if (info.email?.trim()) basics.push({ kind: "email", text: info.email.trim(), href: `mailto:${info.email.trim()}` })

  const links: ContactPart[] = []
  if (info.linkedin?.trim()) links.push({ kind: "linkedin", text: displayUrl(info.linkedin.trim()), href: info.linkedin.trim() })
  if (info.website?.trim()) links.push({ kind: "website", text: displayUrl(info.website.trim()), href: info.website.trim() })

  return [basics, links].filter((line) => line.length > 0)
}

/** Entradas que tienen algo que mostrar: evita filas vacías mientras el usuario aún escribe. */
export function printableEntries(data: CVData) {
  return {
    experience: datedEntries(data, "experience", data.experience.filter((item) => item.company || item.position || item.description)),
    education: datedEntries(data, "education", data.education.filter((item) => item.institution || item.degree)),
    skills: data.skills.filter((item) => item.category || item.items.length > 0),
    languages: data.languages.filter((item) => item.language),
    complementary: datedEntries(data, "complementary", data.complementary.filter((item) => item.title || item.institution)),
    references: data.references.filter((item) => item.name),
  }
}

/** Sin nombre, sin perfil y sin ninguna entrada: equivale a no tener un CV empezado. */
export function isBlankCV(data: CVData) {
  const entries = printableEntries(data)
  return (
    !data.personalInfo.name.trim() &&
    !data.profile.trim() &&
    Object.values(entries).every((list) => list.length === 0)
  )
}

/** Además de estar en blanco, no tiene ni un dato de contacto ni una foto: nadie ha escrito nada todavía. */
export const isUntouchedCV = (data: CVData) =>
  isBlankCV(data) && Object.values(data.personalInfo).every((value) => !value?.trim())

/** Las dos líneas de una referencia, además del nombre: cargo y empresa, y datos de contacto. */
export const referenceLines = (item: CVData["references"][number]) => ({
  role: [item.position, item.company].filter((part) => part?.trim()).join(", "),
  contact: [item.phone, item.email].filter((part) => part?.trim()).join("  •  "),
})

export const languagesLine = (languages: CVData["languages"]) =>
  languages.map((item) => (item.level ? `${item.language} (${item.level})` : item.language)).join(", ")

/** Nombre de archivo seguro para el PDF a partir del nombre de la persona. */
export function fileBaseName(data: Pick<CVData, "personalInfo">) {
  const name = (data.personalInfo?.name ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
  return name ? `${name}_CV` : "CV"
}

/** Nombre de una versión sin los caracteres que los sistemas de archivos no aceptan. */
export const safeFileName = (name: string) =>
  name
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/^[\s.]+|[\s.]+$/g, "")
