"use client"

import { useCallback, useState } from "react"
import Cropper, { type Area } from "react-easy-crop"
import * as Dialog from "@radix-ui/react-dialog"
import { ZoomIn, ZoomOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { UIText } from "@/lib/i18n"

const OUTPUT_SIZE = 360

/** Dibuja la zona elegida en un cuadrado pequeño y la devuelve como JPEG (data URL). */
async function cropToDataUrl(source: string, area: Area) {
  const image = new Image()
  image.src = source
  await image.decode()
  const canvas = document.createElement("canvas")
  canvas.width = OUTPUT_SIZE
  canvas.height = OUTPUT_SIZE
  const context = canvas.getContext("2d")
  if (!context) throw new Error("canvas no disponible")
  // Fondo blanco por si la imagen tiene transparencia (JPEG no la admite).
  context.fillStyle = "#fff"
  context.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  return canvas.toDataURL("image/jpeg", 0.88)
}

/** Diálogo para encuadrar la foto: se arrastra para moverla y se acerca con el control. */
export function PhotoCropper({
  source,
  round,
  t,
  onCancel,
  onSave,
}: {
  /** Imagen a encuadrar; null mantiene el diálogo cerrado. */
  source: string | null
  round: boolean
  t: UIText
  onCancel: () => void
  onSave: (photo: string) => void
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<Area | null>(null)
  const [saving, setSaving] = useState(false)
  const handleComplete = useCallback((_: Area, pixels: Area) => setArea(pixels), [])

  const handleSave = async () => {
    if (!source || !area) return
    setSaving(true)
    try {
      onSave(await cropToDataUrl(source, area))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog.Root
      open={!!source}
      onOpenChange={(open) => {
        if (!open) onCancel()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in data-[state=closed]:animate-out data-[state=closed]:fade-out" />
        <Dialog.Content
          onOpenAutoFocus={() => {
            setCrop({ x: 0, y: 0 })
            setZoom(1)
          }}
          className="fixed left-1/2 top-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=closed]:zoom-out-95 dark:border-slate-700 dark:bg-slate-900"
        >
          <Dialog.Title className="text-base font-semibold text-slate-900 dark:text-slate-100">{t.photoFrameTitle}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">{t.photoFrameHint}</Dialog.Description>

          <div className="relative mt-4 h-72 overflow-hidden rounded-xl bg-slate-900">
            {source && (
              <Cropper
                image={source}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape={round ? "round" : "rect"}
                showGrid={false}
                minZoom={1}
                maxZoom={4}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={handleComplete}
              />
            )}
          </div>

          <label className="mt-4 flex items-center gap-3 text-slate-500 dark:text-slate-400">
            <ZoomOut className="size-4 shrink-0" />
            <input
              type="range"
              min={1}
              max={4}
              step={0.01}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              aria-label={t.zoom}
              className="h-1.5 w-full cursor-pointer accent-blue-600"
            />
            <ZoomIn className="size-4 shrink-0" />
          </label>

          <div className="mt-5 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              {t.cancel}
            </Button>
            <Button type="button" disabled={!area || saving} onClick={handleSave} className="bg-blue-600 text-white hover:bg-blue-700">
              {t.save}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
