import { normalizeCV, type CVData } from "@/types/cv"

const STORAGE_KEY = "cv-harvard:draft"

export function loadDraft(): CVData | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? normalizeCV(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

export function saveDraft(data: CVData) {
  try {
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
