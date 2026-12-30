import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

const TONES = { calm: "bg-sage", good: "bg-good text-on-good", hot: "bg-hot text-on-hot", bad: "bg-bad text-on-bad" };

/** A state in one or two words. The words carry the meaning; the colour only helps to find it. */
export function Tag({ tone = "calm", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return <span className={cx("justify-self-start rounded-full px-4 py-1 text-small whitespace-nowrap", TONES[tone])}>{children}</span>;
}
