"use client"

import { useState } from "react"
import * as Popover from "@radix-ui/react-popover"
import { Check, ChevronDown, Copy, FileStack, Pencil, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipProvider } from "@/components/ui/tooltip"
import type { StoredCV } from "@/lib/cv-library"
import type { UIText } from "@/lib/i18n"
import type { CVLocale } from "@/types/cv"
import { cn } from "@/lib/utils"

const action =
  "flex size-8 shrink-0 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"

/** Versiones del CV guardadas en el navegador: abrir, crear, duplicar, renombrar y eliminar. */
export function VersionSwitcher({
  items,
  activeId,
  locale,
  t: text,
  onSelect,
  onCreate,
  onDuplicate,
  onRename,
  onRemove,
}: {
  items: StoredCV[]
  activeId: string
  locale: CVLocale
  t: UIText
  onSelect: (id: string) => void
  onCreate: () => void
  onDuplicate: (id: string) => void
  onRename: (id: string, name: string) => void
  onRemove: (id: string) => void
}) {
  const t = text.versions
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const active = items.find((item) => item.id === activeId) ?? items[0]
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

  const saveName = () => {
    if (editing?.name.trim()) onRename(editing.id, editing.name.trim())
    setEditing(null)
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setEditing(null)
      }}
    >
      <Popover.Trigger
        aria-label={`${t.label}: ${active.name}`}
        className="flex h-9 min-w-0 max-w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 shadow-sm transition-colors hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-600"
      >
        <FileStack className="size-4 shrink-0 text-blue-600 dark:text-blue-300" />
        <span className="truncate">{active.name}</span>
        {items.length > 1 && (
          <span className="shrink-0 rounded-full bg-slate-100 px-1.5 text-xs tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">{items.length}</span>
        )}
        <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition-transform duration-200", open && "rotate-180")} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-[26rem] max-w-[var(--radix-popover-content-available-width)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=closed]:zoom-out-95 dark:border-slate-700 dark:bg-slate-900"
        >
          <p className="px-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{t.title}</p>
          <p className="px-1 pb-2 pt-0.5 text-xs text-muted-foreground">{t.hint}</p>
          <TooltipProvider delayDuration={200}>
            <ul className="max-h-72 space-y-1 overflow-y-auto">
              {items.map((item) => {
                const selected = item.id === activeId
                return (
                  <li
                    key={item.id}
                    className={cn(
                      "flex items-center gap-0.5 rounded-lg pr-1",
                      selected ? "bg-blue-50 dark:bg-blue-500/15" : "hover:bg-slate-100 dark:hover:bg-slate-800"
                    )}
                  >
                    {editing?.id === item.id ? (
                      <form
                        className="flex min-w-0 flex-1 items-center gap-1 p-1"
                        onSubmit={(event) => {
                          event.preventDefault()
                          saveName()
                        }}
                      >
                        <Input
                          autoFocus
                          maxLength={60}
                          aria-label={t.rename}
                          value={editing.name}
                          onFocus={(event) => event.target.select()}
                          onChange={(event) => setEditing({ id: item.id, name: event.target.value })}
                          onKeyDown={(event) => {
                            if (event.key === "Escape") {
                              event.stopPropagation()
                              setEditing(null)
                            }
                          }}
                          className="h-9"
                        />
                        <Tooltip label={t.save}>
                          <button type="submit" aria-label={t.save} className={action}>
                            <Check className="size-4" />
                          </button>
                        </Tooltip>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-current={selected}
                          onClick={() => {
                            onSelect(item.id)
                            setOpen(false)
                          }}
                          className="min-w-0 flex-1 rounded-lg px-2.5 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <span className={cn("block truncate text-sm font-medium", selected ? "text-blue-800 dark:text-blue-100" : "text-slate-900 dark:text-slate-100")}>
                            {item.name}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {t.edited} {date.format(item.updatedAt)}
                          </span>
                        </button>
                        <Tooltip label={t.rename}>
                          <button type="button" onClick={() => setEditing({ id: item.id, name: item.name })} aria-label={`${t.rename}: ${item.name}`} className={action}>
                            <Pencil className="size-4" />
                          </button>
                        </Tooltip>
                        <Tooltip label={t.duplicate}>
                          <button
                            type="button"
                            onClick={() => {
                              onDuplicate(item.id)
                              setOpen(false)
                            }}
                            aria-label={`${t.duplicate}: ${item.name}`}
                            className={action}
                          >
                            <Copy className="size-4" />
                          </button>
                        </Tooltip>
                        <Tooltip label={t.remove}>
                          <button type="button" onClick={() => onRemove(item.id)} aria-label={`${t.remove}: ${item.name}`} className={cn(action, "hover:text-red-600 dark:hover:text-red-400")}>
                            <Trash2 className="size-4" />
                          </button>
                        </Tooltip>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
          </TooltipProvider>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3 w-full"
            onClick={() => {
              onCreate()
              setOpen(false)
            }}
          >
            <Plus /> {t.create}
          </Button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
