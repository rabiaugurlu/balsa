import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";

/** A filter that is on or off. aria-pressed tells a screen reader which. On a coloured background, use surface="card". */
export function Chip({ on, surface = "sage", className, ...rest }: ComponentProps<"button"> & { on: boolean; surface?: "sage" | "card" }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cx(
        "min-h-control rounded-full tablet:px-5 px-4 text-small font-medium transition-colors",
        on ? "bg-selected text-on-selected" : surface === "card" ? "bg-card hover:bg-line" : "bg-sage hover:bg-line",
        className,
      )}
      {...rest}
    />
  );
}
