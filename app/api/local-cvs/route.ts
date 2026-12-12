import { NextResponse } from "next/server"
import { loadLocalCVs } from "@/lib/local-cvs"

export const dynamic = "force-dynamic"

/** Vuelve a leer data/*.json para el botón de recargar del editor. No existe en producción. */
export async function GET() {
  if (process.env.NODE_ENV !== "development") return new NextResponse(null, { status: 404 })
  return NextResponse.json(await loadLocalCVs())
}
