"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MENU } from "@/data/site";
import { cx } from "@/lib/cx";

/** The menu links. The page you are on is underlined, and a screen reader says so. */
export function MenuLinks({ className, onPick }: { className: string; onPick?: () => void }) {
  const path = usePathname();
  // On the home page "Home" only says where you are. A link to the page you are on would do nothing.
  const home = path === "/"
    ? <span key="/" aria-current="page" className={cx(className, "underline")}>Home</span>
    : <Link key="/" href="/" onClick={onPick} className={className}>Home</Link>;
  return [home, ...MENU.map(({ href, label }) => {
    const here = path === href || path.startsWith(`${href}/`);
    return (
      <Link key={href} href={href} onClick={onPick} aria-current={here ? "page" : undefined} className={cx(className, here && "underline")}>
        {label}
      </Link>
    );
  })];
}
