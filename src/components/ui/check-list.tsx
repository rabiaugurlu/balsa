import { cx } from "@/lib/cx";

/** "yes" shows ticks. "note" shows dots, for things to tell us first. */
export function CheckList({ items, mark = "yes" }: { items: string[]; mark?: "yes" | "note" }) {
  return (
    <ul className="grid gap-2">
      {items.map((item) => (
        <li key={item} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-3">
          <svg viewBox="0 0 20 28" fill="none" aria-hidden="true" className={cx("h-[1.55em]", mark === "yes" ? "text-moss" : "text-action")}>
            {mark === "yes"
              ? <path d="m4 14 4.500 4.500L17 10" stroke="currentColor" strokeWidth="2" />
              : <circle cx="10" cy="14" r="4.500" fill="currentColor" />}
          </svg>
          {item}
        </li>
      ))}
    </ul>
  );
}
