import Link from "next/link";
import type { ReactNode } from "react";
import { POLICIES } from "@/data/site";
import { cx } from "@/lib/cx";
import { PageIntro } from "./ui/section";

export function Policy({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <>
      <PageIntro title={title}>{intro}</PageIntro>
      <div className="grid grid-cols-1 gap-8 px-edge pt-8 desktop:grid-cols-[minmax(0,3fr)_minmax(0,7fr)] desktop:gap-20">
        <nav aria-label="Policies" className="flex flex-wrap content-start gap-x-6 desktop:grid">
          {POLICIES.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.label === title ? "page" : undefined} className={cx("inline-flex min-h-control items-center", l.label === title ? "font-semibold underline" : "text-muted hover:text-ink")}>{l.label}</Link>
          ))}
        </nav>
        <div className="grid max-w-[62ch] gap-8">{children}</div>
      </div>
    </>
  );
}

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return <section className="grid gap-3 leading-relaxed [&_a]:underline [&_ul]:grid [&_ul]:list-disc [&_ul]:gap-2 [&_ul]:pl-5"><h2 className="text-32">{title}</h2>{children}</section>;
}
