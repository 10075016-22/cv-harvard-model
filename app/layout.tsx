import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Github, Star } from "lucide-react";
import { ThemeProvider } from "@/components/theme-provider";
import { APP_NAME } from "@/lib/brand";
import { Wordmark } from "@/components/logo";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const title = `${APP_NAME} · Crea tu hoja de vida`;
const description =
  "Crea tu hoja de vida con plantillas profesionales y descárgala en PDF. Sin registro: tus datos se quedan en tu navegador.";

// Dirección pública del sitio, para que las imágenes al compartir lleven una URL completa.
// En Vercel se toma sola; en otro alojamiento, define NEXT_PUBLIC_SITE_URL.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3001");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  authors: [{ name: "Thiago Lopez", url: "https://thiago-lopez.vercel.app" }],
  openGraph: { title, description, type: "website", siteName: APP_NAME, locale: "es_CO" },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider>
        {children}
        {/* Pie oscuro en ambos temas: el logotipo de Aria tiene las letras claras, hechas para fondo oscuro. */}
        <footer className="border-t border-slate-800 bg-slate-950 py-6 text-slate-400">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-5 px-4 text-xs sm:px-6">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/" aria-label={APP_NAME} className="rounded text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <Wordmark className="h-6" />
              </Link>
              <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2 font-medium">
                <Link href="/editor" className="transition-colors hover:text-white">Editor</Link>
                <Link href="/#templates" className="transition-colors hover:text-white">Plantillas</Link>
                <Link href="/#faq" className="transition-colors hover:text-white">Preguntas</Link>
              </nav>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <p className="group flex items-center gap-2">
                <span className="transition-colors group-hover:text-slate-200">Powered by</span>
                <Image
                  src="/aria-logotype.png"
                  alt="Aria"
                  width={1255}
                  height={274}
                  className="h-4 w-auto select-none opacity-85 transition-opacity duration-200 group-hover:opacity-100"
                  draggable={false}
                />
              </p>
              <a
                href="https://github.com/10075016-22/cv-harvard-model"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-3.5 py-1.5 font-medium text-slate-200 transition-colors hover:border-amber-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Github className="size-3.5" />
                Star on GitHub
                <Star className="size-3.5 text-amber-400 transition-transform group-hover:scale-125 group-hover:fill-amber-400" />
              </a>
            </div>
          </div>
        </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
