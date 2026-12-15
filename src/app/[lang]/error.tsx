"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { dictionary, fill, isLocale } from "@/i18n";
import { ProblemPage, primaryButton, secondaryButton } from "@/components/ProblemPage";

/** A page that failed to load (a server error, a dropped connection): say so in her language, with a retry. */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const locale = isLocale(lang) ? lang : "id";
  const t = dictionary(locale).problems;
  // In production the message is generic; the digest matches the server's log line.
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : "";

  useEffect(() => console.error(error), [error]);

  return (
    <ProblemPage title={t.errorTitle} body={t.errorBody}>
      <button type="button" onClick={() => retry()} className={primaryButton}>{t.retry}</button>
      <Link href={`/${locale}/dashboard`} className={secondaryButton}>{t.home}</Link>
      {digest && <p className="w-full text-sm text-muted">{fill(t.code, { code: digest })}</p>}
    </ProblemPage>
  );
}
