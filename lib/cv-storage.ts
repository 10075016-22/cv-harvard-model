import { normalizeCV, type CVData } from "@/types/cv"

const STORAGE_KEY = "cv-harvard:draft"
const ACTIVE_KEY = "cvit:active-cv"

export function loadDraft(): CVData | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? normalizeCV(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

/** Versión a la que pertenece el borrador. */
export function loadActiveId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_KEY)
  } catch {
    return null
  }
}

/** El borrador y su versión se guardan siempre juntos: con dos pestañas abiertas no se mezclan. */
export function saveDraft(data: CVData, id?: string) {
  try {
    if (id) window.localStorage.setItem(ACTIVE_KEY, id)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Almacenamiento lleno o bloqueado (modo privado): el formulario sigue funcionando sin autoguardado.
  }
}

export function clearDraft() {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignorado: no hay nada que limpiar si el almacenamiento no está disponible.
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Se libera después para no cortar la descarga en navegadores que la inician de forma asíncrona.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
