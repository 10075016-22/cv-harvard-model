"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type { CVData } from "@/types/cv"
import type { UIText } from "@/lib/i18n"
import type { Attachment } from "@/lib/cv-library"
import { Vit } from "@/components/vit"
import { cn } from "@/lib/utils"
import {
  contactLines,
  type ContactPart,
  dateRange,
  getLabels,
  isUntouchedCV,
  languagesLine,
  printableEntries,
  referenceLines,
  splitBullets,
} from "@/lib/cv-format"
import * as Popover from "@radix-ui/react-popover"
import { Camera, Check, ChevronDown, LayoutTemplate, Paperclip } from "lucide-react"
import {
  COLOR_PRESETS,
  TEMPLATE_GROUPS,
  defaultColorOf,
  isHexColor,
  SIDEBAR_TOP,
  entryLines,
  getTemplate,
  resolveTemplateId,
  sectionTitleBox,
  sidebarShapePath,
  templateHasPhoto,
  templateIsColorable,
  type CVTemplate,
  type TemplateId,
} from "@/lib/cv-templates"

// La hoja se dibuja a tamaño A4 en puntos (595 x 842) con las mismas medidas que el PDF
// y luego se escala al ancho disponible, para que lo que se ve coincida con lo que se descarga.
export const PAGE_WIDTH = 595
export const PAGE_HEIGHT = 842

const FONT_FAMILY = {
  serif: "'Times New Roman', Times, serif",
  sans: "Helvetica, Arial, sans-serif",
  mono: "'Courier New', Courier, monospace",
} as const

function SectionTitle({ template, side, children }: { template: CVTemplate; side?: boolean; children: React.ReactNode }) {
  return (
    <h3
      data-block
      data-keep-next
      className={cn(template.sectionUppercase && "uppercase", template.sectionBold && "font-bold")}
      style={sectionTitleBox(template, side)}
    >
      {children}
    </h3>
  )
}

/** Fila del CV: texto principal a la izquierda y ubicación o fechas alineadas a la derecha. */
function Row({ left, right }: { left: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="min-w-0">{left}</span>
      {right ? <span className="shrink-0 text-right">{right}</span> : null}
    </div>
  )
}

function ContactLines({ lines, template, align }: { lines: ContactPart[][]; template: CVTemplate; align?: "right" }) {
  return (
    <>
      {lines.map((line, lineIndex) => (
        <p
          key={lineIndex}
          className="whitespace-pre-wrap"
          style={{ fontSize: template.contactSize, lineHeight: 1.4, textAlign: align }}
        >
          {line.map((part, index) => (
            <span key={index}>
              {index > 0 && "  •  "}
              <span className="whitespace-nowrap">{part.text}</span>
            </span>
          ))}
        </p>
      ))}
    </>
  )
}

function Photo({ src, template, ring }: { src: string; template: CVTemplate; ring?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- es un data URL local; next/image no aporta nada aquí.
    <img
      src={src}
      alt=""
      className="shrink-0 object-cover"
      style={{
        boxSizing: "content-box",
        width: template.photoSize,
        height: template.photoSize,
        borderRadius: template.photoRound ? "50%" : 2,
        border: ring ? "4px solid #fff" : undefined,
      }}
    />
  )
}

function Name({ data, template, namePlaceholder }: { data: CVData; template: CVTemplate; namePlaceholder: string }) {
  const name = data.personalInfo.name
  const band = template.headerStyle === "band"
  return (
    <p
      className={cn(template.nameBold && "font-bold", template.nameUppercase && "uppercase")}
      style={{
        fontSize: template.nameSize,
        lineHeight: 1.2,
        letterSpacing: template.nameLetterSpacing,
        color: band ? template.bandText : name ? template.nameColor : "#d1d5db",
        opacity: band && !name ? 0.5 : 1,
      }}
    >
      {name || namePlaceholder}
    </p>
  )
}

