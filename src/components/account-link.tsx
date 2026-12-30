"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { Act } from "./act";
import { PersonIcon } from "./ui/icons";
import { useWho, whoChanged } from "./use-who";

const ITEM = "flex min-h-control w-full items-center rounded-16 px-4 text-left hover:bg-sage";

/** "Log in" for a visitor. A filled person with a small menu for someone who is logged in. */
export function AccountLink({ className }: { className: string }) {
  const { role, name, href, label } = useWho();

  // A login can end on the server while its cookie is still here. Then the header has to say "Log in" again.
  useEffect(() => {
    if (name) fetch("/api/who").then((r) => r.json()).then(({ here }) => { if (!here) whoChanged(); }, () => {});
  }, [name]);

  if (!name) return <Link href={href} className={cx(className, "px-3 text-small")}>{label}</Link>;
  return <AccountMenu name={name} links={[[href, label], ...(role === "member" ? [["/account", "Account"]] : [])]} />;
}

function AccountMenu({ name, links }: { name: string; links: string[][] }) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  // A click anywhere else, or Escape, closes it.
  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      box.current?.querySelector("button")?.focus();
    };
    addEventListener("pointerdown", outside);
    addEventListener("focusin", outside);
    addEventListener("keydown", escape);
    return () => {
      removeEventListener("pointerdown", outside);
      removeEventListener("focusin", outside);
      removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button type="button" aria-expanded={open} aria-label={`${name}, your account`} onClick={() => setOpen(!open)} className="grid size-control place-items-center rounded-full">
        <PersonIcon />
      </button>
      {open && (
        <div className="absolute top-full right-0 z-20 mt-2 grid w-[14rem] gap-1 rounded-28 border border-line bg-card p-3 text-ink shadow-lg">
          <p className="truncate px-4 py-2 text-small text-muted">Logged in as {name}</p>
          {links.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} className={ITEM}>{label}</Link>)}
          <div className="border-t border-line pt-1 *:w-full"><Act to="/api/logout" then="/" look="plain" className={ITEM}>Log out</Act></div>
        </div>
      )}
    </div>
  );
}

/** The same link as plain text, for the footer. */
export function AccountText({ className }: { className: string }) {
  const { href, label } = useWho();
  return <Link href={href} className={className}>{label}</Link>;
}
