"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";

export type StaffLink = { href: string; label: string; count?: number };

export function StaffLinks({ links }: { links: StaffLink[] }) {
  const path = usePathname();
  return (
    <ul className="flex gap-1 desktop:grid">
      {links.map(({ href, label, count }) => (
        <li key={href} className="flex-1">
          <Link href={href} aria-current={path === href ? "page" : undefined} className={cx("flex min-h-control items-center justify-center gap-1 rounded-16 px-2 text-tab whitespace-nowrap tablet:gap-2 tablet:px-3 tablet:text-small desktop:justify-between", path === href ? "bg-selected-deep" : "hover:underline")}>
            {label}
            {Boolean(count) && <span className="font-semibold"><span className="sr-only">, </span>{count}<span className="sr-only"> waiting</span></span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
