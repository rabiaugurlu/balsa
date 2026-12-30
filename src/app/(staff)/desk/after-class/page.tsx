import type { Metadata } from "next";
import Link from "next/link";
import { NoteDesk } from "@/components/desk/note-desk";
import { ListAndItem } from "@/components/desk/staff-shell";
import { Tag } from "@/components/ui/tag";
import { aiIsConnected } from "@/lib/ai/ask";
import { cx } from "@/lib/cx";
import { deskNotes } from "@/lib/desk";
import { getSchedule } from "@/lib/schedule";
import { onlyFor } from "@/lib/session";
import { dayAndMonth, longDay } from "@/lib/timetable";

export const metadata: Metadata = { title: "After class" };

export default async function AfterClassPage({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  const person = await onlyFor("owner", "instructor");
  const [{ n }, notes, slots] = await Promise.all([searchParams, deskNotes(person.visit, person.instructor), getSchedule(person.visit)]);
  const open = notes.find((x) => x.id === n);
  const shown = open ?? notes.find((x) => !x.sent) ?? notes[0];
  const next = shown && notes.find((x) => !x.sent && x.id !== shown.id);

  return (
    <ListAndItem
      open={Boolean(open)}
      list={
        <>
          <div className="grid gap-2 px-5 pt-8 pb-5">
            <h1 className="text-40">After class</h1>
            {shown && <p className="text-muted">{shown.class_name}, {longDay(shown.class_date)} {dayAndMonth(shown.class_date)}</p>}
          </div>
          <ul>
            {notes.map((x) => (
              <li key={x.id}>
                <Link href={`/desk/after-class?n=${x.id}`} aria-current={x.id === shown?.id ? "true" : undefined} className={cx("flex items-center gap-4 border-t border-line p-5", x.id === shown?.id ? "desktop:bg-sage" : "hover:bg-page")}>
                  <span aria-hidden="true" className="grid size-control flex-none place-items-center rounded-full bg-sage">{x.person_name[0]}</span>
                  <span className="mr-auto grid leading-snug"><strong className="font-[550]">{x.person_name}</strong><span className="text-small text-muted">{x.info}</span></span>
                  <Tag tone={x.sent ? "good" : "hot"}>{x.sent ? "Sent" : "No note yet"}</Tag>
                </Link>
              </li>
            ))}
          </ul>
        </>
      }
      item={shown && (
        <NoteDesk
          key={shown.id}
          note={shown}
          aiOn={person.ai_on && aiIsConnected()}
          suggestions={(slots ?? []).filter((s) => s.bookable && s.left > 0 && s.kind !== "first").slice(0, 8)}
          next={next ? { id: next.id, name: next.person_name.split(" ")[0] } : null}
        />
      )}
    />
  );
}