function Header({ data, template, namePlaceholder }: { data: CVData; template: CVTemplate; namePlaceholder: string }) {
  const info = data.personalInfo
  const contact = contactLines(info)
  const band = template.headerStyle === "band"
  const split = template.headerStyle === "split"

  const name = <Name data={data} template={template} namePlaceholder={namePlaceholder} />
  const title = info.title ? <p style={{ fontSize: template.subtitleSize, marginTop: 3 }}>{info.title}</p> : null
  const text = (
    <>
      {name}
      {title}
      {contact.length > 0 && (
        <div style={{ marginTop: 5 }}>
          <ContactLines lines={contact} template={template} />
        </div>
      )}
    </>
  )
  const photo =
    template.photo !== "none" && template.photo !== "sidebar" && info.photo ? <Photo src={info.photo} template={template} /> : null

  return (
    <div
      data-block
      style={{
        textAlign: template.headerStyle === "center" ? "center" : "left",
        ...(band
          ? {
              backgroundColor: template.bandColor,
              color: template.bandText,
              margin: `${-template.paddingY}px ${-template.paddingX}px 0`,
              padding: `${template.paddingY - 8}px ${template.paddingX}px 14px`,
            }
          : null),
        ...(template.headerRuleWidth > 0
          ? { borderBottom: `${template.headerRuleWidth}px solid ${template.headerRuleColor}`, paddingBottom: 8 }
          : null),
      }}
    >
      {split ? (
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            {name}
            {title}
          </div>
          <div className="shrink-0">
            <ContactLines lines={contact} template={template} align="right" />
          </div>
        </div>
      ) : photo && template.photo === "top" ? (
        <>
          <div className="mb-2 flex justify-center">{photo}</div>
          {text}
        </>
      ) : photo ? (
        <div className="flex items-center" style={{ gap: 14 }}>
          {template.photo === "left" && photo}
          <div className="min-w-0 flex-1">{text}</div>
          {template.photo === "right" && photo}
        </div>
      ) : (
        text
      )}
    </div>
  )
}

