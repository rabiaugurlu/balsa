import type { Metadata } from "next";
import { StaffPage } from "@/components/desk/staff-shell";
import { INSTRUCTORS } from "@/data/studio";
import { call } from "@/lib/db";
import { onlyFor } from "@/lib/session";
import { dayAndMonth, kindName, longDay, studioToday } from "@/lib/timetable";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const person = await onlyFor("owner", "instructor");
  const classes = (await call("desk_today", { p_visit: person.visit, p_instructor: person.instructor })).map((row) => row.data);
  const today = studioToday();
  const waiting = classes.reduce((sum, c) => sum + c.waiting, 0);
  const mine = classes.filter((c) => c.people.length > 0);

  return (
    <StaffPage title={`Today, ${longDay(today)} ${dayAndMonth(today)}`} text={`${classes.length} classes. ${waiting === 0 ? "Nobody is on a waitlist." : `${waiting} on a waitlist.`}`}>
      <ul>
        {classes.map((c) => (
          <li key={c.time + c.instructor} className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-line py-4 tablet:grid-cols-[6rem_minmax(0,1fr)_14rem_5rem_6rem]">
            <span className="font-display text-24 tablet:text-28">{c.time}</span>
            <span className="grid leading-snug"><strong className="font-[550]">{kindName(c.kind)}</strong><span className="text-small text-muted">{INSTRUCTORS[c.instructor].name}</span></span>
            <span aria-hidden="true" className="h-2 overflow-hidden rounded-8 bg-bar max-tablet:order-last max-tablet:col-span-2 max-tablet:col-start-2"><span className="block h-full rounded-8 bg-moss" style={{ width: `${(c.taken / c.places) * 100}%` }} /></span>
            <span className="whitespace-nowrap">{c.taken} of {c.places}</span>
            <span className="text-muted max-tablet:hidden">{c.waiting > 0 && `${c.waiting} waiting`}</span>
          </li>
        ))}
      </ul>
      {mine.map((c) => (
        <section key={c.time} className="grid gap-4 rounded-28 bg-sage p-6 tablet:rounded-36 tablet:p-8">
          <div><h2 className="text-32">Before your {c.time} class</h2><p className="text-muted">Only you see this: it can hold health details. AI never reads it.</p></div>
          <ul className="grid grid-cols-1 gap-6 tablet:grid-cols-3">
            {c.people.map((p) => (
              <li key={p.name} className="grid content-start gap-1">
                <strong className="font-[550]">{p.name}</strong>
                {p.note && <p>Told us: {p.note}</p>}
                {p.last && <p className="text-muted">Last time: {p.last}</p>}
                {!p.note && !p.last && <p className="text-muted">No notes yet.</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </StaffPage>
  );
}
