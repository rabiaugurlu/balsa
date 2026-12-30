import type { Metadata } from "next";
import Link from "next/link";
import { MessageItem, StatusTag } from "@/components/desk/message-item";
import { ListAndItem } from "@/components/desk/staff-shell";
import { aiIsConnected } from "@/lib/ai/ask";
import { sayTime } from "@/lib/clock";
import { cx } from "@/lib/cx";
import { deskMessages } from "@/lib/desk";
import { onlyFor } from "@/lib/session";

export const metadata: Metadata = { title: "Messages" };

const FILTERS = [["needs", "Needs you"], ["done", "Done"], ["all", "All"]] as const;
type Props = { searchParams: Promise<{ show?: string; q?: string; m?: string }> };

export default async function MessagesPage({ searchParams }: Props) {
  const person = await onlyFor("owner", "instructor");
  const { show = "needs", q = "", m } = await searchParams;
  const all = await deskMessages(person.visit);

  const needs = (status: string) => status === "waiting" || status === "passed";
  const list = all
    .filter((x) => show === "all" || needs(x.status) === (show !== "done"))
    .filter((x) => `${x.from_name} ${x.body}`.toLowerCase().includes(q.trim().toLowerCase()));
  const open = all.find((x) => x.id === m);
  const shown = open ?? list[0]; // a big screen always has room for one
  const link = (query: object) => `/desk?${new URLSearchParams({ show, ...(q && { q }), ...query })}`;

  return (
    <ListAndItem
      open={Boolean(open)}
      list={
        <>
          <div className="grid gap-4 px-5 pt-8 pb-5">
            <h1 className="text-40">Messages</h1>
            <nav aria-label="Which messages" className="flex flex-wrap gap-2">
              {FILTERS.map(([id, name]) => (
                <Link key={id} href={`/desk?show=${id}`} aria-current={id === show ? "true" : undefined} className={cx("inline-flex min-h-control items-center rounded-full px-5 text-small font-medium", id === show ? "bg-selected text-on-selected" : "bg-sage hover:bg-line")}>{name}</Link>
              ))}
            </nav>
            <form action="/desk">
              <input type="hidden" name="show" value={show} />
              <input type="search" name="q" defaultValue={q} aria-label="Search by name or word" placeholder="Search by name or word" className="min-h-control w-full rounded-full border border-field bg-page px-5 text-small placeholder:text-muted" />
            </form>
          </div>
          {list.length === 0 && <p className="border-t border-line p-5 text-muted">{q ? `Nothing with “${q}”.` : "Nothing waits for you."}</p>}
          <ul>
            {list.map((x) => (
              <li key={x.id}>
                <Link href={link({ m: x.id })} aria-current={x.id === shown?.id ? "true" : undefined} className={cx("grid gap-2 border-t border-line p-5", x.id === shown?.id ? "desktop:bg-sage" : "hover:bg-page")}>
                  <span className="flex justify-between gap-4"><strong className="font-[550]">{x.from_name}</strong><span className="text-small text-muted">{sayTime(x.created_at)}</span></span>
                  <span className="line-clamp-2 text-small wrap-anywhere">{x.body}</span>
                  <span className="flex flex-wrap items-center gap-3"><StatusTag message={x} /><span className="text-small text-muted">{x.channel}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      }
      item={shown && <MessageItem key={shown.id} message={shown} person={person} aiOn={person.ai_on && aiIsConnected()} back={link({})} />}
    />
  );
}
