import type { Metadata } from "next";
import { Act } from "@/components/act";
import { StaffPage } from "@/components/desk/staff-shell";
import { Tag } from "@/components/ui/tag";
import { CHECKS } from "@/lib/checks";
import { sayTime } from "@/lib/clock";
import { call } from "@/lib/db";
import { onlyFor } from "@/lib/session";

export const metadata: Metadata = { title: "History" };

export default async function HistoryPage() {
  const person = await onlyFor("support");
  const versions = await call("version_history", { p_visit: person.visit });
  const inUse = versions.find((v) => v.live);
  return (
    <StaffPage title="History" text="Every change to the AI, with its result. Undo goes back one step at once.">
      {versions.length === 0 && <p>No changes yet. AI works with its first instructions.</p>}
      <ul>
        {versions.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center gap-x-8 gap-y-2 border-b border-line py-5">
            <span className="w-[8rem] text-muted">{sayTime(v.created_at, undefined, true)}</span>
            <span className="mr-auto grid leading-snug"><strong className="font-[550]">{v.title}</strong><span className="text-small text-muted">{v.model}, by {v.published_by}</span></span>
            <span>{v.passed}/{CHECKS.length}</span>
            {v.id === inUse?.id ? <Act to="undo" look="quiet" sure="Go back to the version before?">Undo</Act> : <Tag tone={v.live ? "good" : "calm"}>{v.live ? "Live" : "Undone"}</Tag>}
          </li>
        ))}
      </ul>
    </StaffPage>
  );
}
