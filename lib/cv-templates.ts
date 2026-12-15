// Plantillas del CV. La vista previa (HTML) y el PDF leen estas mismas medidas,
// así que lo que se ve en pantalla es lo que se descarga. Todo el texto es real
// (no imágenes) y el contenido se lee de arriba abajo.
export const TEMPLATE_IDS = [
  "harvard",
  "modern",
  "elegant",
  "compact",
  "executive",
  "banner",
  "timeline",
  "minimal",
  "technical",
  "academic",
  "creative",
  "classicPhoto",
  "modernPhoto",
  "sidebar",
  "colorSidebar",
  "wave",
] as const
export type TemplateId = (typeof TEMPLATE_IDS)[number]

/**
 * Los colores de una plantilla pueden ser fijos (un hex) o depender del color que elija
 * la persona: ACCENT es ese color y SOFT una versión muy clara de él (para fondos y líneas).
 */
const ACCENT = "accent"
const SOFT = "accentSoft"

export type CVTemplate = {
  /** classic: sobrias, en negro o gris. creative: con color, pensadas para perfiles de diseño y afines. */
  category: "classic" | "creative"
  /** Solo las plantillas creativas dejan elegir el color. */
  colorable: boolean
  /** Color propio de la plantilla, usado mientras la persona no elija otro. */
  defaultColor: string
  font: "serif" | "sans" | "mono"
  /** Márgenes de la página, en puntos. */
  paddingX: number
  paddingY: number
  bodySize: number
  lineHeight: number
  /** Color del texto corriente y de lo que va en negrita. */
  bodyColor: string
  strongColor: string

  /** center/left: nombre y contacto apilados. split: nombre a la izquierda y contacto a la derecha. band: franja de color a todo el ancho. */
  headerStyle: "center" | "left" | "split" | "band"
  nameColor: string
  nameSize: number
  nameBold: boolean
  nameUppercase: boolean
  nameLetterSpacing: number
  subtitleSize: number
  contactSize: number
  bandColor: string
  bandText: string
  /** Línea bajo el encabezado; 0 para no dibujarla. */
  headerRuleWidth: number
  headerRuleColor: string
  /** Franja decorativa en el borde superior de la primera página; 0 para no dibujarla. */
  topBarHeight: number
  topBarColor: string

  /** Dónde va la foto si la persona subió una; "none" para plantillas sin foto. */
  photo: "none" | "left" | "right" | "top" | "sidebar"
  photoSize: number
  photoRound: boolean

  /** underline/overline/ruled: línea bajo, sobre o a ambos lados del título. bar: barra a la izquierda. filled: fondo de color. plain: solo texto. */
  sectionStyle: "underline" | "overline" | "ruled" | "bar" | "filled" | "plain"
  sectionBold: boolean
  sectionUppercase: boolean
  sectionColor: string
  sectionBg: string
  sectionSize: number
  sectionLetterSpacing: number
  sectionAlign: "left" | "center"
  ruleColor: string
  ruleWidth: number
  sectionGap: number
  entryGap: number

  /** stacked: fechas a la derecha. dateColumn: fechas en una columna a la izquierda. sidebar: dos columnas. */
  layout: "stacked" | "dateColumn" | "sidebar"
  dateColumnWidth: number
  sidebarWidth: number
  /** Fondo de la columna lateral; vacío para no pintarlo. */
  sidebarBg: string
  /** Borde del fondo lateral: recto u ondulado. */
  sidebarShape: "straight" | "wave"
  /** Separación entre la columna lateral y la principal. */
  sidebarGap: number
  /** Tamaño de los títulos dentro de la lateral; 0 usa el mismo que en la principal. */
  sideSectionSize: number
  /** El contacto de la lateral lleva etiqueta (Teléfono, Correo…) sobre cada dato. */
  sidebarContactLabels: boolean
  /** Muestra la sección de referencias, si la persona añadió alguna. */
  references: boolean
  /** El perfil se titula "Sobre mí". */
  aboutTitle: boolean
  /** rows: dos líneas con lugar y fechas a la derecha. dateFirst: fechas en negrita arriba, luego cargo y empresa. */
  entryStyle: "rows" | "dateFirst"
  /** Las habilidades se listan con viñetas, una categoría por línea. */
  skillsAsBullets: boolean
  /** El nombre y el contacto van dentro de la columna lateral en vez de arriba. */
  sidebarHeader: boolean
  /** Las habilidades van en la columna lateral (si no, en la principal). */
  sidebarSkills: boolean
  /** Qué va en negrita en cada entrada: la empresa o institución, o el cargo o título. */
  emphasis: "company" | "position"
  bullet: "•" | "–"
}

