"use client";

import { useEffect } from "react";
import { dictionary, isLocale } from "@/i18n";
import "./globals.css";

/**
 * When even the app's frame fails to load. It replaces the whole page, so it has its own <html> and
 * reads the language from the address (/id/… or /en/…).
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const first = typeof window === "undefined" ? "" : window.location.pathname.split("/")[1] ?? "";
  const locale = isLocale(first) ? first : "id";
  const t = dictionary(locale).problems;

  useEffect(() => console.error(error), [error]);

  return (
    <html lang={locale}>
      <body className="min-h-screen">
        <title>{t.errorTitle}</title>
        <main className="mx-auto max-w-xl px-4 py-12">
          <div className="rounded-3xl bg-white p-6 shadow-sm">
            <h1 className="font-display text-4xl">{t.errorTitle}</h1>
            <p className="mt-3">{t.errorBody}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={() => retry()} className="rounded-full bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark">{t.retry}</button>
              <a href={`/${locale}/dashboard`} className="rounded-full border-2 border-ink px-5 py-2.5 font-semibold hover:bg-sky-soft">{t.home}</a>
            </div>
          </div>
        </main>
      </body>
    </html>
  );
}
