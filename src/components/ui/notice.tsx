import type { ReactNode } from "react";

/** A full page with one message and what to do next: not found, not ready, went wrong. */
export function Notice({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="grid min-h-[28rem] content-center justify-items-start gap-5 px-edge pt-16">
      <h1 className="text-48 tablet:text-64 desktop:text-72">{title}</h1>
      <p className="max-w-[33em] text-lead text-muted">{text}</p>
      <div className="flex w-full flex-wrap gap-3 *:w-full tablet:*:w-auto">{children}</div>
    </section>
  );
}