const harvard: CVTemplate = {
  category: "classic",
  colorable: false,
  defaultColor: "#000000",
  font: "serif",
  paddingX: 42,
  paddingY: 36,
  bodySize: 10.5,
  lineHeight: 1.3,
  bodyColor: "#000000",
  strongColor: "#000000",
  headerStyle: "center",
  nameColor: ACCENT,
  nameSize: 18,
  nameBold: true,
  nameUppercase: false,
  nameLetterSpacing: 0,
  subtitleSize: 11,
  contactSize: 10,
  bandColor: ACCENT,
  bandText: "#FFFFFF",
  headerRuleWidth: 0,
  headerRuleColor: ACCENT,
  topBarHeight: 0,
  topBarColor: ACCENT,
  photo: "none",
  photoSize: 64,
  photoRound: true,
  sectionStyle: "underline",
  sectionBold: true,
  sectionUppercase: true,
  sectionColor: ACCENT,
  sectionBg: SOFT,
  sectionSize: 11,
  sectionLetterSpacing: 0.2,
  sectionAlign: "left",
  ruleColor: ACCENT,
  ruleWidth: 0.75,
  sectionGap: 11,
  entryGap: 7,
  layout: "stacked",
  dateColumnWidth: 0,
  sidebarWidth: 0,
  sidebarBg: "",
  sidebarShape: "straight",
  sidebarGap: 24,
  sideSectionSize: 0,
  sidebarContactLabels: false,
  references: true,
  aboutTitle: false,
  entryStyle: "rows",
  skillsAsBullets: false,
  sidebarHeader: false,
  sidebarSkills: true,
  emphasis: "company",
  bullet: "•",
}

const sans = { font: "sans", paddingX: 44, paddingY: 38, bodySize: 9.5, lineHeight: 1.35, contactSize: 9, sectionGap: 13, entryGap: 8 } as const