export function CVPaper({ data, namePlaceholder }: { data: CVData; namePlaceholder: string }) {
  const t = getLabels(data.locale)
  const template = getTemplate(data.template, data.color)
  const info = data.personalInfo
  const { experience, education, skills, languages, complementary, references } = printableEntries(data)
  const entryStyle = (index: number) => (index > 0 ? { marginTop: template.entryGap } : undefined)
  const dateColumn = template.layout === "dateColumn"
  const sidebar = template.layout === "sidebar"
  const columnStyle = { width: template.dateColumnWidth, fontSize: template.bodySize - 1 }
  const strong = { color: template.strongColor }
  const skillOnlyLines = skills.map((item) => ({ label: item.category, text: item.items.join(", ") }))
  const languageLine = languages.length > 0 ? [{ label: t.languages, text: languagesLine(languages) }] : []

  /** Encabezado de una entrada (empresa/cargo o institución/título) según la plantilla. */
  const entryHeading = (entry: { organization: string; role: string; location?: string; dates: string }) => {
    const lines = entryLines(template, entry)
    if (template.entryStyle === "dateFirst") {
      return (
        <>
          <p><strong style={strong}>{entry.dates}</strong></p>
          <p>{entry.role}</p>
          <p>{[entry.organization, entry.location].filter(Boolean).join(" · ")}</p>
        </>
      )
    }
    if (dateColumn) {
      return (
        <div className="flex">
          <div className="shrink-0 pr-3" style={columnStyle}>
            <p>{entry.dates}</p>
            {entry.location && <p>{entry.location}</p>}
          </div>
          <div className="min-w-0 flex-1">
            <p><strong style={strong}>{lines.primary}</strong></p>
            <p><em>{lines.secondary}</em></p>
          </div>
        </div>
      )
    }
    return (
      <>
        <Row left={<strong style={strong}>{lines.primary}</strong>} right={lines.primaryRight} />
        <Row left={<em>{lines.secondary}</em>} right={lines.secondaryRight} />
      </>
    )
  }
  const indent = dateColumn ? { marginLeft: template.dateColumnWidth } : undefined

  const profileSection = data.profile.trim() ? (
    <section>
      <SectionTitle template={template} side={sidebar}>{template.aboutTitle ? t.about : t.profile}</SectionTitle>
      <p data-block>{data.profile}</p>
    </section>
  ) : null

  const experienceSection = experience.length > 0 && (
    <section>
      <SectionTitle template={template}>{t.experience}</SectionTitle>
      {experience.map((item, index) => (
        <div key={index} style={entryStyle(index)}>
          <div data-block data-keep-next>
            {entryHeading({ organization: item.company, role: item.position, location: item.location, dates: dateRange(item, data.locale) })}
          </div>
          <ul className="mt-[2px]" style={indent}>
            {splitBullets(item.description).map((point, i) => (
              <li key={i} data-block className="flex gap-[6px]">
                <span aria-hidden>{template.bullet}</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )

  const educationSection = education.length > 0 && (
    <section>
      <SectionTitle template={template}>{t.education}</SectionTitle>
      {education.map((item, index) => (
        <div key={index} data-block style={entryStyle(index)}>
          {entryHeading({ organization: item.institution, role: item.degree, location: item.location, dates: dateRange(item, data.locale) })}
          {item.description && <p className="mt-[2px]" style={indent}>{item.description}</p>}
        </div>
      ))}
    </section>
  )

  const complementarySection = complementary.length > 0 && (
    <section>
      <SectionTitle template={template}>{t.complementary}</SectionTitle>
      {complementary.map((item, index) => {
        const text = (
          <>
            <strong style={strong}>{item.title}</strong>
            {[item.institution, item.type].filter(Boolean).map((part) => `, ${part}`).join("")}
          </>
        )
        return (
          <div key={index} data-block>
            {dateColumn ? (
              <div className="flex">
                <p className="shrink-0 pr-3" style={columnStyle}>{dateRange(item, data.locale)}</p>
                <p className="min-w-0 flex-1">{text}</p>
              </div>
            ) : (
              <Row left={text} right={dateRange(item, data.locale)} />
            )}
          </div>
        )
      })}
    </section>
  )

  const referencesSection = template.references && references.length > 0 && (
    <section>
      <SectionTitle template={template}>{t.references}</SectionTitle>
      {references.map((item, index) => {
        const { role, contact } = referenceLines(item)
        const kind = t.referenceKind[item.kind]
        const details = (
          <>
            {role && <p>{role}</p>}
            {contact && <p className="whitespace-pre-wrap break-words">{contact}</p>}
          </>
        )
        return (
          <div key={index} data-block style={entryStyle(index)}>
            {dateColumn ? (
              <div className="flex">
                <p className="shrink-0 pr-3" style={columnStyle}>{kind}</p>
                <div className="min-w-0 flex-1">
                  <p><strong style={strong}>{item.name}</strong></p>
                  {details}
                </div>
              </div>
            ) : (
              <>
                <Row left={<strong style={strong}>{item.name}</strong>} right={kind} />
                {details}
              </>
            )}
          </div>
        )
      })}
    </section>
  )

  const skillsSection = (lines: { label: string; text: string }[]) =>
    lines.length > 0 && (
      <section>
        <SectionTitle template={template}>{t.skills}</SectionTitle>
        {lines.map((line, index) =>
          template.skillsAsBullets ? (
            <div key={index} data-block className="flex gap-[6px]">
              <span aria-hidden>{template.bullet}</span>
              <p>
                {line.label && <strong style={strong}>{line.label}: </strong>}
                {line.text}
              </p>
            </div>
          ) : dateColumn ? (
            <div key={index} data-block className="flex">
              <p className="shrink-0 pr-3 font-bold" style={{ width: template.dateColumnWidth, ...strong }}>{line.label}</p>
              <p className="min-w-0 flex-1">{line.text}</p>
            </div>
          ) : (
            <p key={index} data-block>
              {line.label && <strong style={strong}>{line.label}: </strong>}
              {line.text}
            </p>
          )
        )}
      </section>
    )

  // Columna lateral: lo que va arriba (foto y, según la plantilla, nombre y contacto) y luego sus secciones.
  const sideTop = sidebar && (info.photo || template.sidebarHeader)
  const sideColumn = sidebar && (
    <div data-col="side" className="shrink-0" style={{ width: template.sidebarWidth }}>
      {info.photo && (
        <div data-block className="flex justify-center">
          <Photo src={info.photo} template={template} ring={!!template.sidebarBg} />
        </div>
      )}
      {template.sidebarHeader && (
        <div data-block style={{ marginTop: info.photo ? 10 : 0 }}>
          <div className="text-center">
            <Name data={data} template={template} namePlaceholder={namePlaceholder} />
            {info.title && <p style={{ fontSize: template.subtitleSize, marginTop: 3 }}>{info.title}</p>}
          </div>
          <div style={{ marginTop: 10, fontSize: template.contactSize, lineHeight: 1.5 }}>
            {contactLines(info).flat().map((part, index) =>
              template.sidebarContactLabels ? (
                <div key={index} style={index > 0 ? { marginTop: 3 } : undefined}>
                  <p><strong style={strong}>{t.contact[part.kind]}</strong></p>
                  <p className="break-words">{part.text}</p>
                </div>
              ) : (
                <p key={index} className="break-words">{part.text}</p>
              )
            )}
          </div>
        </div>
      )}
      {/* Sin nada encima, el margen negativo anula el espacio superior del primer título. */}
      <div style={{ marginTop: sideTop ? 0 : -template.sectionGap }}>
        {profileSection}
        {languages.length > 0 && (
          <section>
            <SectionTitle template={template} side>{t.languages}</SectionTitle>
            {languages.map((item, index) => (
              <p key={index} data-block>
                <strong style={strong}>{item.language}</strong>
                {item.level ? `: ${item.level}` : ""}
              </p>
            ))}
          </section>
        )}
        {template.sidebarSkills && skills.length > 0 && (
          <section>
            <SectionTitle template={template} side>{t.skills}</SectionTitle>
            {skills.map((item, index) => (
              <div key={index} data-block style={index > 0 ? { marginTop: 5 } : undefined}>
                {item.category && <p><strong style={strong}>{item.category}</strong></p>}
                <p>{item.items.join(", ")}</p>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  )

  return (
    <div
      className="relative isolate bg-white"
      style={{
        width: PAGE_WIDTH,
        minHeight: PAGE_HEIGHT,
        padding: `${template.paddingY}px ${template.paddingX}px`,
        fontFamily: FONT_FAMILY[template.font],
        fontSize: template.bodySize,
        lineHeight: template.lineHeight,
        color: template.bodyColor,
      }}
    >
      {sidebar && template.sidebarBg && (
        // La silueta se repite cada alto de página, igual que el fondo fijo del PDF.
        <div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{
            backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(
              `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}"><path d="${sidebarShapePath(template)}" fill="${template.sidebarBg}"/></svg>`
            )}")`,
            backgroundSize: `${PAGE_WIDTH}px ${PAGE_HEIGHT}px`,
            backgroundRepeat: "repeat-y",
          }}
        />
      )}
      {template.topBarHeight > 0 && (
        <div
          aria-hidden
          style={{
            height: template.topBarHeight,
            backgroundColor: template.topBarColor,
            margin: `${-template.paddingY}px ${-template.paddingX}px ${template.paddingY - template.topBarHeight}px`,
          }}
        />
      )}
      {!(sidebar && template.sidebarHeader) && <Header data={data} template={template} namePlaceholder={namePlaceholder} />}

      {sidebar ? (
        <div className="flex" style={{ gap: template.sidebarGap, marginTop: template.sidebarHeader ? 0 : SIDEBAR_TOP }}>
          {sideColumn}
          <div data-col="main" className="min-w-0 flex-1" style={{ marginTop: -template.sectionGap }}>
            {experienceSection}
            {educationSection}
            {!template.sidebarSkills && skillsSection(skillOnlyLines)}
            {complementarySection}
            {referencesSection}
          </div>
        </div>
      ) : (
        <>
          {profileSection}
          {experienceSection}
          {educationSection}
          {skillsSection([...skillOnlyLines, ...languageLine])}
          {complementarySection}
          {referencesSection}
        </>
      )}
    </div>
  )
}

/**
 * Miniatura que escala la hoja real al ancho de su contenedor (que debe ser relative y con alto).
 * La hoja solo se dibuja cuando la miniatura está cerca de la pantalla: una página con muchas
 * miniaturas (carrusel, galería) no carga con cientos de nodos que nadie está viendo.
 */
export function TemplateThumbnail({ data, eager = false }: { data: CVData; eager?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.3)
  const [near, setNear] = useState(eager)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const resize = new ResizeObserver(() => {
      if (element.clientWidth > 0) setScale(element.clientWidth / PAGE_WIDTH)
    })
    resize.observe(element)
    const visibility = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true)
          visibility.disconnect()
        }
      },
      { rootMargin: "400px" }
    )
    visibility.observe(element)
    return () => {
      resize.disconnect()
      visibility.disconnect()
    }
  }, [])

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 select-none overflow-hidden text-left">
      {near && (
        <div className="origin-top-left" style={{ width: PAGE_WIDTH, transform: `scale(${scale})` }}>
          <CVPaper data={data} namePlaceholder="" />
        </div>
      )}
    </div>
  )
}

const PAGE_GAP = 14

/**
 * Reparte el contenido en páginas igual que el PDF: un bloque (viñeta, encabezado, línea)
 * que no cabe en lo que queda de página pasa entero a la siguiente. Los títulos y encabezados
 * marcados con data-keep-next tampoco se quedan solos al final de una página.
 * Devuelve el número de páginas resultante.
 */
function paginate(paper: HTMLElement, paddingY: number) {
  const usableHeight = PAGE_HEIGHT - paddingY * 2
  const blocks = Array.from(paper.querySelectorAll<HTMLElement>("[data-block]"))
  blocks.forEach((block) => (block.style.paddingTop = ""))
  const natural = blocks.map((block) => ({ top: block.offsetTop, height: block.offsetHeight }))

  // En plantillas de dos columnas cada columna salta de página por su cuenta.
  const shifts = new Map<string, number>()
  let end = paddingY
  blocks.forEach((block, index) => {
    const column = block.closest<HTMLElement>("[data-col]")?.dataset.col ?? "single"
    const shift = shifts.get(column) ?? 0
    const { top, height } = natural[index]
    const nextBlock = blocks[index + 1]
    const sameColumn = nextBlock && (nextBlock.closest<HTMLElement>("[data-col]")?.dataset.col ?? "single") === column
    const next = block.hasAttribute("data-keep-next") && sameColumn ? natural[index + 1] : undefined
    const needed = next ? next.top + next.height - top : height
    const start = top + shift
    const page = Math.floor(start / PAGE_HEIGHT)
    const limit = (page + 1) * PAGE_HEIGHT - paddingY
    let pushed = 0

    if (start + needed > limit + 0.5 && needed <= usableHeight) {
      pushed = (page + 1) * PAGE_HEIGHT + paddingY - start
      block.style.paddingTop = `${pushed}px`
      shifts.set(column, shift + pushed)
    }
    end = Math.max(end, top + shift + pushed + height)
  })

  return Math.max(1, Math.ceil((end + paddingY - 0.5) / PAGE_HEIGHT))
}

/** Selector de plantilla: abre una galería con el CV del usuario dibujado en cada plantilla. */
function TemplatePicker({ data, onChange, t }: { data: CVData; onChange: (id: TemplateId) => void; t: UIText }) {
  const [open, setOpen] = useState(false)
  const value = resolveTemplateId(data.template)

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition-colors duration-200 hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white"
      >
        <LayoutTemplate className="size-4 text-blue-600 dark:text-blue-300" />
        <span className="text-slate-500 dark:text-slate-400">{t.template}:</span>
        {t.templates[value]}
        <ChevronDown className={cn("size-4 text-slate-400 transition-transform duration-200", open && "rotate-180")} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-[min(34rem,calc(100vw-1.5rem))] rounded-xl border border-slate-200 bg-white p-3 shadow-xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=closed]:zoom-out-95 dark:border-slate-700 dark:bg-slate-900"
        >
          <p className="px-1 pb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">{t.chooseTemplate}</p>
          <div
            role="radiogroup"
            aria-label={t.template}
            className="max-h-[min(30rem,var(--radix-popover-content-available-height))] space-y-4 overflow-y-auto p-1"
          >
            {TEMPLATE_GROUPS.map((group) => (
              <div key={group.category}>
                <p className="pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t.templateGroups[group.category]}
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {group.ids.map((id) => {
              const selected = value === id
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    onChange(id)
                    setOpen(false)
                  }}
                  className="group rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
                >
                  <span
                    className={cn(
                      "relative block overflow-hidden rounded-md border bg-white transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md",
                      selected ? "border-blue-500 ring-2 ring-blue-500" : "border-slate-200 dark:border-slate-700"
                    )}
                    style={{ aspectRatio: "595 / 720" }}
                  >
                    <TemplateThumbnail data={{ ...data, template: id }} />
                    {templateHasPhoto(id) && (
                      <span
                        title={t.withPhoto}
                        className="absolute left-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-slate-900/75 text-white"
                      >
                        <Camera className="size-3" />
                        <span className="sr-only">{t.withPhoto}</span>
                      </span>
                    )}
                    {selected && (
                      <span className="absolute right-1.5 top-1.5 flex size-5 items-center justify-center rounded-full bg-blue-600 text-white shadow">
                        <Check className="size-3" />
                      </span>
                    )}
                  </span>
                  <span className={cn("mt-1.5 block text-xs font-medium", selected ? "text-blue-700 dark:text-blue-300" : "text-slate-700 dark:text-slate-300")}>
                    {t.templates[id]}
                  </span>
                </button>
              )
                })}
                </div>
              </div>
            ))}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

