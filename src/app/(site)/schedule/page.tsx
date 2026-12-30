import type { Metadata } from "next";
import { ScheduleView } from "@/components/schedule/schedule-view";
import { ScheduleDown } from "@/components/schedule-down";
import { PageIntro } from "@/components/ui/section";
import { callOne } from "@/lib/db";
import { plansLeft } from "@/lib/plans";
import { getSchedule } from "@/lib/schedule";
import { currentPerson } from "@/lib/session";
import { KINDS, studioToday, type Kind } from "@/lib/timetable";
import { currentVisit } from "@/lib/visit";

export const metadata: Metadata = { title: "Schedule", description: "Every class of the next two weeks. Book a spot online and pay at the desk." };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** /schedule?class=3&date=2027-01-04 opens that class. /schedule?show=first is the page for a free first class. */
export default async function SchedulePage({ searchParams }: Props) {
  // A visitor without a login still sees their own bookings counted. If the database is down, nobody is logged in.
  const [query, visit, person] = await Promise.all([searchParams, currentVisit(), currentPerson().catch(() => null)]);
  const member = person?.role === "member" ? { name: person.name, email: person.email } : null;
  const [slots, page] = await Promise.all([
    getSchedule(visit, member?.email ?? null),
    member && visit ? callOne("my_page", { p_visit: visit, p_email: member.email }).catch(() => null) : null,
  ]);
  const note = page && (plansLeft(page.data.plans) ?? (page.data.asked.length > 0 ? "Your plan starts when you have paid at the studio. A class you book before that is paid on its own." : null));
  if (!slots) {
    return (
      <>
        <PageIntro title="Schedule">Every class of the next two weeks.</PageIntro>
        <div className="px-edge pt-8"><ScheduleDown /></div>
      </>
    );
  }
  const picked = slots.find((s) => s.bookable && String(s.id) === query.class && s.date === query.date) ?? null;
  const show = String(query.show).toLowerCase();
  const kind: Kind = KINDS.find((k) => k.toLowerCase().split(" ")[0] === show) ?? "All";
  return <ScheduleView slots={slots} today={studioToday()} first={picked} kind={kind} member={member} note={note} />;
}