const definitions: Record<TemplateId, CVTemplate> = {
  // Clásica de Harvard: serif, encabezado centrado, todo en negro.
  harvard: { ...harvard, references: false },
  // Sans serif, encabezado a la izquierda y color en nombre y títulos.
  modern: {
    ...harvard,
    category: "creative",
    colorable: true,
    ...sans,
    defaultColor: "#1D4ED8",
    headerStyle: "left",
    nameSize: 21,
    nameLetterSpacing: -0.2,
    sectionSize: 9.5,
    sectionLetterSpacing: 1,
    ruleColor: SOFT,
    ruleWidth: 1,
  },
  // Serif con nombre en mayúsculas espaciadas y títulos centrados.
  elegant: {
    ...harvard,
    defaultColor: "#111827",
    paddingX: 48,
    paddingY: 40,
    lineHeight: 1.32,
    nameSize: 19,
    nameUppercase: true,
    nameLetterSpacing: 2.5,
    headerRuleWidth: 0.5,
    headerRuleColor: "#9CA3AF",
    sectionSize: 10,
    sectionLetterSpacing: 1.8,
    sectionAlign: "center",
    ruleColor: "#9CA3AF",
    ruleWidth: 0.5,
    sectionGap: 13,
    entryGap: 8,
  },
  // Harvard más apretada: letra y márgenes menores para que quepa más por página.
  compact: {
    ...harvard,
    references: false,
    paddingX: 32,
    paddingY: 28,
    bodySize: 9.5,
    lineHeight: 1.22,
    nameSize: 16,
    subtitleSize: 10,
    contactSize: 9,
    sectionSize: 10,
    sectionGap: 8,
    entryGap: 5,
  },
  // Nombre a la izquierda y contacto a la derecha; títulos sobre una franja de color suave; el cargo va primero.
  executive: {
    ...harvard,
    ...sans,
    defaultColor: "#0F172A",
    headerStyle: "split",
    nameSize: 20,
    sectionStyle: "filled",
    sectionSize: 9.5,
    sectionLetterSpacing: 0.8,
    emphasis: "position",
  },
  // Franja de color a todo el ancho con el nombre en blanco.
  banner: {
    ...harvard,
    category: "creative",
    colorable: true,
    ...sans,
    defaultColor: "#1E3A8A",
    headerStyle: "band",
    nameSize: 22,
    photo: "right",
    photoSize: 62,
    sectionSize: 10,
    sectionLetterSpacing: 0.8,
    ruleWidth: 1,
  },
  // Fechas y lugar en una columna a la izquierda.
  timeline: {
    ...harvard,
    bodySize: 10,
    headerRuleWidth: 0.75,
    layout: "dateColumn",
    dateColumnWidth: 104,
    entryGap: 8,
  },
  // Sin líneas: mucho aire, títulos pequeños en gris y nombre sin negrita.
  minimal: {
    ...harvard,
    ...sans,
    defaultColor: "#111827",
    paddingX: 50,
    paddingY: 44,
    lineHeight: 1.4,
    headerStyle: "left",
    nameSize: 24,
    nameBold: false,
    nameLetterSpacing: -0.3,
    sectionStyle: "plain",
    sectionColor: "#6B7280",
    sectionSize: 8.5,
    sectionLetterSpacing: 1.6,
    sectionGap: 16,
    entryGap: 9,
    bullet: "–",
  },
  // Monoespaciada, con barra de color junto a cada título.
  technical: {
    ...harvard,
    category: "creative",
    colorable: true,
    defaultColor: "#047857",
    font: "mono",
    paddingX: 42,
    paddingY: 38,
    bodySize: 8.5,
    lineHeight: 1.35,
    headerStyle: "left",
    nameSize: 17,
    subtitleSize: 10,
    contactSize: 8.5,
    sectionStyle: "bar",
    sectionSize: 9,
    sectionLetterSpacing: 0.5,
    sectionGap: 13,
    entryGap: 8,
    bullet: "–",
  },
  // Serif a la izquierda, línea gruesa bajo el encabezado, línea sobre cada título y el título o cargo primero.
  academic: {
    ...harvard,
    paddingX: 46,
    paddingY: 40,
    headerStyle: "left",
    nameSize: 20,
    headerRuleWidth: 1.5,
    sectionStyle: "overline",
    sectionSize: 10.5,
    sectionLetterSpacing: 0.6,
    ruleWidth: 0.5,
    sectionGap: 12,
    entryGap: 8,
    emphasis: "position",
  },
  // Sans serif con color: línea gruesa bajo el encabezado y barra junto a cada título.
  creative: {
    ...harvard,
    category: "creative",
    colorable: true,
    ...sans,
    defaultColor: "#0F766E",
    headerStyle: "left",
    nameSize: 22,
    headerRuleWidth: 3,
    photo: "left",
    photoSize: 62,
    sectionStyle: "bar",
    sectionSize: 10,
    sectionLetterSpacing: 0.8,
  },
  // Serif clásica con foto cuadrada a la izquierda del nombre.
  classicPhoto: {
    ...harvard,
    headerStyle: "left",
    nameSize: 20,
    headerRuleWidth: 0.75,
    photo: "left",
    photoSize: 74,
    photoRound: false,
    entryGap: 8,
  },
  // Sans serif con foto redonda centrada sobre el nombre.
  modernPhoto: {
    ...harvard,
    category: "creative",
    ...sans,
    defaultColor: "#0F172A",
    nameSize: 20,
    photo: "top",
    photoSize: 78,
    sectionSize: 9.5,
    sectionLetterSpacing: 1,
    sectionAlign: "center",
    ruleColor: "#CBD5E1",
    ruleWidth: 1,
  },
  // Dos columnas en gris: foto, perfil, idiomas y habilidades en la lateral; experiencia y estudios a la derecha.
  sidebar: {
    ...harvard,
    category: "creative",
    defaultColor: "#111827",
    font: "sans",
    paddingX: 40,
    paddingY: 40,
    bodySize: 9,
    lineHeight: 1.4,
    bodyColor: "#4B5563",
    strongColor: "#111827",
    headerStyle: "split",
    nameSize: 24,
    nameBold: false,
    nameUppercase: true,
    nameLetterSpacing: 0.5,
    contactSize: 9,
    topBarHeight: 16,
    topBarColor: SOFT,
    photo: "sidebar",
    photoSize: 150,
    sectionStyle: "ruled",
    sectionBold: false,
    sectionSize: 8.5,
    sectionLetterSpacing: 0.6,
    ruleColor: "#D1D5DB",
    sectionGap: 16,
    entryGap: 10,
    layout: "sidebar",
    sidebarWidth: 160,
    emphasis: "position",
  },
  // Lateral con fondo de color: foto, nombre, contacto, perfil e idiomas; títulos grandes a la derecha.
  colorSidebar: {
    ...harvard,
    category: "creative",
    colorable: true,
    defaultColor: "#6B3FA0",
    font: "sans",
    paddingX: 30,
    paddingY: 36,
    bodySize: 9.5,
    lineHeight: 1.4,
    bodyColor: "#374151",
    strongColor: ACCENT,
    nameSize: 19,
    subtitleSize: 10.5,
    contactSize: 9,
    photo: "sidebar",
    photoSize: 124,
    sectionStyle: "plain",
    sectionUppercase: false,
    sectionSize: 15,
    sectionLetterSpacing: 0,
    sectionGap: 16,
    entryGap: 10,
    layout: "sidebar",
    sidebarWidth: 176,
    sidebarBg: SOFT,
    sidebarHeader: true,
    sidebarSkills: false,
    emphasis: "position",
  },
  // Lateral de color con borde ondulado: foto, nombre, contacto con etiquetas y "Sobre mí"; a la derecha, títulos grandes y fechas arriba.
  wave: {
    ...harvard,
    category: "creative",
    colorable: true,
    defaultColor: "#6B3FA0",
    font: "sans",
    paddingX: 30,
    paddingY: 38,
    bodySize: 9.5,
    lineHeight: 1.4,
    bodyColor: "#3F3F46",
    strongColor: ACCENT,
    nameSize: 22,
    subtitleSize: 11,
    contactSize: 9,
    photo: "sidebar",
    photoSize: 120,
    sectionStyle: "plain",
    sectionUppercase: false,
    sectionSize: 20,
    sideSectionSize: 13,
    sectionLetterSpacing: 0,
    sectionGap: 18,
    entryGap: 11,
    layout: "sidebar",
    sidebarWidth: 182,
    sidebarBg: SOFT,
    sidebarShape: "wave",
    sidebarGap: 58,
    sidebarContactLabels: true,
    aboutTitle: true,
    entryStyle: "dateFirst",
    skillsAsBullets: true,
    sidebarHeader: true,
    sidebarSkills: false,
    emphasis: "position",
  },
}

