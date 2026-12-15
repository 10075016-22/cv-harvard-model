"use client"

import { useEffect, useRef, useState } from "react"
import { VIT_PARTS, VIT_VIEWBOX, VitEngine, type VitAction, type VitFrame, type VitPart } from "@/lib/vit"
import { useMediaQuery } from "@/lib/hooks"
import { cn } from "@/lib/utils"

const WIDTH: Record<VitPart, number> = { ground: 4, confettiLight: 6, confetti: 6, lines: 6, arm: 9, legs: 9, body: 11, root: 11, arrow: 11, eyes: 8 }

const blue = "stroke-blue-600 dark:stroke-blue-400"
const sky = "stroke-sky-400 dark:stroke-sky-200"
const COLOR: Record<VitPart, string> = {
  ground: "stroke-slate-300 dark:stroke-slate-700",
  confettiLight: sky, confetti: blue, lines: sky, arm: blue, legs: blue, body: blue, root: blue, arrow: blue,
  eyes: "stroke-slate-900 dark:stroke-slate-50",
}

/**
 * Vit es decorativo: no recibe clics ni lo anuncian los lectores de pantalla; el texto que lo acompaña dice lo importante.
 * Con "reducir movimiento" se queda quieto, y fuera de la vista deja de calcularse.
 */
export function Vit({
  action = "idle",
  loop = false,
  onPaper = false,
  className,
}: {
  action?: VitAction
  /** Repite el gesto; si no, lo hace una vez y se queda en reposo. */
  loop?: boolean
  /** Sobre la hoja del CV, que es blanca también en modo oscuro. */
  onPaper?: boolean
  className?: string
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const engineRef = useRef<VitEngine | null>(null)
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)")
  // Primer dibujo, también en el servidor: el logo en reposo.
  const [initial] = useState(() => new VitEngine("idle").tick(0))

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const paths = new Map(VIT_PARTS.map((part) => [part, svg.querySelector(`[data-part="${part}"]`)]))
    const paint = (frame: VitFrame) => {
      for (const part of VIT_PARTS) paths.get(part)?.setAttribute("d", frame[part])
      paths.get("lines")?.setAttribute("opacity", String(frame.linesOpacity))
    }

    if (reduced) {
      engineRef.current = null
      paint(new VitEngine(action, loop).still())
      return
    }

    // El motor se conserva entre gestos para que uno enlace con el siguiente.
    const engine = (engineRef.current ??= new VitEngine(action, loop))
    engine.play(action, loop)

    let request = 0
    let last = 0
    const run = (now: number) => {
      paint(engine.tick(Math.min(0.05, last ? (now - last) / 1000 : 0.016)))
      last = now
      request = requestAnimationFrame(run)
    }
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(request)
      last = 0
      if (entry.isIntersecting) request = requestAnimationFrame(run)
    })
    observer.observe(svg)

    const follow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      const box = svg.getBoundingClientRect()
      const toward = (distance: number, range: number) => Math.min(1, Math.max(-1, distance / range))
      engine.look = [toward(event.clientX - box.left - box.width * 0.37, 320), toward(event.clientY - box.top - box.height * 0.55, 260)]
    }
    window.addEventListener("pointermove", follow, { passive: true })
    return () => {
      cancelAnimationFrame(request)
      observer.disconnect()
      window.removeEventListener("pointermove", follow)
    }
  }, [action, loop, reduced])

  return (
    <svg ref={svgRef} viewBox={VIT_VIEWBOX} aria-hidden className={cn("pointer-events-none shrink-0 overflow-visible", className)}>
      {VIT_PARTS.map((part) => (
        <path
          key={part}
          data-part={part}
          d={initial[part]}
          fill="none"
          strokeWidth={WIDTH[part]}
          strokeMiterlimit={6}
          className={onPaper ? COLOR[part].split(" ")[0] : COLOR[part]}
        />
      ))}
    </svg>
  )
}
