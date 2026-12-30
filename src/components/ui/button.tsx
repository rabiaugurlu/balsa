import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";

type Look = "main" | "quiet" | "text" | "plain";
type Size = "big" | "small" | "tight";
type Style = { look?: Look; size?: Size };

const LOOKS: Record<Look, string> = {
  main: "rounded-full bg-action text-on-action hover:bg-action-hover",
  quiet: "rounded-full border border-line hover:border-ink",
  text: "min-h-tap underline hover:decoration-2",
  plain: "", // a row in a menu, which brings its own look
};

const SIZES: Record<Size, string> = {
  big: "min-h-action px-8 text-body",
  small: "min-h-control px-6 text-small",
  tight: "min-h-control px-4 text-small whitespace-nowrap",
};

// Size is a choice here and not a className, because two classes for the same
// thing (min-h-action and min-h-control) would fight, and the loser is hard to guess.
export function buttonStyle({ look = "main", size = look === "main" ? "big" : "small" }: Style, className?: string) {
  return cx(
    look !== "plain" && "inline-flex items-center justify-center text-center font-[550] transition-colors disabled:opacity-60",
    LOOKS[look],
    look !== "text" && look !== "plain" && SIZES[size],
    className,
  );
}

/** Use one "main" button per view. Everything else is "quiet" or "text". */
export function Button({ look, size, type = "button", className, ...rest }: ComponentProps<"button"> & Style) {
  return <button type={type} className={buttonStyle({ look, size }, className)} {...rest} />;
}

/** Looks like a button, but goes to another page of the site. */
export function ButtonLink({ look, size, className, ...rest }: ComponentProps<typeof Link> & Style) {
  return <Link className={buttonStyle({ look, size }, className)} {...rest} />;
}

/** Looks like a button, but leaves the site, calls or writes. */
export function ButtonAnchor({ look, size, className, ...rest }: ComponentProps<"a"> & Style) {
  return <a className={buttonStyle({ look, size }, className)} {...rest} />;
}
