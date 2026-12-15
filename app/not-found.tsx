import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Wordmark } from "@/components/logo"
import { Vit } from "@/components/vit"
import { APP_NAME } from "@/lib/brand"
import { ui } from "@/lib/i18n"
import { LOCALE_COOKIE, parseLocale } from "@/lib/locale"

export const metadata: Metadata = { title: "404" }

export default async function NotFound() {
  const t = ui[parseLocale((await cookies()).get(LOCALE_COOKIE)?.value) ?? "es"].notFound

  return (
    <div className="flex min-h-[calc(100svh-5rem)] flex-col bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
        <Link href="/" aria-label={APP_NAME} className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
          <Wordmark className="h-9" />
        </Link>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-4 pb-16 text-center">
        <Vit action="point" className="w-56" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight">{t.title}</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">{t.text}</p>
        <Link
          href="/editor"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          {t.action} <ArrowRight className="size-4" />
        </Link>
      </main>
    </div>
  )
}
