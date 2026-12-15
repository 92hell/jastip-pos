import Link from "next/link";
import { lang } from "next/root-params";
import { dictionary, isLocale } from "@/i18n";
import { ProblemPage, primaryButton } from "@/components/ProblemPage";

/** A missing order, client, event or page, in the page's language, inside the app. */
export default async function NotFound() {
  const value = await lang();
  const locale = isLocale(value) ? value : "id";
  const t = dictionary(locale).problems;
  return (
    <ProblemPage title={t.notFoundTitle} body={t.notFoundBody}>
      <Link href={`/${locale}/dashboard`} className={primaryButton}>{t.home}</Link>
    </ProblemPage>
  );
}
