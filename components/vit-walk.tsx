"use client"

import { useEffect, useRef, useState } from "react"
import { VitFigure, lookToward, paintVit } from "@/components/vit"
import { useMediaQuery } from "@/lib/hooks"
import { VIT_STRIDE, VitEngine } from "@/lib/vit"

/** Medidas del dibujo de Vit: ancho de su lienzo, esquina y punto donde apoya los pies. */
const CANVAS = 256
const ORIGIN = { x: -42, y: -78 }
const FEET = { x: 53, y: 149 }
/** Pasos completos por segundo: un paseo tranquilo, por muy rápido que se haga scroll. */
const CADENCE = 1.5
/** Distancia del puntero a Vit, en píxeles, para que el foco lo ilumine y para que deje de hacerlo. */
const LIT = { on: 70, off: 110 }
/** Segundos que pasan hasta que la luz vuelve a sorprenderlo. Entre medias solo se para a mirar. */
const USED_TO_IT = 6

/** Un paseo: por dónde va y entre qué posiciones de scroll. */
type Stroll = { x: number; y: number; distance: number; scroll: [number, number] }
type Route = { size: number; strolls: Stroll[] }

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** Posición dentro de la página sin contar animaciones de entrada (los transform no cambian el offset). */
function offsetWithin(element: HTMLElement, root: HTMLElement) {
  let x = 0
  let y = 0
  for (let node: HTMLElement | null = element; node && node !== root; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft
    y += node.offsetTop
  }
  return { x, y }
}

/** Un paseo sobre la hoja de la portada, otro en el borde de cada sección (por lados alternos) y el último junto al pie. */
function planRoute(root: HTMLElement): Route | null {
  const card = root.querySelector<HTMLElement>("[data-vit-start]")
  const sections = [...root.querySelectorAll<HTMLElement>("main > section")]
  if (!card || sections.length < 2) return null

  const width = root.clientWidth
  const view = window.innerHeight
  const end = root.offsetHeight
  const maxScroll = document.documentElement.scrollHeight - view
  const size = width < 640 ? 104 : 128

  const start = offsetWithin(card, root)
  const strolls: Stroll[] = [
    { x: start.x + card.offsetWidth - size * 0.7, y: start.y, distance: -card.offsetWidth * 0.3, scroll: [0, view * 0.5] },
  ]
  const enter = (y: number, scroll: [number, number]) => {
    const outside = size * 0.6
    const distance = outside + clamp(width * 0.28, 120, 360)
    const fromLeft = strolls.length % 2 === 1
    strolls.push({ x: fromLeft ? -outside : width + outside, y, distance: fromLeft ? distance : -distance, scroll })
  }

  sections.slice(1).forEach((section, i) => {
    const { y } = offsetWithin(section, root)
    // Sin hueco bajo el contenido anterior lo taparía.
    if (parseFloat(getComputedStyle(sections[i]).paddingBottom) < size * 0.55) return
    // Solo hay un Vit: los paseos no pueden coincidir en pantalla.
    if (y - strolls[strolls.length - 1].y < view * 0.7 || end - y < view) return
    enter(y, [y - view * 0.95, y - view * 0.5])
  })
  enter(end, [maxScroll - view * 0.25, maxScroll - 8])

  return { size, strolls }
}

/** Vit pasea entre secciones de la página de inicio. Es decorativo y no existe con "reducir movimiento". */
export function VitWalk() {
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)")
  return reduced ? null : <Walk />
}

