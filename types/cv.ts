import { z } from "zod"
import { ui, type UIText } from "@/lib/i18n"
import { TEMPLATE_IDS, isHexColor, resolveTemplateId } from "@/lib/cv-templates"

export const LOCALES = ["es", "en"] as const
export type CVLocale = (typeof LOCALES)[number]

/** Laboral o personal. */
export const REFERENCE_KINDS = ["work", "personal"] as const

/** Secciones con fechas: cada una decide si muestra el día y si se ordena sola. */
export const DATED_SECTIONS = ["experience", "education", "complementary"] as const
export type DatedSection = (typeof DATED_SECTIONS)[number]

/**
 * Las fechas son "AAAA-MM" o "AAAA-MM-DD": compararlas como texto basta, recortando a la parte común
 * para que "2024-03" y "2024-03-15" cuenten como el mismo mes. Trabajos en paralelo sí valen; fechas al revés, no.
 */
const inOrder = (item: { startDate?: string; endDate?: string; isCurrent?: boolean }) => {
  if (item.isCurrent || !item.startDate || !item.endDate) return true
  const length = Math.min(item.startDate.length, item.endDate.length)
  return item.endDate.slice(0, length) >= item.startDate.slice(0, length)
}

const datedSections = (value: unknown): DatedSection[] =>
  Array.isArray(value) ? DATED_SECTIONS.filter((section) => value.includes(section)) : []

// Única fuente de verdad del esquema: la usan el formulario, la vista previa y el PDF.
const createCvSchema = (m: UIText["errors"]) => z.object({
  locale: z.enum(LOCALES).optional(),
  template: z.enum(TEMPLATE_IDS).optional(),
  // Color elegido para la plantilla; vacío usa el propio de cada plantilla.
  color: z.string().optional(),
  // Secciones que muestran el día exacto, y las que usan el orden del formulario en vez de ordenarse por fecha.
  exactDates: z.array(z.enum(DATED_SECTIONS)).optional(),
  manualOrder: z.array(z.enum(DATED_SECTIONS)).optional(),
  personalInfo: z.object({
    name: z.string().min(1, m.name),
    title: z.string().min(1, m.title),
    email: z.string().email(m.email),
    phone: z.string().min(1, m.phone),
    location: z.string().optional(),
    linkedin: z.string().url(m.linkedin).optional().or(z.literal("")),
    website: z.string().url(m.url).optional().or(z.literal("")),
    // Foto ya recortada y reducida, como data URL; solo la usan las plantillas con foto.
    photo: z.string().optional(),
  }),
  profile: z.string().min(1, m.profile),
  education: z.array(z.object({
    institution: z.string().min(1, m.institution),
    degree: z.string().min(1, m.degree),
    startDate: z.string().min(1, m.startDate),
    endDate: z.string().min(1, m.endDate),
    location: z.string().optional(),
    description: z.string().optional(),
  }).refine(inOrder, { message: m.endBeforeStart, path: ["endDate"] })).min(1, m.educationMin),
  experience: z.array(z.object({
    company: z.string().min(1, m.company),
    position: z.string().min(1, m.position),
    startDate: z.string().min(1, m.startDate),
    endDate: z.string().optional(),
    isCurrent: z.boolean().default(false),
    description: z.string().min(1, m.description),
    location: z.string().optional(),
  }).refine((data) => data.isCurrent || !!data.endDate, {
    message: m.endDateUnlessCurrent,
    path: ["endDate"],
  }).refine(inOrder, { message: m.endBeforeStart, path: ["endDate"] })).min(1, m.experienceMin),
  skills: z.array(z.object({
    category: z.string().min(1, m.category),
    items: z.array(z.string().min(1, m.skill)).min(1, m.skillsMin),
  })),
  languages: z.array(z.object({
    language: z.string().min(1, m.language),
    level: z.string().min(1, m.level),
  })),
  complementary: z.array(z.object({
    title: z.string().min(1, m.degree),
    institution: z.string().min(1, m.institution),
    startDate: z.string().min(1, m.startDate),
    endDate: z.string().optional(),
    isCurrent: z.boolean().default(false),
    type: z.string().min(1, m.type),
  }).refine(inOrder, { message: m.endBeforeStart, path: ["endDate"] })),
  // Opcional y al final de la hoja; las plantillas de formato Harvard no la muestran.
  references: z.array(z.object({
    name: z.string().min(1, m.name),
    kind: z.enum(REFERENCE_KINDS),
    position: z.string().optional(),
    company: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email(m.email).optional().or(z.literal("")),
  })),
})