/** Color de la plantilla: una paleta sugerida, cualquier otro color, o volver al propio de la plantilla. */
function ColorPicker({ data, onChange, t }: { data: CVData; onChange: (color: string) => void; t: UIText }) {
  const templateId = resolveTemplateId(data.template)
  const fallback = defaultColorOf(templateId)
  const current = (isHexColor(data.color) ? data.color : fallback).toLowerCase()

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={t.color}
        title={t.color}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition-colors duration-200 hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white"
      >
        <span className="size-4 rounded-full ring-1 ring-black/10 dark:ring-white/30" style={{ backgroundColor: current }} />
        {t.color}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-60 rounded-xl border border-slate-200 bg-white p-3 shadow-xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=closed]:zoom-out-95 dark:border-slate-700 dark:bg-slate-900"
        >
          <div role="radiogroup" aria-label={t.color} className="flex flex-wrap gap-2">
            {COLOR_PRESETS.map((color) => {
              const selected = current === color.toLowerCase()
              return (
                <button
                  key={color}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={color}
                  title={color}
                  onClick={() => onChange(color)}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full ring-1 ring-black/10 transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:ring-white/30 dark:focus-visible:ring-offset-slate-900",
                    selected && "ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-slate-900"
                  )}
                  style={{ backgroundColor: color }}
                >
                  {selected && <Check className="size-3.5 text-white" />}
                </button>
              )
            })}
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input
              type="color"
              value={current}
              onChange={(event) => onChange(event.target.value)}
              className="size-7 cursor-pointer rounded border border-slate-200 bg-transparent p-0.5 dark:border-slate-700"
            />
            {t.colorCustom}
          </label>
          <button
            type="button"
            onClick={() => onChange("")}
            disabled={!isHexColor(data.color)}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <span className="size-4 rounded-full ring-1 ring-black/10 dark:ring-white/30" style={{ backgroundColor: fallback }} />
            {t.colorDefault}
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

