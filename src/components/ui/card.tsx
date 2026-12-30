import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";

/** A box that groups things that belong together. */
export function Card({ tone = "card", className, ...rest }: ComponentProps<"div"> & { tone?: "card" | "sage" }) {
  return (
    <div
      className={cx("rounded-28 p-6 tablet:rounded-36 tablet:p-8", tone === "sage" ? "bg-sage" : "bg-card", className)}
      {...rest}
    />
  );
}