// Mismo esquema por idioma; solo cambian los mensajes de validación.
export const cvSchemas = { es: createCvSchema(ui.es.errors), en: createCvSchema(ui.en.errors) }
export const cvSchema = cvSchemas.es

export type CVData = z.infer<typeof cvSchema>

export const emptyEducation: CVData["education"][number] = {
  institution: "",
  degree: "",
  startDate: "",
  endDate: "",
  location: "",
  description: "",
}

export const emptyExperience: CVData["experience"][number] = {
  company: "",
  position: "",
  startDate: "",
  endDate: "",
  isCurrent: false,
  description: "",
  location: "",
}

export const emptySkill: CVData["skills"][number] = { category: "", items: [] }

export const emptyLanguage: CVData["languages"][number] = { language: "", level: "" }

export const emptyComplementary: CVData["complementary"][number] = {
  title: "",
  institution: "",
  startDate: "",
  endDate: "",
  isCurrent: false,
  type: "",
}

export const emptyReference: CVData["references"][number] = {
  name: "",
  kind: "work",
  position: "",
  company: "",
  phone: "",
  email: "",
}

export function createEmptyCV(): CVData {
  return {
    locale: "es",
    template: "harvard",
    color: "",
    exactDates: [],
    manualOrder: [],
    personalInfo: {
      name: "",
      title: "",
      email: "",
      phone: "",
      location: "",
      linkedin: "",
      website: "",
      photo: "",
    },
    profile: "",
    education: [{ ...emptyEducation }],
    experience: [{ ...emptyExperience }],
    skills: [{ ...emptySkill }],
    languages: [{ ...emptyLanguage }],
    complementary: [],
    references: [],
  }
}

const str = (value: unknown) => (typeof value === "string" ? value : "")
/** Quita las marcas que dejaba el antiguo simulador del análisis: un CV que se envía jamás debe decir "simulado". */
const unsimulated = (value: unknown) => str(value).replace(/ ?\((?:simulado|simulated)\)/gi, "")

const records = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
    : []

/**
 * Convierte un JSON cualquiera (archivo importado o borrador guardado) en un CVData
 * con la forma correcta. No valida el contenido: un borrador incompleto es válido aquí.
 * Devuelve null si el objeto no se parece a un CV.
 */
export function normalizeCV(raw: unknown): CVData | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null
  const data = raw as Record<string, unknown>
  const known = ["personalInfo", "profile", "education", "experience", "skills", "languages", "complementary", "references"]
  if (!known.some((key) => key in data)) return null

  const info = (data.personalInfo && typeof data.personalInfo === "object" ? data.personalInfo : {}) as Record<string, unknown>
  const education = records(data.education).map((item) => ({
    institution: str(item.institution),
    degree: str(item.degree),
    startDate: str(item.startDate),
    endDate: str(item.endDate),
    location: str(item.location),
    description: str(item.description),
  }))
  const experience = records(data.experience).map((item) => ({
    company: str(item.company),
    position: str(item.position),
    startDate: str(item.startDate),
    endDate: str(item.endDate),
    isCurrent: item.isCurrent === true,
    description: unsimulated(item.description),
    location: str(item.location),
  }))

  return {
    locale: data.locale === "en" ? "en" : "es",
    template: resolveTemplateId(data.template),
    color: isHexColor(data.color) ? data.color : "",
    exactDates: datedSections(data.exactDates),
    manualOrder: datedSections(data.manualOrder),
    personalInfo: {
      name: str(info.name),
      title: str(info.title),
      email: str(info.email),
      phone: str(info.phone),
      location: str(info.location),
      linkedin: str(info.linkedin),
      website: str(info.website),
      photo: str(info.photo).startsWith("data:image/") ? str(info.photo) : "",
    },
    profile: unsimulated(data.profile),
    education: education.length ? education : [{ ...emptyEducation }],
    experience: experience.length ? experience : [{ ...emptyExperience }],
    skills: records(data.skills).map((item) => ({
      category: str(item.category),
      items: Array.isArray(item.items) ? item.items.filter((skill): skill is string => typeof skill === "string") : [],
    })),
    languages: records(data.languages).map((item) => ({
      language: str(item.language),
      level: str(item.level),
    })),
    complementary: records(data.complementary).map((item) => ({
      title: str(item.title),
      institution: str(item.institution),
      startDate: str(item.startDate),
      endDate: str(item.endDate),
      isCurrent: item.isCurrent === true,
      type: str(item.type),
    })),
    references: records(data.references).map((item) => ({
      name: str(item.name),
      kind: item.kind === "personal" ? ("personal" as const) : ("work" as const),
      position: str(item.position),
      company: str(item.company),
      phone: str(item.phone),
      email: str(item.email),
    })),
  }
}