/** Qué plantillas muestran foto: sirve para avisar en el selector y al subir una. */
export const templateHasPhoto = (id: TemplateId) => definitions[id].photo !== "none"
export const templateHasReferences = (id: TemplateId) => definitions[id].references
export const defaultColorOf = (id: TemplateId) => definitions[id].defaultColor
export const templateIsColorable = (id: TemplateId) => definitions[id].colorable

/** Plantillas agrupadas para la galería: primero las clásicas y luego las creativas. */
export const TEMPLATE_GROUPS = (["classic", "creative"] as const).map((category) => ({
  category,
  ids: TEMPLATE_IDS.filter((id) => definitions[id].category === category),
}))

/** Colores sugeridos en el selector; además se puede elegir cualquiera. */
export const COLOR_PRESETS = ["#000000", "#334155", "#1E3A8A", "#1D4ED8", "#0F766E", "#047857", "#B45309", "#9F1239", "#6B3FA0"] as const

export const isHexColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)

/** Mezcla el color con blanco: amount 0 lo deja igual, 1 lo vuelve blanco. */
function tint(hex: string, amount: number) {
  const channel = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16)
    return Math.round(value + (255 - value) * amount).toString(16).padStart(2, "0")
  }
  return `#${channel(1)}${channel(3)}${channel(5)}`
}

export const resolveTemplateId = (value: unknown): TemplateId =>
  (TEMPLATE_IDS as readonly unknown[]).includes(value) ? (value as TemplateId) : "harvard"

const resolved = new Map<string, CVTemplate>()

