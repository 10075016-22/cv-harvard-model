"use client"

import { useEffect, useId, useRef, useState } from "react";
import type { Control, FieldPath, UseFormReturn } from "react-hook-form";
import { useFieldArray } from "react-hook-form";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import {
  Award,
  Briefcase,
  Camera,
  ChevronDown,
  Crop,
  ExternalLink,
  FileText,
  GraduationCap,
  GripVertical,
  Languages,
  Paperclip,
  Plus,
  Trash2,
  Upload,
  User,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "./ui/textarea";
import {
  emptyComplementary,
  emptyEducation,
  emptyExperience,
  emptyLanguage,
  emptyReference,
  emptySkill,
  REFERENCE_KINDS,
  type CVData,
  type DatedSection,
  type CVLocale,
} from "@/types/cv";
import { dateRange, splitBullets, visibleDates } from "@/lib/cv-format";
import { getTemplate, resolveTemplateId, templateHasPhoto, templateHasReferences } from "@/lib/cv-templates";
import { PhotoCropper } from "@/components/photo-cropper";
import type { UIText } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type SectionId = "contact" | "profile" | "experience" | "education" | "skills" | "complementary" | "languages" | "references" | "attachments";

export const SECTIONS: readonly { id: SectionId; icon: LucideIcon; errorKey?: keyof CVData }[] = [
  { id: "contact", icon: User, errorKey: "personalInfo" },
  { id: "profile", icon: FileText, errorKey: "profile" },
  { id: "experience", icon: Briefcase, errorKey: "experience" },
  { id: "education", icon: GraduationCap, errorKey: "education" },
  { id: "skills", icon: Wrench, errorKey: "skills" },
  { id: "complementary", icon: Award, errorKey: "complementary" },
  { id: "languages", icon: Languages, errorKey: "languages" },
  { id: "references", icon: Users, errorKey: "references" },
  // No son parte del CV, así que no tienen validación.
  { id: "attachments", icon: Paperclip },
];

/** Solo enlaces http(s) válidos se pueden abrir; evita esquemas como javascript:. */
function toExternalUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

const parseSkills = (text: string) => text.split(",").map((item) => item.trim()).filter(Boolean);

function TextField({
  control,
  name,
  label,
  placeholder,
  type,
  disabled,
  className,
  openLinkLabel,
}: {
  control: Control<CVData>;
  name: FieldPath<CVData>;
  label: string;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  className?: string;
  /** Si se indica, el campo es un enlace: muestra un icono para abrirlo en otra pestaña. */
  openLinkLabel?: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const value = (field.value as string | undefined) ?? "";
        const href = openLinkLabel ? toExternalUrl(value) : null;
        return (
          <FormItem className={className}>
            <FormLabel>{label}</FormLabel>
            <div className="relative">
              <FormControl>
                <Input
                  type={type}
                  placeholder={placeholder}
                  {...field}
                  disabled={disabled}
                  value={value}
                  className={openLinkLabel ? "pr-10" : undefined}
                />
              </FormControl>
              {href && (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${openLinkLabel}: ${label}`}
                  title={openLinkLabel}
                  className="absolute right-1 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-blue-500/15 dark:hover:text-blue-300"
                >
                  <ExternalLink className="size-4" />
                </a>
              )}
            </div>
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}

function TextAreaField({
  control,
  name,
  label,
  placeholder,
  description,
  counter,
  className,
}: {
  control: Control<CVData>;
  name: FieldPath<CVData>;
  label?: string;
  placeholder?: string;
  description?: string;
  /** Texto corto a la derecha de la ayuda, por ejemplo el número de viñetas o caracteres. */
  counter?: string;
  className?: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className={className}>
          {label && <FormLabel>{label}</FormLabel>}
          <FormControl>
            <Textarea
              placeholder={placeholder}
              className="min-h-[120px]"
              {...field}
              value={(field.value as string | undefined) ?? ""}
            />
          </FormControl>
          {(description || counter) && (
            <div className="flex items-start justify-between gap-3">
              <FormDescription>{description}</FormDescription>
              {counter && <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{counter}</span>}
            </div>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * Campo de habilidades separadas por comas. Guarda el texto tal cual se escribe
 * (para permitir espacios y comas a medio escribir) y entrega al formulario la lista ya limpia.
 */
function SkillsInput({ value, onChange }: { value: string[]; onChange: (items: string[]) => void }) {
  const [text, setText] = useState(() => value.join(", "));
  const [syncedValue, setSyncedValue] = useState(value);

  // Si el valor cambia desde fuera (limpiar, deshacer), se vuelve a sincronizar el texto.
  // Se ajusta durante el render, que es la forma que recomienda React para derivar estado de una prop.
  if (syncedValue !== value) {
    setSyncedValue(value);
    if (parseSkills(text).join("|") !== value.join("|")) setText(value.join(", "));
  }

  return (
    <Input
      placeholder="JavaScript, TypeScript, Python"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(parseSkills(e.target.value));
      }}
    />
  );
}

/** Foto opcional del CV. Al elegirla se abre el encuadre; solo la muestran las plantillas con foto. */
function PhotoField({ form, t }: { form: UseFormReturn<CVData>; t: UIText }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const photo = form.watch("personalInfo.photo");
  // Imagen original de esta sesión: permite volver a encuadrar sin perder lo que quedó fuera.
  const [original, setOriginal] = useState<string | null>(null);
  const [cropping, setCropping] = useState<string | null>(null);
  const round = getTemplate(form.watch("template")).photoRound;

  const handleFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // permite volver a elegir el mismo archivo
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(t.photoError);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => toast.error(t.photoError);
    reader.onload = () => {
      setOriginal(String(reader.result));
      setCropping(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (cropped: string) => {
    form.setValue("personalInfo.photo", cropped, { shouldDirty: true });
    setCropping(null);
    if (!templateHasPhoto(resolveTemplateId(form.getValues("template")))) toast(t.photoNeedsTemplate);
  };

  return (
    <div className="flex items-center gap-3 rounded-lg border border-dashed border-slate-200 p-3 sm:gap-4 dark:border-slate-700">
      <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full sm:size-16 bg-slate-100 text-slate-400 dark:bg-slate-800">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- es un data URL local; next/image no aporta nada aquí.
          <img src={photo} alt="" className="size-full object-cover" />
        ) : (
          <Camera className="size-6" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{t.photo}</p>
        <p className="text-sm text-muted-foreground">{t.photoHint}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
            <Upload /> {photo ? t.photoChange : t.photoUpload}
          </Button>
          {photo && (
            <Button type="button" variant="outline" size="sm" onClick={() => setCropping(original ?? photo)}>
              <Crop /> {t.photoFrame}
            </Button>
          )}
          {photo && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                form.setValue("personalInfo.photo", "", { shouldDirty: true });
                setOriginal(null);
              }}
            >
              <Trash2 /> {t.photoRemove}
            </Button>
          )}
        </div>
      </div>
      <PhotoCropper source={cropping} round={round} t={t} onCancel={() => setCropping(null)} onSave={handleSave} />
    </div>
  );
}

function CheckboxField({ control, name, label, onChecked }: {
  control: Control<CVData>;
  name: FieldPath<CVData>;
  label: string;
  onChecked: () => void;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex items-center gap-2 space-y-0 self-end pb-2">
          <FormControl>
            <input
              type="checkbox"
              className="size-4 rounded border-slate-300 dark:border-slate-600 accent-blue-600"
              checked={field.value === true}
              onChange={(e) => {
                field.onChange(e.target.checked);
                if (e.target.checked) onChecked();
              }}
            />
          </FormControl>
          <FormLabel className="font-normal">{label}</FormLabel>
        </FormItem>
      )}
    />
  );
}

const daysInMonth = (month: string) => {
  const [year, monthNumber] = month.split("-").map(Number);
  return year && monthNumber ? new Date(Date.UTC(year, monthNumber, 0)).getUTCDate() : 31;
};

/**
 * Fecha como "AAAA-MM", o "AAAA-MM-DD" si la sección pide fecha exacta. El día es un selector aparte y opcional:
 * nunca se inventa, y si el mes nuevo no lo tiene (31 de febrero) se quita.
 */
function DateField({ control, name, label, disabled, exact, t }: {
  control: Control<CVData>;
  name: FieldPath<CVData>;
  label: string;
  disabled?: boolean;
  exact: boolean;
  t: UIText;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const value = (field.value as string | undefined) ?? "";
        const month = value.slice(0, 7);
        const day = value.slice(8, 10);
        const set = (nextMonth: string, nextDay: string) =>
          field.onChange(nextMonth ? (nextDay ? `${nextMonth}-${nextDay}` : nextMonth) : "");
        return (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            {/* Si no caben los dos, el día baja a la línea siguiente en vez de recortar el mes. */}
            <div className="flex flex-wrap gap-2">
              <FormControl>
                <Input
                  type="month"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={month}
                  disabled={disabled}
                  className="w-auto min-w-[min(12.75rem,100%)] flex-1"
                  onChange={(event) => {
                    const nextMonth = event.target.value;
                    set(nextMonth, day && Number(day) <= daysInMonth(nextMonth) ? day : "");
                  }}
                />
              </FormControl>
              {exact && (
                <select
                  aria-label={`${t.day}: ${label}`}
                  value={day}
                  disabled={disabled || !month}
                  onChange={(event) => set(month, event.target.value)}
                  className="h-10 w-[4.5rem] shrink-0 rounded-md border border-input bg-background px-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                >
                  <option value="">{t.day}</option>
                  {Array.from({ length: daysInMonth(month) }, (_, index) => String(index + 1).padStart(2, "0")).map((option) => (
                    <option key={option} value={option}>{Number(option)}</option>
                  ))}
                </select>
              )}
            </div>
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}

/** Opciones de una sección con fechas: mostrar el día y ordenar la hoja por fecha. Se guardan en el CV. */
function DateOptions({ form, section, t }: { form: UseFormReturn<CVData>; section: DatedSection; t: UIText }) {
  const exact = (form.watch("exactDates") ?? []).includes(section);
  const sorted = !(form.watch("manualOrder") ?? []).includes(section);
  const toggle = (key: "exactDates" | "manualOrder", on: boolean) => {
    const list = (form.getValues(key) ?? []).filter((item) => item !== section);
    form.setValue(key, on ? [...list, section] : list, { shouldDirty: true });
  };
  const options = [
    { id: `${section}-exact`, label: t.exactDates, checked: exact, onChange: (on: boolean) => toggle("exactDates", on) },
    { id: `${section}-sorted`, label: t.sortByDate, checked: sorted, onChange: (on: boolean) => toggle("manualOrder", !on) },
  ];
  const hint = [exact && t.exactDatesHint, sorted ? t.sortByDateHint : t.manualOrderHint].filter(Boolean).join(" ");
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {options.map((option) => (
          <label key={option.id} htmlFor={option.id} className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input
              id={option.id}
              type="checkbox"
              className="size-4 rounded border-slate-300 accent-blue-600 dark:border-slate-600"
              checked={option.checked}
              onChange={(event) => option.onChange(event.target.checked)}
            />
            {option.label}
          </label>
        ))}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

/**
 * Contenedor que se abre y se cierra con una transición de altura (de 0 a su alto natural)
 * y de opacidad. El contenido sigue montado mientras está cerrado, pero queda inerte:
 * no recibe foco ni lo leen los lectores de pantalla.
 */
function Collapse({ open, id, children }: { open: boolean; id?: string; children: React.ReactNode }) {
  // Mientras se anima se recorta el contenido; una vez abierto deja de recortarse
  // para no cortar una entrada que se está arrastrando ni los anillos de foco.
  const [settled, setSettled] = useState(open);
  const [wasOpen, setWasOpen] = useState(open);

  // Al empezar a cerrarse vuelve a recortar; se ajusta durante el render al cambiar la prop.
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) setSettled(false);
  }

  return (
    <div
      id={id}
      inert={!open}
      onTransitionEnd={(event) => {
        if (event.target === event.currentTarget && event.propertyName === "grid-template-rows") setSettled(open);
      }}
      className={cn(
        // Columna con mínimo 0: sin esto, un contenido que no se puede encoger ensancha la tarjeta más que la pantalla.
        "grid grid-cols-[minmax(0,1fr)] transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
        open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      )}
    >
      <div className={cn("min-h-0 min-w-0", open && settled ? "overflow-visible" : "overflow-hidden")}>{children}</div>
    </div>
  );
}

const COLLAPSED_KEY = "cv-harvard:collapsed-sections"
const SECTION_EVENT = "cv:sections"

type SectionEvent = { open: boolean; id?: SectionId }

/** Abre o pliega secciones desde fuera: una concreta (al navegar a ella) o todas a la vez. */
export function setSectionsOpen(open: boolean, id?: SectionId) {
  window.dispatchEvent(new CustomEvent<SectionEvent>(SECTION_EVENT, { detail: { open, id } }))
}

function readCollapsed(): SectionId[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(COLLAPSED_KEY) ?? "[]")
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

/** Tarjeta de sección plegable. Recuerda su estado y se abre sola si contiene errores. */
export function Section({
  id,
  icon: Icon,
  title,
  hint,
  count,
  hasError,
  t,
  children,
}: {
  id: SectionId;
  icon: LucideIcon;
  title: string;
  hint: string;
  /** Número de entradas, visible en la cabecera para saber qué hay dentro sin abrirla. */
  count?: number;
  hasError: boolean;
  t: UIText;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(() => !readCollapsed().includes(id));
  const expanded = open || hasError;

  const update = (next: boolean) => {
    setOpen(next);
    const collapsed = readCollapsed().filter((item) => item !== id);
    try {
      window.localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next ? collapsed : [...collapsed, id]));
    } catch {
      // Sin almacenamiento disponible el plegado simplemente no se recuerda.
    }
  };

  useEffect(() => {
    const onEvent = (event: Event) => {
      const detail = (event as CustomEvent<SectionEvent>).detail;
      if (!detail.id || detail.id === id) update(detail.open);
    };
    window.addEventListener(SECTION_EVENT, onEvent);
    return () => window.removeEventListener(SECTION_EVENT, onEvent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn(
        "scroll-mt-44 rounded-xl lg:scroll-mt-36 border bg-white shadow-sm dark:bg-slate-900",
        hasError ? "border-red-300 dark:border-red-500/50" : "border-slate-200 dark:border-slate-800"
      )}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={`${id}-content`}
        aria-label={`${expanded ? t.collapse : t.expand}: ${title}`}
        onClick={() => update(!expanded)}
        className={cn(
          "flex w-full items-start gap-3 rounded-xl border-b border-transparent px-5 py-4 text-left transition-colors duration-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:hover:bg-slate-800/60",
          expanded && "rounded-b-none border-slate-100 dark:border-slate-800"
        )}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span id={`${id}-title`} className="flex items-center gap-2 text-base font-semibold leading-tight text-slate-900 dark:text-slate-100">
            {title}
            {count !== undefined && count > 0 && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {count}
              </span>
            )}
          </span>
          <span className={cn("mt-0.5 block text-sm text-muted-foreground", !expanded && "truncate")}>{hint}</span>
        </span>
        <ChevronDown className={cn("mt-2 size-4 shrink-0 text-slate-400 transition-transform duration-300", expanded && "rotate-180")} />
      </button>
      <Collapse open={expanded} id={`${id}-content`}>
        <div className="space-y-3 p-5">{children}</div>
      </Collapse>
    </section>
  );
}

export function SortableList({ ids, onMove, children }: { ids: string[]; onMove: (from: number, to: number) => void; children: React.ReactNode }) {
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    onMove(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };

  return (
    <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

/** Entrada plegable y arrastrable. Las nuevas (sin título) empiezan abiertas; las que tienen errores se abren solas. */
function Entry({
  id,
  title,
  subtitle,
  hasError,
  onRemove,
  draggable = true,
  t,
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  hasError: boolean;
  onRemove?: () => void;
  /** Sin asa cuando la sección se ordena sola por fecha: arrastrar no cambiaría nada en la hoja. */
  draggable?: boolean;
  t: UIText;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const [open, setOpen] = useState(!title);
  const expanded = open || hasError;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "rounded-lg border bg-white dark:bg-slate-900/60",
        hasError ? "border-red-300 dark:border-red-500/50" : "border-slate-200 dark:border-slate-800",
        isDragging && "relative z-10 shadow-lg ring-2 ring-blue-200 dark:ring-blue-500/40"
      )}
    >
      <div className="flex items-center gap-1 px-2 py-2">
        {draggable && <button
          type="button"
          aria-label={t.dragToReorder}
          title={t.dragToReorder}
          className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" />
        </button>}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={`${expanded ? t.collapse : t.expand}: ${title || t.newEntry}`}
          onClick={() => setOpen(!expanded)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-2 py-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <span className="min-w-0 flex-1">
            <span className={cn("block truncate text-sm font-medium", title ? "text-slate-900 dark:text-slate-100" : "text-slate-400")}>
              {title || t.newEntry}
            </span>
            {subtitle && <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>}
          </span>
          <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition-transform duration-300", expanded && "rotate-180")} />
        </button>
        {onRemove && (
          <button
            type="button"
            aria-label={`${t.remove}: ${title || t.newEntry}`}
            title={t.remove}
            onClick={onRemove}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
      <Collapse open={expanded}>
        <div className="grid grid-cols-1 gap-4 border-t border-slate-100 dark:border-slate-800 p-4 sm:grid-cols-2">{children}</div>
      </Collapse>
    </div>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      className="w-full border-dashed text-slate-600 dark:text-slate-300 hover:border-blue-300 dark:hover:border-blue-500/60 hover:bg-blue-50 dark:hover:bg-blue-500/15 hover:text-blue-700 dark:hover:text-blue-300"
      onClick={onClick}
    >
      <Plus /> {label}
    </Button>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="rounded-lg bg-slate-50 px-4 py-6 dark:bg-slate-800/50 text-center text-sm text-muted-foreground">{text}</p>;
}

const joinParts = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" · ");

export function CVFormSections({
  form,
  t,
  locale,
  cvId,
  children,
}: {
  form: UseFormReturn<CVData>;
  t: UIText;
  locale: CVLocale;
  /** Versión abierta: al cambiarla se olvida la foto original que se estaba encuadrando. */
  cvId: string;
  /** Secciones que no forman parte del CV, al final. */
  children?: React.ReactNode;
}) {
  const { control } = form;
  // locale es el idioma de la interfaz: los resúmenes de cada entrada son interfaz, no parte del CV.
  const errors = form.formState.errors;

  const experience = useFieldArray({ control, name: "experience" });
  const education = useFieldArray({ control, name: "education" });
  const skills = useFieldArray({ control, name: "skills" });
  const complementary = useFieldArray({ control, name: "complementary" });
  const languages = useFieldArray({ control, name: "languages" });
  const references = useFieldArray({ control, name: "references" });
  const showsReferences = templateHasReferences(resolveTemplateId(form.watch("template")));

  /** Elimina y ofrece deshacer en un toast, en vez de pedir confirmación antes. */
  const removeWithUndo = <T,>(item: T, remove: () => void, restore: (item: T) => void) => {
    remove();
    toast(t.entryRemoved, { action: { label: t.undo, onClick: () => restore(item) } });
  };

  const profileLength = (form.watch("profile") ?? "").length;
  const exactDates = form.watch("exactDates") ?? [];
  const manualOrder = form.watch("manualOrder") ?? [];

  return (
    <div className="space-y-5">
      <Section id="contact" icon={User} title={t.contact} hint={t.contactHint} hasError={!!errors.personalInfo} t={t}>
        <PhotoField key={cvId} form={form} t={t} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField control={control} name="personalInfo.name" label={t.fullName} placeholder={t.fullNamePlaceholder} />
          <TextField control={control} name="personalInfo.title" label={t.professionalTitle} placeholder={t.professionalTitlePlaceholder} />
          <TextField control={control} name="personalInfo.email" label={t.email} placeholder={t.emailPlaceholder} type="email" />
          <TextField control={control} name="personalInfo.phone" label={t.phone} placeholder={t.phonePlaceholder} />
          <TextField control={control} name="personalInfo.location" label={t.location} placeholder={t.locationPlaceholder} className="sm:col-span-2" />
          <TextField control={control} name="personalInfo.linkedin" label={t.linkedin} placeholder={t.linkedinPlaceholder} openLinkLabel={t.openLink} />
          <TextField control={control} name="personalInfo.website" label={t.website} placeholder={t.websitePlaceholder} openLinkLabel={t.openLink} />
        </div>
      </Section>

      <Section id="profile" icon={FileText} title={t.profile} hint={t.profileHint} hasError={!!errors.profile} t={t}>
        <TextAreaField control={control} name="profile" placeholder={t.profilePlaceholder} counter={String(profileLength)} />
      </Section>

      <Section id="experience" icon={Briefcase} title={t.experience} hint={t.experienceHint} count={experience.fields.length} hasError={!!errors.experience} t={t}>
        <DateOptions form={form} section="experience" t={t} />
        <SortableList ids={experience.fields.map((item) => item.id)} onMove={experience.move}>
          {experience.fields.map((item, index) => {
            const value = form.watch(`experience.${index}`);
            return (
              <Entry
                key={item.id}
                id={item.id}
                t={t}
                title={value?.position || value?.company || ""}
                subtitle={joinParts(value?.position ? value?.company : undefined, value ? dateRange(visibleDates(value, exactDates.includes("experience")), locale) : undefined)}
                hasError={!!errors.experience?.[index]}
                draggable={manualOrder.includes("experience")}
                onRemove={
                  experience.fields.length > 1
                    ? () => removeWithUndo(form.getValues(`experience.${index}`), () => experience.remove(index), (removed) => experience.insert(index, removed))
                    : undefined
                }
              >
                <TextField control={control} name={`experience.${index}.company`} label={t.company} placeholder={t.companyPlaceholder} />
                <TextField control={control} name={`experience.${index}.position`} label={t.position} placeholder={t.positionPlaceholder} />
                <DateField control={control} name={`experience.${index}.startDate`} label={t.startDate} exact={exactDates.includes("experience")} t={t} />
                <DateField control={control} name={`experience.${index}.endDate`} label={t.endDate} disabled={value?.isCurrent === true} exact={exactDates.includes("experience")} t={t} />
                <TextField control={control} name={`experience.${index}.location`} label={t.location} placeholder={t.locationPlaceholder} />
                <CheckboxField
                  control={control}
                  name={`experience.${index}.isCurrent`}
                  label={t.currentJob}
                  onChecked={() => form.setValue(`experience.${index}.endDate`, "", { shouldValidate: true })}
                />
                <TextAreaField
                  control={control}
                  name={`experience.${index}.description`}
                  label={t.description}
                  placeholder={t.experienceDescriptionPlaceholder}
                  description={t.experienceBulletsHint}
                  counter={`${splitBullets(value?.description).length} •`}
                  className="sm:col-span-2"
                />
              </Entry>
            );
          })}
        </SortableList>
        <AddButton label={t.addExperience} onClick={() => experience.append({ ...emptyExperience })} />
      </Section>

      <Section id="education" icon={GraduationCap} title={t.education} hint={t.educationHint} count={education.fields.length} hasError={!!errors.education} t={t}>
        <DateOptions form={form} section="education" t={t} />
        <SortableList ids={education.fields.map((item) => item.id)} onMove={education.move}>
          {education.fields.map((item, index) => {
            const value = form.watch(`education.${index}`);
            return (
              <Entry
                key={item.id}
                id={item.id}
                t={t}
                title={value?.degree || value?.institution || ""}
                subtitle={joinParts(value?.degree ? value?.institution : undefined, value ? dateRange(visibleDates(value, exactDates.includes("education")), locale) : undefined)}
                hasError={!!errors.education?.[index]}
                draggable={manualOrder.includes("education")}
                onRemove={
                  education.fields.length > 1
                    ? () => removeWithUndo(form.getValues(`education.${index}`), () => education.remove(index), (removed) => education.insert(index, removed))
                    : undefined
                }
              >
                <TextField control={control} name={`education.${index}.institution`} label={t.institution} placeholder={t.universityPlaceholder} />
                <TextField control={control} name={`education.${index}.degree`} label={t.degree} placeholder={t.degreePlaceholder} />
                <DateField control={control} name={`education.${index}.startDate`} label={t.startDate} exact={exactDates.includes("education")} t={t} />
                <DateField control={control} name={`education.${index}.endDate`} label={t.endDate} exact={exactDates.includes("education")} t={t} />
                <TextField control={control} name={`education.${index}.location`} label={t.location} placeholder={t.locationPlaceholder} className="sm:col-span-2" />
                <TextAreaField
                  control={control}
                  name={`education.${index}.description`}
                  label={t.descriptionOptional}
                  placeholder={t.educationDescriptionPlaceholder}
                  className="sm:col-span-2"
                />
              </Entry>
            );
          })}
        </SortableList>
        <AddButton label={t.addEducation} onClick={() => education.append({ ...emptyEducation })} />
      </Section>

      <Section id="skills" icon={Wrench} title={t.skills} hint={t.skillsSectionHint} count={skills.fields.length} hasError={!!errors.skills} t={t}>
        {skills.fields.length === 0 && <EmptyState text={t.emptySection} />}
        <SortableList ids={skills.fields.map((item) => item.id)} onMove={skills.move}>
          {skills.fields.map((item, index) => {
            const value = form.watch(`skills.${index}`);
            return (
              <Entry
                key={item.id}
                id={item.id}
                t={t}
                title={value?.category || ""}
                subtitle={value?.items?.join(", ")}
                hasError={!!errors.skills?.[index]}
                onRemove={() => removeWithUndo(form.getValues(`skills.${index}`), () => skills.remove(index), (removed) => skills.insert(index, removed))}
              >
                <TextField control={control} name={`skills.${index}.category`} label={t.category} placeholder={t.categoryPlaceholder} className="sm:col-span-2" />
                <FormField
                  control={control}
                  name={`skills.${index}.items`}
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>{t.skillItems}</FormLabel>
                      <FormControl>
                        <SkillsInput value={Array.isArray(field.value) ? field.value : []} onChange={field.onChange} />
                      </FormControl>
                      <FormDescription>{t.skillsHint}</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </Entry>
            );
          })}
        </SortableList>
        <AddButton label={t.addCategory} onClick={() => skills.append({ ...emptySkill })} />
      </Section>

      <Section id="complementary" icon={Award} title={t.complementary} hint={t.complementaryHint} count={complementary.fields.length} hasError={!!errors.complementary} t={t}>
        {complementary.fields.length === 0 && <EmptyState text={t.emptySection} />}
        <DateOptions form={form} section="complementary" t={t} />
        <SortableList ids={complementary.fields.map((item) => item.id)} onMove={complementary.move}>
          {complementary.fields.map((item, index) => {
            const value = form.watch(`complementary.${index}`);
            return (
              <Entry
                key={item.id}
                id={item.id}
                t={t}
                title={value?.title || ""}
                subtitle={joinParts(value?.institution, value ? dateRange(visibleDates(value, exactDates.includes("complementary")), locale) : undefined)}
                hasError={!!errors.complementary?.[index]}
                draggable={manualOrder.includes("complementary")}
                onRemove={() => removeWithUndo(form.getValues(`complementary.${index}`), () => complementary.remove(index), (removed) => complementary.insert(index, removed))}
              >
                <TextField control={control} name={`complementary.${index}.title`} label={t.complementaryTitle} placeholder={t.complementaryTitlePlaceholder} />
                <TextField control={control} name={`complementary.${index}.institution`} label={t.institution} placeholder={t.institutePlaceholder} />
                <DateField control={control} name={`complementary.${index}.startDate`} label={t.startDate} exact={exactDates.includes("complementary")} t={t} />
                <DateField control={control} name={`complementary.${index}.endDate`} label={t.endDateOptional} disabled={value?.isCurrent === true} exact={exactDates.includes("complementary")} t={t} />
                <TextField control={control} name={`complementary.${index}.type`} label={t.type} placeholder={t.typePlaceholder} />
                <CheckboxField
                  control={control}
                  name={`complementary.${index}.isCurrent`}
                  label={t.inProgress}
                  onChecked={() => form.setValue(`complementary.${index}.endDate`, "", { shouldValidate: true })}
                />
              </Entry>
            );
          })}
        </SortableList>
        <AddButton label={t.addComplementary} onClick={() => complementary.append({ ...emptyComplementary })} />
      </Section>

      <Section id="languages" icon={Languages} title={t.languages} hint={t.languagesHint} count={languages.fields.length} hasError={!!errors.languages} t={t}>
        {languages.fields.length === 0 && <EmptyState text={t.emptySection} />}
        <SortableList ids={languages.fields.map((item) => item.id)} onMove={languages.move}>
          {languages.fields.map((item, index) => {
            const value = form.watch(`languages.${index}`);
            return (
              <Entry
                key={item.id}
                id={item.id}
                t={t}
                title={value?.language || ""}
                subtitle={value?.level}
                hasError={!!errors.languages?.[index]}
                onRemove={() => removeWithUndo(form.getValues(`languages.${index}`), () => languages.remove(index), (removed) => languages.insert(index, removed))}
              >
                <TextField control={control} name={`languages.${index}.language`} label={t.languageItem} placeholder={t.languagePlaceholder} />
                <TextField control={control} name={`languages.${index}.level`} label={t.level} placeholder={t.levelPlaceholder} />
              </Entry>
            );
          })}
        </SortableList>
        <AddButton label={t.addLanguage} onClick={() => languages.append({ ...emptyLanguage })} />
      </Section>

      <Section
        id="references"
        icon={Users}
        title={t.references}
        hint={showsReferences ? t.referencesHint : t.referencesHiddenHint}
        count={references.fields.length}
        hasError={!!errors.references}
        t={t}
      >
        {references.fields.length === 0 && <EmptyState text={t.emptySection} />}
        <SortableList ids={references.fields.map((item) => item.id)} onMove={references.move}>
          {references.fields.map((item, index) => {
            const value = form.watch(`references.${index}`);
            return (
              <Entry
                key={item.id}
                id={item.id}
                t={t}
                title={value?.name || ""}
                subtitle={joinParts(value ? t.referenceKinds[value.kind] : undefined, value?.position, value?.company)}
                hasError={!!errors.references?.[index]}
                onRemove={() => removeWithUndo(form.getValues(`references.${index}`), () => references.remove(index), (removed) => references.insert(index, removed))}
              >
                <TextField control={control} name={`references.${index}.name`} label={t.referenceName} placeholder={t.referenceNamePlaceholder} />
                <FormField
                  control={control}
                  name={`references.${index}.kind`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t.referenceKind}</FormLabel>
                      <FormControl>
                        <select
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:text-sm"
                          {...field}
                        >
                          {REFERENCE_KINDS.map((kind) => (
                            <option key={kind} value={kind}>
                              {t.referenceKinds[kind]}
                            </option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <TextField control={control} name={`references.${index}.position`} label={t.referencePosition} placeholder={t.referencePositionPlaceholder} />
                <TextField control={control} name={`references.${index}.company`} label={t.referenceCompany} placeholder={t.companyPlaceholder} />
                <TextField control={control} name={`references.${index}.phone`} label={t.referencePhone} placeholder={t.phonePlaceholder} />
                <TextField control={control} name={`references.${index}.email`} label={t.referenceEmail} placeholder={t.referenceEmailPlaceholder} type="email" />
              </Entry>
            );
          })}
        </SortableList>
        <AddButton label={t.addReference} onClick={() => references.append({ ...emptyReference })} />
      </Section>

      {children}
    </div>
  );
}
