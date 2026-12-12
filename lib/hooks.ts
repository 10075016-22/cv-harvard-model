import { useSyncExternalStore } from "react"

const noop = () => () => {}

/**
 * Valor que solo existe en el navegador (almacenamiento local, preferencias del sistema).
 * En el servidor y durante la hidratación devuelve `serverValue`; después, lo que lea `read`.
 * Así el primer pintado coincide con el HTML del servidor, sin ajustar estado dentro de un efecto.
 */
export function useClientValue<T extends string | number | boolean | null>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(noop, read, () => serverValue)
}

/** true una vez que el componente está hidratado en el navegador. */
export const useHydrated = () => useClientValue(() => true, false)

/** Sigue una media query (por ejemplo, "reducir movimiento") y se actualiza si cambia. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query)
      media.addEventListener("change", onChange)
      return () => media.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches,
    () => false
  )
}
