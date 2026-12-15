import { notFound } from "next/navigation";

/** Any path under /id or /en that is not a page: the app's own "not found" page, in that language. */
export default function Missing() {
  notFound();
}
