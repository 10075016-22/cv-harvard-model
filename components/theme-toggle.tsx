"use client"

import { flushSync } from "react-dom"
import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"
import { cn } from "@/lib/utils"
import { useHydrated } from "@/lib/hooks"

/**
 * Cambia entre modo claro y oscuro. El nuevo tema se revela con un círculo que crece
 * desde el botón (View Transitions); donde no hay soporte, los colores se funden.
 */
export function ThemeToggle({ labels, className }: { labels: { dark: string; light: string }; className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useHydrated()
  const isDark = mounted && resolvedTheme === "dark"

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const next = isDark ? "light" : "dark"
    const root = document.documentElement
    const apply = () => {
      // Se cambia la clase aquí mismo para que la captura de la transición ya vea el tema nuevo.
      root.classList.toggle("dark", next === "dark")
      root.style.colorScheme = next
      flushSync(() => setTheme(next))
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply()

    if (!document.startViewTransition) {
      root.classList.add("theme-fade")
      apply()
      window.setTimeout(() => root.classList.remove("theme-fade"), 500)
      return
    }

    const rect = event.currentTarget.getBoundingClientRect()
    const x = rect.left + rect.width / 2
    const y = rect.top + rect.height / 2
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
    const transition = document.startViewTransition(apply)
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" }
      )
    })
  }

  const label = isDark ? labels.light : labels.dark
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn(
        "relative flex size-9 items-center justify-center overflow-hidden rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
        className
      )}
    >
      <Sun className={cn("absolute size-4 transition-all duration-500", isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0")} />
      <Moon className={cn("absolute size-4 transition-all duration-500", isDark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100")} />
    </button>
  )
}
