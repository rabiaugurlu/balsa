import { cx } from "@/lib/cx";

/** A class as a bar: each part is as wide as the minutes it takes. On a phone it stands up. */
export function Minutes({ parts }: { parts: { minutes: number; what: string }[] }) {
  const longest = Math.max(...parts.map((p) => p.minutes));
  return (
    <ol className="grid gap-4 tablet:flex tablet:gap-2">
      {parts.map((part) => (
        <li key={part.what} style={{ flexGrow: part.minutes }} className="grid grid-cols-[0.5rem_minmax(0,1fr)] gap-x-4 tablet:block tablet:min-w-24 tablet:basis-0">
          <span aria-hidden="true" className={cx("row-span-2 rounded-8 tablet:mb-4 tablet:block tablet:h-2", part.minutes === longest ? "bg-moss" : "bg-bar")} />
          <strong className="font-semibold">{part.minutes} min</strong>
          <p className="text-small text-muted">{part.what}</p>
        </li>
      ))}
    </ol>
  );
}
