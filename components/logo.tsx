import { cn } from "@/lib/utils"
import { APP_NAME } from "@/lib/brand"

const strokes = { fill: "none", strokeLinejoin: "miter", strokeMiterlimit: 10 } as const

/**
 * Logotipo de CVit: la C se une al vértice de una raíz cuadrada (la V) y la barra de la raíz cubre "it".
 * La C y la raíz van en azul; "it" toma el color del texto, así funciona en claro y en oscuro.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 124 64" role="img" aria-label={APP_NAME} className={cn("h-8 w-auto shrink-0", className)}>
      <g {...strokes} strokeWidth="6">
        <g className="stroke-blue-600 dark:stroke-blue-400">
          <path d="M36 12H11V52H45" />
          <path d="M37 33L45 52 57 12H118" />
        </g>
        <g stroke="currentColor">
          <path d="M74 31V52" />
          <path d="M74 21v6" />
          <path d="M94 23V52" />
          <path d="M85 33H104" />
        </g>
      </g>
    </svg>
  )
}

/** Versión cuadrada (solo la C y la raíz), igual que el favicon de app/icon.svg. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-9 shrink-0 stroke-blue-600 dark:stroke-blue-400", className)}>
      <g {...strokes} strokeWidth="7">
        <path d="M33 11H10V53H38" />
        <path d="M29 33L38 53 49 11H60" />
      </g>
    </svg>
  )
}
