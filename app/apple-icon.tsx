import { ImageResponse } from "next/og"

// Icono para la pantalla de inicio de iOS y para vistas previas que piden un PNG cuadrado.
export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" }}>
        <svg width="132" height="132" viewBox="0 0 64 64" fill="none" stroke="#2563EB" strokeWidth="7" strokeLinejoin="miter" strokeMiterlimit="10">
          <path d="M33 11H10V53H38" />
          <path d="M29 33L38 53 49 11H60" />
        </svg>
      </div>
    ),
    size
  )
}