function Walk() {
  const layerRef = useRef<HTMLDivElement>(null)
  const vitRef = useRef<SVGSVGElement>(null)
  const engineRef = useRef<VitEngine | null>(null)
  const [route, setRoute] = useState<Route | null>(null)

  useEffect(() => {
    const root = layerRef.current?.parentElement
    if (!root) return
    let request = 0
    const measure = () => {
      cancelAnimationFrame(request)
      request = requestAnimationFrame(() => {
        const next = planRoute(root)
        setRoute((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next))
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    window.addEventListener("resize", measure)
    return () => {
      cancelAnimationFrame(request)
      observer.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [])

  useEffect(() => {
    const vit = vitRef.current
    if (!route || !vit) return

    const { size, strolls } = route
    const engine = (engineRef.current ??= new VitEngine("wave"))
    const scale = size / CANVAS
    const topSpeed = CADENCE * VIT_STRIDE * scale

    const progress = ({ scroll: [from, to] }: Stroll) => clamp((window.scrollY - from) / (to - from), 0, 1)
    const onScreen = ({ y }: Stroll) => y > window.scrollY && y - size < window.scrollY + window.innerHeight
    /** Dónde está el puntero en la ventana; null si no hay ratón o salió. */
    let pointer: { x: number; y: number } | null = null
    let lit = false
    let light = 0
    let sinceDazzle = USED_TO_IT
    let current = -1
    let at = 0
    let velocity = 0
    let stride = 0
    let facing = 1
    let turned = 1
    let quiet = 1
    let finished = false
    let request = 0
    let last = 0

    const run = (now: number) => {
      request = requestAnimationFrame(run)
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
      last = now

      // Cambia de paseo solo cuando el anterior ya no se ve, para no desaparecer delante de nadie.
      if (current === -1 || !onScreen(strolls[current])) {
        const next = strolls.findIndex(onScreen)
        if (next === -1) return
        if (next !== current) {
          const first = current === -1
          current = next
          // En la portada ya está de pie sobre la hoja; en el resto entra desde fuera de la pantalla.
          at = next === 0 || first ? progress(strolls[next]) * Math.abs(strolls[next].distance) : 0
          velocity = 0
          facing = turned = next === 0 ? 1 : Math.sign(strolls[next].distance)
          finished = false
        }
      }

      const stroll = strolls[current]
      const length = Math.abs(stroll.distance)
      const direction = Math.sign(stroll.distance)

      const reach = pointer ? Math.hypot(pointer.x - (stroll.x + at * direction), pointer.y + window.scrollY - (stroll.y - 80 * scale)) : Infinity
      const wasLit = lit
      lit = reach < (lit ? LIT.off : LIT.on)
      light += ((lit ? 1 : 0) - light) * Math.min(1, dt * 6)
      sinceDazzle += dt

      // Con la luz encima se para; al apartarla, sigue su camino.
      const gap = progress(stroll) * length - at
      const wanted = lit || Math.abs(gap) < 1.5 ? 0 : clamp(gap * 2.5, -topSpeed, topSpeed)
      velocity += (wanted - velocity) * Math.min(1, dt * (lit ? 16 : 7))
      at = clamp(at + velocity * dt, 0, length)

      const speed = Math.abs(velocity)
      quiet = speed > 4 ? 0 : quiet + dt
      if (quiet === 0) facing = direction * Math.sign(velocity)
      turned += (facing - turned) * Math.min(1, dt * 9)
      stride += (speed * dt) / (VIT_STRIDE * scale)
      engine.gait = { stride }

      if (lit && !wasLit && sinceDazzle > USED_TO_IT) {
        sinceDazzle = 0
        engine.play("dazzle", false)
      } else if (lit) {
        if (engine.walking) engine.play("idle", false)
      } else if (quiet < 0.12) engine.play("walk", true)
      else if (current === strolls.length - 1 && at > length - 4) {
        if (!finished) engine.play("celebrate", false)
        finished = true
      } else if (engine.walking) engine.play("idle", false)

      paintVit(vit, engine.tick(dt))
      const x = stroll.x + at * direction - turned * (FEET.x - ORIGIN.x) * scale
      const y = stroll.y - (FEET.y - ORIGIN.y) * scale
      vit.style.transform = `matrix(${turned}, 0, 0, 1, ${x}, ${y})`
      vit.style.opacity = "1"
      vit.style.filter = light > 0.02 ? `brightness(${1 + light * 0.3}) drop-shadow(0 0 ${12 * light}px rgb(96 165 250 / ${light * 0.75}))` : ""
    }
    request = requestAnimationFrame(run)

    const follow = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      pointer = { x: event.clientX, y: event.clientY }
      const [x, y] = lookToward(vit, event)
      engine.look = [x * facing, y]
    }
    const leave = () => {
      pointer = null
      engine.look = null
    }
    window.addEventListener("pointermove", follow, { passive: true })
    document.documentElement.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(request)
      window.removeEventListener("pointermove", follow)
      document.documentElement.removeEventListener("pointerleave", leave)
    }
  }, [route])

  return (
    <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-[11] overflow-hidden">
      {route && (
        <VitFigure
          ref={vitRef}
          style={{ width: route.size, opacity: 0, transformOrigin: "0 0" }}
          className="absolute left-0 top-0 transition-opacity duration-500 will-change-transform [&_[data-part=ground]]:hidden"
        />
      )}
    </div>
  )
}
