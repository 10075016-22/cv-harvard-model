"use client"

import { useEffect, useRef } from "react"
import { useMediaQuery } from "@/lib/hooks"

/**
 * Foco suave que sigue al puntero en la página de inicio e ilumina la cuadrícula de la portada.
 * Solo con ratón: en pantallas táctiles o con "reducir movimiento" no existe.
 */
export function PointerSpotlight() {
  const enabled = useMediaQuery("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)")
  return enabled ? <Spotlight /> : null
}

function Spotlight() {
  const glowRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const glow = glowRef.current
    const grid = gridRef.current
    if (!glow || !grid) return
    const at = { x: 0, y: 0 }
    const to = { x: 0, y: 0 }
    let visible = false
    let request = 0

    const paint = () => {
      at.x += (to.x - at.x) * 0.16
      at.y += (to.y - at.y) * 0.16
      glow.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`
      const box = grid.getBoundingClientRect()
      if (box.bottom > 0) {
        grid.style.setProperty("--spot-x", `${at.x - box.left}px`)
        grid.style.setProperty("--spot-y", `${at.y - box.top}px`)
      }
      // Se detiene al alcanzar el puntero: sin movimiento no hay trabajo.
      request = Math.hypot(to.x - at.x, to.y - at.y) > 0.3 ? requestAnimationFrame(paint) : 0
    }
    const wake = () => {
      if (!request) request = requestAnimationFrame(paint)
    }
    const show = (next: boolean) => {
      visible = next
      glow.style.opacity = grid.style.opacity = next ? "1" : "0"
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      to.x = event.clientX
      to.y = event.clientY
      // Al entrar aparece donde está el puntero, sin cruzar la pantalla.
      if (!visible) {
        at.x = to.x
        at.y = to.y
        show(true)
      }
      wake()
    }
    const leave = () => show(false)

    window.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("scroll", wake, { passive: true })
    document.documentElement.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(request)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("scroll", wake)
      document.documentElement.removeEventListener("pointerleave", leave)
    }
  }, [])

  return (
    <>
      <div
        ref={gridRef}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[720px] bg-[linear-gradient(to_right,rgba(37,99,235,0.28)_1px,transparent_1px),linear-gradient(to_bottom,rgba(37,99,235,0.28)_1px,transparent_1px)] bg-[size:44px_44px] opacity-0 transition-opacity duration-500 [mask-image:radial-gradient(260px_circle_at_var(--spot-x,-999px)_var(--spot-y,-999px),black,transparent)] dark:bg-[linear-gradient(to_right,rgba(96,165,250,0.32)_1px,transparent_1px),linear-gradient(to_bottom,rgba(96,165,250,0.32)_1px,transparent_1px)]"
      />
      {/* Multiplica en claro y aclara en oscuro: tiñe el fondo sin velar el texto. */}
      <div
        ref={glowRef}
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-20 -ml-[300px] -mt-[300px] size-[600px] rounded-full bg-[radial-gradient(closest-side,rgba(191,219,254,0.6),rgba(191,219,254,0.22)_45%,transparent)] opacity-0 mix-blend-multiply transition-opacity duration-500 dark:bg-[radial-gradient(closest-side,rgba(37,99,235,0.26),rgba(37,99,235,0.09)_45%,transparent)] dark:mix-blend-screen"
      />
    </>
  )
}
