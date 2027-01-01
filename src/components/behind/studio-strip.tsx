"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** For someone who runs a studio, not for its members. Only on the home page, so it never stands between a member and a class. */
export function StudioStrip() {
  if (usePathname() !== "/") return null;
  return (
    <aside aria-label="For studio owners" className="bg-wall px-edge text-center text-small text-on-deep">
      <Link href="/behind-the-desk" className="inline-flex min-h-tap flex-wrap items-center justify-center gap-x-2 py-1 leading-snug">
        <span>Do you run a studio?</span><span className="font-[550] underline">See what AI can do for you</span>
      </Link>
    </aside>
  );
}