/** Plantilla con sus colores ya calculados para el color elegido (o el propio de la plantilla). */
export function getTemplate(templateValue: unknown, colorValue?: unknown): CVTemplate {
  const id = resolveTemplateId(templateValue)
  const definition = definitions[id]
  const color = definition.colorable && isHexColor(colorValue) ? colorValue.toLowerCase() : definition.defaultColor
  const key = `${id}:${color}`
  const cached = resolved.get(key)
  if (cached) return cached

  const soft = tint(color, 0.86)
  const template = Object.fromEntries(
    Object.entries(definition).map(([field, value]) => [field, value === ACCENT ? color : value === SOFT ? soft : value])
  ) as CVTemplate
  resolved.set(key, template)
  return template
}

/** Separación entre el encabezado y las columnas. */
export const SIDEBAR_TOP = 16

export const PAGE_WIDTH_PT = 595
export const PAGE_HEIGHT_PT = 842

/**
 * Silueta del fondo lateral sobre una página A4 en puntos. Se repite igual en cada página,
 * tanto en la vista previa como en el PDF.
 */
export function sidebarShapePath(template: CVTemplate) {
  const edge = template.paddingX + template.sidebarWidth + template.sidebarGap / 2
  if (template.sidebarShape === "straight") return `M0 0H${edge}V${PAGE_HEIGHT_PT}H0Z`
  // Borde ondulado periódico: empieza y termina en el mismo punto y con la misma inclinación,
  // así la onda de una página continúa sin salto en la siguiente.
  const swing = 26
  const h = PAGE_HEIGHT_PT
  return (
    `M0 0H${edge}` +
    `C${edge + swing} ${h / 6} ${edge + swing} ${h / 3} ${edge} ${h / 2}` +
    `C${edge - swing} ${(2 * h) / 3} ${edge - swing} ${(5 * h) / 6} ${edge} ${h}H0Z`
  )
}

/**
 * Caja del título de sección. Solo usa propiedades que entienden por igual el CSS de React
 * y @react-pdf/renderer, así la vista previa y el PDF dibujan exactamente lo mismo.
 */
export function sectionTitleBox(template: CVTemplate, side = false) {
  const base = {
    color: template.sectionColor,
    fontSize: side && template.sideSectionSize > 0 ? template.sideSectionSize : template.sectionSize,
    // Interlineado explícito: el PDF no lo recalcula bien al heredar con un tamaño de letra mayor.
    lineHeight: 1.25,
    letterSpacing: template.sectionLetterSpacing,
    textAlign: template.sectionAlign,
    marginTop: template.sectionGap,
    marginBottom: 5,
  }
  const rule = { width: template.ruleWidth, color: template.ruleColor, style: "solid" as const }
  switch (template.sectionStyle) {
    case "underline":
      return { ...base, paddingBottom: 1, borderBottomWidth: rule.width, borderBottomColor: rule.color, borderBottomStyle: rule.style }
    case "overline":
      return { ...base, paddingTop: 3, borderTopWidth: rule.width, borderTopColor: rule.color, borderTopStyle: rule.style }
    case "ruled":
      return {
        ...base,
        paddingTop: 4,
        paddingBottom: 3,
        borderTopWidth: rule.width,
        borderTopColor: rule.color,
        borderTopStyle: rule.style,
        borderBottomWidth: rule.width,
        borderBottomColor: rule.color,
        borderBottomStyle: rule.style,
      }
    case "bar":
      return { ...base, paddingLeft: 6, borderLeftWidth: 3, borderLeftColor: rule.color, borderLeftStyle: rule.style }
    case "filled":
      return { ...base, paddingTop: 2, paddingBottom: 2, paddingLeft: 6, paddingRight: 6, backgroundColor: template.sectionBg }
    case "plain":
      return base
  }
}

/** Reparte los cuatro datos de una entrada en dos líneas según qué destaca la plantilla. */
export function entryLines(
  template: CVTemplate,
  entry: { organization: string; role: string; location?: string; dates: string }
) {
  return template.emphasis === "company"
    ? { primary: entry.organization, primaryRight: entry.location ?? "", secondary: entry.role, secondaryRight: entry.dates }
    : { primary: entry.role, primaryRight: entry.dates, secondary: entry.organization, secondaryRight: entry.location ?? "" }
}
