import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { cleanFiles, deleteCV, getCV, listCVs, newId, putCV, type Attachment, type StoredCV } from "@/lib/cv-library"
import { loadActiveId, saveDraft } from "@/lib/cv-storage"
import { createEmptyCV, normalizeCV, type CVData, type CVLocale } from "@/types/cv"

export type Library = { activeId: string; items: StoredCV[] }

const record = (name: string, data: CVData): StoredCV => ({
  id: newId(),
  name,
  data,
  updatedAt: Date.now(),
  attachments: [],
  includeAttachments: true,
})

/**
 * Abre la biblioteca y decide qué versión se edita. `draft` es lo último escrito (localStorage),
 * que manda sobre lo guardado. La primera vez, ese borrador se convierte en la primera versión.
 * Si IndexedDB no está disponible, se sigue con una sola versión, como antes.
 */
export async function openLibrary(draft: CVData | null, fallback: CVData, firstName: string): Promise<{ library: Library; data: CVData }> {
  try {
    const items = (await listCVs()).map((item) => ({ ...item, data: normalizeCV(item.data) ?? createEmptyCV() }))
    await cleanFiles(items)
    const remembered = loadActiveId()
    const active = items.find((item) => item.id === remembered) ?? (draft ? undefined : items[0])
    if (active) return { library: { activeId: active.id, items }, data: draft ?? active.data }

    const first = record(firstName, draft ?? fallback)
    await putCV(first)
    return { library: { activeId: first.id, items: [first, ...items] }, data: first.data }
  } catch {
    const only = record(firstName, draft ?? fallback)
    return { library: { activeId: only.id, items: [only] }, data: only.data }
  }
}

const copyName = (name: string, taken: string[]) => {
  let next = name
  for (let i = 2; taken.includes(next); i++) next = `${name} ${i}`
  return next
}

export function useCVLibrary({
  initial,
  data,
  locale,
  onOpen,
  onSaveError,
}: {
  initial: Library
  data: CVData
  locale: CVLocale
  /** Pone en el formulario el contenido de otra versión. */
  onOpen: (data: CVData) => void
  onSaveError: () => void
}) {
  const [items, setItems] = useState(initial.items)
  const [activeId, setActiveId] = useState(initial.activeId)
  const active = items.find((item) => item.id === activeId) ?? items[0]
  const { name, attachments, includeAttachments } = active

  const current = useMemo<StoredCV>(
    () => ({ id: activeId, name, data, attachments, includeAttachments, updatedAt: 0 }),
    [activeId, name, data, attachments, includeAttachments]
  )
  const saved = useRef<string | null>(null)

  /** Guarda la versión abierta, si cambió de verdad. */
  const persist = useCallback(
    (cv: StoredCV) => {
      saveDraft(cv.data, cv.id)
      const content = JSON.stringify(cv)
      if (saved.current === content) return
      const isFirst = saved.current === null
      saved.current = content
      const next = { ...cv, updatedAt: Date.now() }
      if (!isFirst) setItems((list) => list.map((item) => (item.id === cv.id ? next : item)))
      putCV(isFirst ? { ...next, updatedAt: items.find((item) => item.id === cv.id)?.updatedAt ?? next.updatedAt } : next).catch(onSaveError)
    },
    [items, onSaveError]
  )

  useEffect(() => {
    const timer = setTimeout(() => persist(current), 300)
    return () => clearTimeout(timer)
  }, [current, persist])

  const update = (id: string, change: Partial<StoredCV>) =>
    setItems((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)))

  const open = (cv: StoredCV) => {
    saved.current = null
    setActiveId(cv.id)
    onOpen({ ...cv.data, locale })
    saveDraft({ ...cv.data, locale }, cv.id)
  }

  const add = (cv: StoredCV) => {
    persist(current)
    setItems((list) => [cv, ...list])
    putCV(cv).catch(onSaveError)
    open(cv)
  }

  return {
    items,
    activeId,
    active,
    attachments,
    includeAttachments,
    setAttachments: (change: (list: Attachment[]) => Attachment[]) =>
      setItems((list) => list.map((item) => (item.id === activeId ? { ...item, attachments: change(item.attachments) } : item))),
    setIncludeAttachments: (include: boolean) => update(activeId, { includeAttachments: include }),
    select: async (id: string) => {
      if (id === activeId) return
      persist(current)
      // Se relee por si otra pestaña la cambió.
      const stored = await getCV(id).catch(() => undefined)
      const cv = stored ? { ...stored, data: normalizeCV(stored.data) ?? createEmptyCV() } : items.find((item) => item.id === id)
      if (!cv) return
      setItems((list) => list.map((item) => (item.id === id ? cv : item)))
      open(cv)
    },
    create: (title: string) => add(record(copyName(title, items.map((item) => item.name)), { ...createEmptyCV(), locale })),
    duplicate: (id: string, suffix: string) => {
      const source = id === activeId ? current : items.find((item) => item.id === id)
      if (!source) return
      // Los archivos no cambian nunca, así que la copia usa los mismos.
      add({ ...source, id: newId(), name: copyName(`${source.name} ${suffix}`, items.map((item) => item.name)), updatedAt: Date.now() })
    },
    rename: (id: string, title: string) => {
      update(id, { name: title })
      const item = items.find((entry) => entry.id === id)
      if (item && id !== activeId) putCV({ ...item, name: title }).catch(onSaveError)
    },
    /** Elimina una versión y devuelve cómo recuperarla. Siempre queda al menos una. */
    remove: (id: string, emptyName: string) => {
      const removed = id === activeId ? { ...current, updatedAt: Date.now() } : items.find((item) => item.id === id)
      if (!removed) return () => {}
      const rest = items.filter((item) => item.id !== id)
      const blank = rest.length === 0 ? record(emptyName, { ...createEmptyCV(), locale }) : null
      setItems(blank ? [blank] : rest)
      deleteCV(id).catch(onSaveError)
      if (blank) putCV(blank).catch(onSaveError)
      if (id === activeId) open(blank ?? rest[0])
      return () => {
        setItems((list) => [removed, ...(blank ? list.filter((item) => item.id !== blank.id) : list)])
        putCV(removed).catch(onSaveError)
        if (blank) deleteCV(blank.id).catch(onSaveError)
        if (id === activeId) open(removed)
      }
    },
  }
}
