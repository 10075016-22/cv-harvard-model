"use client"

import { useRef, useState } from "react"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { toast } from "sonner"
import { FileText, GripVertical, Loader2, Paperclip, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Section, SortableList } from "@/components/cv-form"
import { newId, putFile, type Attachment } from "@/lib/cv-library"
import { MAX_TOTAL, formatSize, readPdf, type AttachmentProblem } from "@/lib/pdf-attachments"
import type { UIText } from "@/lib/i18n"
import type { CVLocale } from "@/types/cv"
import { cn } from "@/lib/utils"

const iconButton =
  "flex size-8 shrink-0 items-center justify-center rounded-md text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"

function AttachmentRow({ file, locale, t, onRemove }: { file: Attachment; locale: CVLocale; t: UIText; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: file.id })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2 py-2 dark:border-slate-800 dark:bg-slate-900/60",
        isDragging && "relative z-10 shadow-lg ring-2 ring-blue-200 dark:ring-blue-500/40"
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`${t.dragToReorder}: ${file.name}`}
        title={t.dragToReorder}
        className={cn(iconButton, "cursor-grab touch-none hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing dark:hover:bg-slate-800")}
      >
        <GripVertical className="size-4" />
      </button>
      <FileText className="size-4 shrink-0 text-blue-600 dark:text-blue-300" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{file.name}</p>
        <p className="text-xs text-muted-foreground">
          {t.attachments.pages(file.pages)} · {formatSize(file.size, locale)}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`${t.remove}: ${file.name}`}
        title={t.remove}
        className={cn(iconButton, "hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400")}
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  )
}

/** PDF que se unen al final del CV. Se guardan en el navegador, junto a la versión abierta. */
export function AttachmentsSection({
  files,
  include,
  locale,
  t,
  onChange,
  onIncludeChange,
}: {
  files: Attachment[]
  include: boolean
  locale: CVLocale
  t: UIText
  onChange: (change: (list: Attachment[]) => Attachment[]) => void
  onIncludeChange: (include: boolean) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [reading, setReading] = useState(false)
  const [dragging, setDragging] = useState(false)

  const add = async (list: FileList | null) => {
    if (!list || list.length === 0 || reading) return
    setReading(true)
    let total = files.reduce((sum, file) => sum + file.size, 0)
    const fail = (problem: AttachmentProblem, name: string) => toast.error(t.attachments.problems[problem](name))
    for (const file of Array.from(list)) {
      const result = await readPdf(file)
      if (typeof result === "string") {
        fail(result, file.name)
        continue
      }
      if (total + file.size > MAX_TOTAL) {
        fail("total", file.name)
        continue
      }
      const attachment = { id: newId(), name: file.name, size: file.size, pages: result.pages }
      try {
        await putFile(attachment.id, result.bytes)
        total += file.size
        onChange((current) => [...current, attachment])
      } catch {
        toast.error(t.attachments.storeError)
      }
    }
    setReading(false)
  }

  const remove = (file: Attachment, index: number) => {
    onChange((current) => current.filter((item) => item.id !== file.id))
    toast(t.entryRemoved, {
      action: { label: t.undo, onClick: () => onChange((current) => [...current.slice(0, index), file, ...current.slice(index)]) },
    })
  }

  return (
    <Section id="attachments" icon={Paperclip} title={t.attachments.title} hint={t.attachments.hint} count={files.length} hasError={false} t={t}>
      <SortableList
        ids={files.map((file) => file.id)}
        onMove={(from, to) =>
          onChange((current) => {
            const next = [...current]
            next.splice(to, 0, ...next.splice(from, 1))
            return next
          })
        }
      >
        {files.map((file, index) => (
          <AttachmentRow key={file.id} file={file} locale={locale} t={t} onRemove={() => remove(file, index)} />
        ))}
      </SortableList>

      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          add(event.dataTransfer.files)
        }}
        className={cn(
          "flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors duration-200",
          dragging ? "border-blue-500 bg-blue-50 dark:bg-blue-500/10" : "border-slate-300 dark:border-slate-700"
        )}
      >
        <p className="text-sm text-slate-700 dark:text-slate-300">{t.attachments.drop}</p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          className="hidden"
          onChange={(event) => {
            const list = event.target.files
            void add(list).finally(() => {
              if (inputRef.current) inputRef.current.value = "" // permite volver a elegir el mismo archivo
            })
          }}
        />
        <Button type="button" variant="outline" size="sm" disabled={reading} onClick={() => inputRef.current?.click()}>
          {reading ? <Loader2 className="animate-spin" /> : <Upload />} {reading ? t.attachments.reading : t.attachments.add}
        </Button>
        <p className="text-xs text-muted-foreground">{t.attachments.limits}</p>
      </div>

      {files.length > 0 && (
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={include}
            onChange={(event) => onIncludeChange(event.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-blue-600"
          />
          <span>
            <span className="font-medium text-slate-900 dark:text-slate-100">{t.attachments.include}</span>
            <span className="block text-muted-foreground">{t.attachments.includeHint}</span>
          </span>
        </label>
      )}
    </Section>
  )
}
