// Tope de uso del análisis: protege la cuota de la API en una app pública y sin cuentas.
// Vive en la memoria del servidor: frena el abuso normal, pero con varias instancias
// (por ejemplo, en Vercel) cada una lleva su propia cuenta.
const WINDOW = 10 * 60 * 1000
const PER_CLIENT = 5
const DAY = 24 * 60 * 60 * 1000
const PER_DAY = 100

const clients = new Map<string, number[]>()
let day = { start: 0, count: 0 }

export function allowRequest(client: string, now = Date.now()) {
  if (now - day.start > DAY) day = { start: now, count: 0 }
  for (const [key, times] of clients) if (now - times[times.length - 1] > WINDOW) clients.delete(key)

  const recent = (clients.get(client) ?? []).filter((time) => now - time < WINDOW)
  if (recent.length >= PER_CLIENT || day.count >= PER_DAY) return false
  clients.set(client, [...recent, now])
  day.count += 1
  return true
}
