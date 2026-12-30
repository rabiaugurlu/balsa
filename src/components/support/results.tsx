import type { Results } from "@/lib/db/calls";
import type { CheckInfo } from "@/lib/runs";
import { cx } from "@/lib/cx";

type Topic = { id: string; name: string; note: string };

/** Each topic with one dot per check. The number beside it says the same, so nobody has to count dots. */
export function ResultTable({ topics, checks, results }: { topics: readonly Topic[]; checks: CheckInfo[]; results: Results }) {
  return (
    <div className="grid gap-6">
      <ul>
        {topics.map((topic) => {
          const mine = checks.filter((c) => c.topic === topic.id);
          const ok = mine.filter((c) => results[c.id]?.ok);
          const failed = mine.filter((c) => results[c.id] && !results[c.id].ok);
          return (
            <li key={topic.id} className="grid gap-x-6 gap-y-2 border-b border-line py-4 tablet:grid-cols-[minmax(0,1fr)_10rem_3.5rem] tablet:items-center">
              <span className="grid leading-snug"><strong className="font-[550]">{topic.name}</strong><span className="text-small text-muted">{topic.note}</span></span>
              <span aria-hidden="true" className="flex flex-wrap gap-2">
                {mine.map((c) => <span key={c.id} className={cx("size-3 rounded-full border-2", results[c.id]?.ok ? "border-moss bg-moss" : results[c.id] ? "border-error" : "border-line")} />)}
              </span>
              <span>{ok.length}<span className="sr-only"> of </span><span aria-hidden="true">/</span>{mine.length}</span>
              {failed.length > 0 && <p className="text-small text-error tablet:col-span-3">Failed: {failed.map((c) => `“${c.text}”`).join(", ")}</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
