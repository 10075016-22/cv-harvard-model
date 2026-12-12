import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { APP_NAME } from "@/lib/brand";
import { siteDescription, siteTitle, siteUrl } from "@/lib/site";
import { SiteFooter } from "@/components/site-footer";
import { LOCALE_COOKIE, parseLocale } from "@/lib/locale";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // Las páginas interiores solo indican su nombre; el de la app se añade solo.
  title: { default: siteTitle, template: `%s · ${APP_NAME}` },
  description: siteDescription,
  applicationName: APP_NAME,
  keywords: [
    "hoja de vida",
    "currículum",
    "CV",
    "crear CV",
    "plantillas de CV",
    "CV en PDF",
    "formato Harvard",
    "resume builder",
  ],
  authors: [{ name: "Thiago Lopez", url: "https://thiago-lopez.vercel.app" }],
  creator: "Thiago Lopez",
  alternates: { canonical: "/" },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: "/",
    type: "website",
    siteName: APP_NAME,
    locale: "es_CO",
    alternateLocale: ["en_US"],
  },
  twitter: { card: "summary_large_image", title: siteTitle, description: siteDescription },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Idioma elegido por la persona (cookie); español si aún no eligió.
  const locale = parseLocale((await cookies()).get(LOCALE_COOKIE)?.value) ?? "es";

  return (
    <html lang={locale} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider>
        {children}
        <SiteFooter initialLocale={locale} />
        </ThemeProvider>
      </body>
    </html>
  );
}
