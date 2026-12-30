import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

/** A page title with one sentence under it. Every page starts with one. */
export function PageIntro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-5 px-edge pt-12 tablet:pt-20">
      <h1 className="text-40 wrap-break-word min-[22rem]:text-48 tablet:text-64 desktop:text-72">{title}</h1>
      <p className="max-w-[33em] text-lead leading-normal text-muted">{children}</p>
    </div>
  );
}

const TONES = { page: "pt-20", tint: "mt-20 bg-tint py-16 tablet:py-20", sage: "mt-20 bg-sage py-16 tablet:py-20" };

/** A block of the page. Coloured blocks carry their own space inside. */
export function Section({ tone = "page", className, children, id }: { tone?: keyof typeof TONES; className?: string; children: ReactNode; id?: string }) {
  return <section id={id} className={cx("px-edge", TONES[tone], className)}>{children}</section>;
}

/** The section title, with an optional link or filter on the right. */
export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <h2 className="text-40 tablet:text-48 wide:text-56">{children}</h2>
      {aside}
    </div>
  );
}
