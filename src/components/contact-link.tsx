"use client";

import { useState, type ReactNode } from "react";
import { CONTACT } from "@/data/site";

/**
 * A phone number or email. On a phone it calls or writes. On a computer that link
 * often opens nothing or asks "Pick an app", so there it copies the text instead.
 */
export function ContactLink({ to, label, className, children }: { to: "phone" | "email"; label?: string; className?: string; children: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const href = to === "phone" ? CONTACT.phoneHref : `mailto:${CONTACT.email}`;

  async function click(event: React.MouseEvent) {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches || !navigator.clipboard) return;
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(CONTACT[to]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      location.href = href; // copying is blocked, so do what the link says
    }
  }

  return (
    <span className="relative inline-flex">
      <a href={href} aria-label={label} onClick={click} className={className}>{children}</a>
      <span role="status" className="pointer-events-none absolute bottom-full left-0 z-20">
        {copied && <span className="block rounded-8 bg-selected px-3 py-1 text-small whitespace-nowrap text-on-selected">{to === "phone" ? "Number" : "Email"} copied</span>}
      </span>
    </span>
  );
}
