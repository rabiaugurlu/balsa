import Link from "next/link";
import type { ReactNode } from "react";
import { CONTACT, MENU, POLICIES } from "@/data/site";
import { AccountText } from "./account-link";
import { ContactLink } from "./contact-link";
import { FooterCard } from "./footer-card";
import { Logo } from "./logo";
import { MessageTrigger } from "./message-drawer";
import { ButtonLink } from "./ui/button";
import { MailIcon, PhoneIcon } from "./ui/icons";

const ITEM = "inline-flex min-h-tap items-center text-left wrap-anywhere hover:underline";
const ROUND = "grid size-control place-items-center rounded-full border border-deep-line hover:border-on-deep";

function Column({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? "col-span-full tablet:col-span-1" : undefined}>
      <h2 className="mb-2 text-24 font-[480]">{title}</h2>
      <ul>{children}</ul>
    </div>
  );
}

export function Footer() {
  const [classes, schedule, instructors, memberships, about, visit] = MENU;
  return (
    <>
      {/* Half of this card sits on the footer. The gradient paints both halves of the background. */}
      <FooterCard />
      <footer className="bg-deep px-edge pt-16 pb-28 text-on-deep tablet:pb-8">
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 tablet:grid-cols-3 desktop:grid-cols-[minmax(0,2.4fr)_repeat(3,minmax(0,1fr))] desktop:gap-12">
          <div className="col-span-full desktop:col-span-1">
            <Logo className="h-16" />
            <div className="mt-8 flex gap-3">
              <ContactLink to="email" label="Email" className={ROUND}><MailIcon /></ContactLink>
              <ContactLink to="phone" label="Phone" className={ROUND}><PhoneIcon /></ContactLink>
            </div>
          </div>
          <Column title="Studio">
            {[classes, schedule, instructors, memberships].map((l) => <li key={l.href}><Link href={l.href} className={ITEM}>{l.label}</Link></li>)}
          </Column>
          <Column title="Help">
            <li><MessageTrigger className={ITEM}>Message the studio</MessageTrigger></li>
            {[about, visit].map((l) => <li key={l.href}><Link href={l.href} className={ITEM}>{l.label}</Link></li>)}
            <li><AccountText className={ITEM} /></li>
            <li><Link href="/behind-the-desk" className={ITEM}>Behind the desk</Link></li>
          </Column>
          <Column title="Contact" wide>
            <li><ContactLink to="phone" className={ITEM}>{CONTACT.phone}</ContactLink></li>
            <li><ContactLink to="email" className={ITEM}>{CONTACT.email}</ContactLink></li>
            <li><Link href="/visit" className={ITEM}>{CONTACT.address}</Link></li>
          </Column>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-deep-line pt-6 text-small text-on-deep-muted">
          <p>Concept project by Rabia Uğurlu. The studio is fictional.</p>
          <ul className="flex flex-wrap gap-x-6">
            {POLICIES.map((l) => <li key={l.href}><Link href={l.href} className={ITEM}>{l.label}</Link></li>)}
          </ul>
        </div>
      </footer>
      {/* Phone only. The footer leaves room for this bar at the end of the page. */}
      <nav aria-label="Quick actions" className="fixed inset-x-0 bottom-0 z-10 flex gap-3 border-t border-line bg-page px-4 py-3 text-small tablet:hidden">
        <ButtonLink href="/schedule" size="tight" className="flex-1">Book a class</ButtonLink>
        <MessageTrigger className="min-h-control rounded-full border border-line px-5 font-[550]">Message</MessageTrigger>
      </nav>
    </>
  );
}
