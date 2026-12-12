import { ImageResponse } from "next/og"
import { APP_NAME } from "@/lib/brand"
import { TEMPLATE_IDS } from "@/lib/cv-templates"

// Imagen que se muestra al compartir el enlace (WhatsApp, LinkedIn, X…).
export const alt = `${APP_NAME}: crea tu hoja de vida y descárgala en PDF`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const line = (width: number, color = "#CBD5E1") => (
  <div style={{ width, height: 10, borderRadius: 5, backgroundColor: color, marginTop: 14 }} />
)

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 80px",
          background: "linear-gradient(135deg, #EFF6FF 0%, #FFFFFF 55%, #E0F2FE 100%)",
          fontFamily: "sans-serif",
          color: "#0F172A",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 620 }}>
          {/* Logotipo: la C unida a la raíz cuadrada, con la barra sobre "it" */}
          <svg width="248" height="128" viewBox="0 0 124 64" fill="none" strokeWidth="6" strokeLinejoin="miter" strokeMiterlimit="10">
            <path d="M36 12H11V52H45" stroke="#2563EB" />
            <path d="M37 33L45 52 57 12H118" stroke="#2563EB" />
            <path d="M74 31V52" stroke="#0F172A" />
            <path d="M74 21v6" stroke="#0F172A" />
            <path d="M94 23V52" stroke="#0F172A" />
            <path d="M85 33H104" stroke="#0F172A" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 36, fontSize: 68, fontWeight: 700, lineHeight: 1.1, letterSpacing: -2 }}>
            <span>Tu hoja de vida,</span>
            <span style={{ color: "#2563EB" }}>lista para enviar</span>
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: "#475569" }}>
            {`${TEMPLATE_IDS.length} plantillas · PDF · Sin registro`}
          </div>
        </div>

        {/* Hoja esquemática */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 360,
            height: 470,
            padding: 36,
            borderRadius: 18,
            backgroundColor: "#FFFFFF",
            border: "2px solid #E2E8F0",
            boxShadow: "0 30px 60px rgba(30, 58, 138, 0.18)",
          }}
        >
          <div style={{ width: 190, height: 20, borderRadius: 6, backgroundColor: "#2563EB" }} />
          {line(130, "#94A3B8")}
          <div style={{ width: "100%", height: 3, backgroundColor: "#BFDBFE", marginTop: 26 }} />
          {line(288)}
          {line(260)}
          {line(276)}
          <div style={{ width: "100%", height: 3, backgroundColor: "#BFDBFE", marginTop: 28 }} />
          {line(288)}
          {line(240)}
          {line(270)}
          {line(200)}
          <div style={{ width: "100%", height: 3, backgroundColor: "#BFDBFE", marginTop: 28 }} />
          {line(250)}
          {line(280)}
        </div>
      </div>
    ),
    size
  )
}
