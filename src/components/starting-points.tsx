import Link from "next/link";
import { cx } from "@/lib/cx";
import { MessageTrigger } from "./message-drawer";

type Point = { title: string; text: string; action: string; href?: string };

const CARD = "grid content-start gap-2 rounded-28 border border-line p-6 text-left transition-colors hover:border-moss hover:bg-card tablet:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_auto] tablet:items-center tablet:gap-5 tablet:px-8 desktop:grid-cols-1 desktop:grid-rows-[auto_1fr_auto] desktop:items-start desktop:gap-3 desktop:pt-8";

/** Three ways in. A point without a link opens the message panel. */
export function StartingPoints({ points }: { points: Point[] }) {
  return (
    <ul className="mt-8 grid grid-cols-1 gap-4 desktop:mt-12 desktop:grid-cols-3 desktop:gap-6">
      {points.map(({ title, text, action, href }) => {
        const inside = (
          <>
            <span className="font-display text-28 leading-tight font-[480]">{title}</span>
            <span className="text-muted">{text}</span>
            <span className="inline-flex min-h-tap items-center font-[550] underline">{action}</span>
          </>
        );
        return (
          <li key={title} className="grid">
            {href ? <Link href={href} className={CARD}>{inside}</Link> : <MessageTrigger className={cx(CARD, "w-full")}>{inside}</MessageTrigger>}
          </li>
        );
      })}
    </ul>
  );
}
