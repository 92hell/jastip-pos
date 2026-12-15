import type { ReactNode } from "react";

/** The layout shared by the "not found" and "something went wrong" pages. */
export function ProblemPage({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <div className="rounded-3xl bg-white p-6 shadow-sm">
        <h1 className="font-display text-4xl">{title}</h1>
        <p className="mt-3">{body}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">{children}</div>
      </div>
    </main>
  );
}

export const primaryButton = "rounded-full bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-dark";
export const secondaryButton = "rounded-full border-2 border-ink px-5 py-2.5 font-semibold hover:bg-sky-soft";
