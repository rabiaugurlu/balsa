import Link from "next/link";
import type { ReactNode } from "react";
import type { Person } from "@/lib/session";
import { Act } from "../act";
import { Logo } from "../logo";
import { ThemeToggle } from "../theme-toggle";
import { StaffLinks, type StaffLink } from "./staff-links";

/** The frame around every staff page: a side bar on a big screen, two rows on top of a small one. */
export function StaffShell({ place, links, person, children }: { place: string; links: StaffLink[]; person: Person; children: ReactNode }) {
  return (
    <div className="desktop:grid desktop:min-h-dvh desktop:grid-cols-[16rem_minmax(0,1fr)]">
      <header className="flex flex-wrap items-center gap-x-4 bg-deep px-4 pt-2 text-on-deep desktop:sticky desktop:top-0 desktop:h-dvh desktop:flex-col desktop:flex-nowrap desktop:items-stretch desktop:p-5">
        <Link href="/" aria-label={`Balsa ${place}, go to the website`} className="flex min-h-control items-center gap-3 desktop:grid desktop:gap-1 desktop:px-3 desktop:pt-3">
          <Logo className="h-[1.75rem] desktop:h-[2rem]" />
          <span className="self-end pb-2 font-display text-small leading-none text-on-deep-muted">{place}</span>
        </Link>
        <nav aria-label={place} className="order-last -mx-4 w-screen overflow-x-auto px-2 pb-2 desktop:order-none desktop:mx-0 desktop:mt-6 desktop:w-auto desktop:overflow-visible desktop:p-0">
          <StaffLinks links={links} />
        </nav>
        <div className="ml-auto flex items-center gap-2 desktop:mt-auto desktop:ml-0 desktop:flex-wrap">
          <div className="flex items-center gap-3 desktop:w-full desktop:px-3">
            <span aria-hidden="true" className="grid size-control place-items-center rounded-full bg-sage font-[550] text-ink max-desktop:hidden">{person.name[0]}</span>
            <p className="grid text-small leading-snug max-tablet:sr-only">
              {person.name}<span className="text-on-deep-muted capitalize">{person.role}</span>
            </p>
          </div>
          <ThemeToggle />
          <Act to="/api/logout" then="/" look="quiet" size="tight" className="border-deep-line">Log out</Act>
        </div>
      </header>
      <main id="main" className="min-w-0">{children}</main>
    </div>
  );
}

/** The usual page inside the frame: a title, a sentence, and room. */
export function StaffPage({ title, text, tag, children }: { title: string; text?: string; tag?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 content-start gap-8 px-5 py-8 tablet:px-12 desktop:max-w-[70rem] desktop:py-12">
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-4"><h1 className="text-40 tablet:text-48">{title}</h1>{tag}</div>
        {text && <p className="text-muted">{text}</p>}
      </div>
      {children}
    </div>
  );
}

/** A list on the left and one open item on the right. On a small screen only one of them shows. */
export function ListAndItem({ list, item, open }: { list: ReactNode; item: ReactNode; open: boolean }) {
  return (
    <div className="desktop:grid desktop:min-h-dvh desktop:grid-cols-[26rem_minmax(0,1fr)]">
      <div className={open ? "border-r border-line bg-card max-desktop:hidden" : "border-r border-line bg-card"}>{list}</div>
      <div className={open ? "min-w-0" : "min-w-0 max-desktop:hidden"}>{item}</div>
    </div>
  );
}