export function CVPreviewPane({
  data,
  t,
  onTemplateChange,
  onColorChange,
  attachments,
}: {
  data: CVData
  /** Documentos que irán después del CV al descargar. */
  attachments: Attachment[]
  t: UIText
  onTemplateChange: (id: TemplateId) => void
  /** Cadena vacía = volver al color propio de la plantilla. */
  onColorChange: (color: string) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const [pages, setPages] = useState(1)
  const templateId = resolveTemplateId(data.template)
  const { paddingX, paddingY, sidebarBg, sidebarWidth, sidebarGap } = getTemplate(templateId)
  // Con barra lateral de color, Vit se coloca en la parte blanca.
  const whiteFrom = sidebarBg ? paddingX + sidebarWidth + sidebarGap : 0
  const untouched = isUntouchedCV(data)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver(() => {
      // Oculto (pestaña de edición en móvil) mide 0: se conserva la última escala válida.
      if (container.clientWidth > 0) setScale(Math.min(container.clientWidth / PAGE_WIDTH, 1.5))
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    const run = () => setPages(paginate(paper, paddingY))
    run()
    // Las medidas cambian cuando termina de cargar la tipografía.
    document.fonts?.ready.then(run)
  }, [data, paddingY])

  const paperHeight = pages * PAGE_HEIGHT

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-1 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <TemplatePicker data={data} onChange={onTemplateChange} t={t} />
          {templateIsColorable(templateId) && <ColorPicker data={data} onChange={onColorChange} t={t} />}
        </div>
        <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {t.pagesApprox(pages)}
          {attachments.length > 0 && ` + ${attachments.reduce((total, file) => total + file.pages, 0)} ${t.attachments.inAttachments}`}
        </span>
      </div>

      <div ref={containerRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden rounded-lg">
        <div className="relative" style={{ height: paperHeight * scale }}>
          {/* Va encima de la hoja, no dentro: no forma parte del CV ni del PDF. */}
          <div
            className={cn(
              "pointer-events-none absolute right-0 z-10 flex flex-col items-center px-4 text-center transition-opacity duration-300",
              !untouched && "invisible opacity-0 [transition:opacity_.3s,visibility_0s_.3s]"
            )}
            style={{ top: PAGE_HEIGHT * scale * 0.27, left: whiteFrom * scale }}
          >
            {untouched && <Vit action="wave" onPaper className="w-32 sm:w-40" />}
            <p className="mt-2 text-sm font-semibold text-slate-900">{t.vitHello}</p>
            <p className="mt-0.5 max-w-60 text-sm text-slate-600">{t.vitHint}</p>
          </div>
          <div
            className="relative origin-top-left overflow-hidden bg-white shadow-md ring-1 ring-slate-200 dark:ring-slate-700"
            style={{ width: PAGE_WIDTH, height: paperHeight, transform: `scale(${scale})` }}
          >
            <div ref={paperRef}>
              <CVPaper data={data} namePlaceholder={t.previewName} />
            </div>
            {/* Separación entre hojas: cae sobre los márgenes, nunca sobre el texto. */}
            {Array.from({ length: pages - 1 }, (_, index) => (
              <div
                key={index}
                aria-hidden
                className="pointer-events-none absolute inset-x-0 flex items-center justify-end border-y border-slate-200 bg-slate-100 shadow-[inset_0_3px_4px_-3px_rgba(0,0,0,0.25),inset_0_-3px_4px_-3px_rgba(0,0,0,0.25)] dark:border-slate-700 dark:bg-slate-950"
                style={{ top: (index + 1) * PAGE_HEIGHT - PAGE_GAP / 2, height: PAGE_GAP }}
              >
                <span className="pr-2 text-[7px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t.pageLabel(index + 2)}
                </span>
              </div>
            ))}
          </div>
        </div>
        {attachments.length > 0 && (
          <div className="space-y-2 pt-4">
            <p className="px-1 text-xs font-medium text-slate-600 dark:text-slate-300">{t.attachments.afterCv}</p>
            <ol className="space-y-2">
              {attachments.map((file) => (
                <li key={file.id} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900">
                  <Paperclip className="size-4 shrink-0 text-blue-600 dark:text-blue-300" />
                  <span className="min-w-0 flex-1 truncate text-slate-900 dark:text-slate-100">{file.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{t.attachments.pages(file.pages)}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  )
}
