import type { Metadata } from "next";
import Image from "next/image";
import { Act } from "@/components/act";
import { PlanWaiting } from "@/components/plan-waiting";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import { PORTRAITS } from "@/data/pictures";
import { PACK } from "@/data/plans";
import { INSTRUCTORS } from "@/data/studio";
import { callOne } from "@/lib/db";
import type { MyPage } from "@/lib/db/calls";
import { planTitle } from "@/lib/plans";
import { getSchedule } from "@/lib/schedule";
import { onlyFor } from "@/lib/session";
import { bookingLink, dayAndMonth, dayNumber, kindName, leftText, longDay, shortDay, slotName } from "@/lib/timetable";

export const metadata: Metadata = { title: "My classes" };

const firstName = (id: keyof typeof INSTRUCTORS) => INSTRUCTORS[id].name.split(" ")[0];
const ORDER = ["", "1st", "2nd", "3rd"];

export default async function MyClassesPage() {
  const person = await onlyFor("member");
  const [{ data }, slots] = await Promise.all([callOne("my_page", { p_visit: person.visit, p_email: person.email }), getSchedule(person.visit, person.email)]);
  const { coming, done, plans, asked, note } = data;
  const next = coming.find((c) => c.line === null);
  const left = plans.reduce((sum, p) => sum + p.total - p.used, 0);
  const suggested = note && slots?.find((s) => s.id === note.nextClass && s.date === note.nextDate && s.left > 0);

  return (
    <div className="grid gap-12 px-edge pt-12 tablet:gap-16 tablet:pt-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="grid gap-3">
          <h1 className="text-48 tablet:text-64 desktop:text-72">Hello, {person.name.split(" ")[0]}</h1>
          <p className="text-lead text-muted">
            {next ? `Your next class is ${longDay(next.date)} at ${next.time}.` : left > 0 ? `You have ${left} classes left and nothing booked.` : asked.length > 0 ? "Your request is in. One step to go before your classes start." : "Nothing booked yet."}
          </p>
        </div>
        {left === 0 && <ButtonLink href="/schedule" look={asked.length > 0 ? "quiet" : "main"} className="max-tablet:w-full">Book a class</ButtonLink>}
      </div>

      {asked.map((plan) => <PlanWaiting key={plan.name} {...plan} />)}

      {note && (
        <Card className="grid grid-cols-1 gap-6 desktop:grid-cols-[12rem_minmax(0,1fr)_18rem] desktop:items-center desktop:gap-8">
          <Image src={PORTRAITS[note.instructor]} alt="" sizes="12rem" className="aspect-square w-[6rem] rounded-16 object-cover object-[50%_15%] desktop:w-full desktop:rounded-28 dark:brightness-[.86]" />
          <div className="grid gap-3">
            <h2 className="font-body text-body font-normal tracking-normal text-muted">From {firstName(note.instructor)}, after your class on {longDay(note.date)}</h2>
            <p className="font-display text-24 leading-snug tablet:text-28">{note.text}</p>
            <p className="text-small text-muted">{note.withAi ? `Written with AI, approved by ${firstName(note.instructor)}` : `Written by ${firstName(note.instructor)}`}</p>
          </div>
          {suggested && (
            <div className="grid gap-1 rounded-28 bg-sage p-5">
              <p>{firstName(note.instructor)} suggests</p>
              <p className="font-display text-28 leading-tight">{shortDay(suggested.date)} {dayNumber(suggested.date)}, {suggested.time}</p>
              <p>{slotName(suggested)}</p>
              <p className="mb-2 text-small text-muted">{leftText(suggested)}</p>
              <ButtonLink href={bookingLink(suggested)} size="small">Book this class</ButtonLink>
            </div>
          )}
        </Card>
      )}

      <div className="grid grid-cols-1 gap-12 desktop:grid-cols-[minmax(0,1fr)_25rem] desktop:items-start wide:gap-16">
        <div className="grid gap-12">
          <section>
            <h2 className="text-40">Coming up</h2>
            {coming.length === 0 && <p className="mt-4 border-b border-line pb-6 text-muted">Nothing booked yet. The schedule shows every class with a free place.</p>}
            <ul className="mt-2">{coming.map((c) => <Coming key={c.id} booking={c} />)}</ul>
          </section>
          <section>
            <h2 className="text-40">Been and done</h2>
            {done.length === 0 && <p className="mt-4 text-muted">Your classes show up here after you come.</p>}
            <ul className="mt-2">
              {done.map((c) => (
                <li key={c.date + c.kind} className="grid grid-cols-2 gap-x-5 border-b border-line py-4 tablet:grid-cols-3">
                  <span>{shortDay(c.date)} {dayAndMonth(c.date)}</span><span>{kindName(c.kind)}</span><span className="text-muted max-tablet:col-start-2">{INSTRUCTORS[c.instructor].name}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        {/* On a phone the plan comes first and the notes last. */}
        <div className="gap-5 max-desktop:contents desktop:grid">
          {plans.map((plan) => <Plan key={plan.id} plan={plan} />)}
          {plans.length + asked.length === 0 && (
            <Card className="grid justify-items-start gap-3 max-desktop:order-first">
              <h2 className="text-28">No plan yet</h2>
              <p className="text-muted">You can pay for each class at the desk, or save with a plan.</p>
              <ButtonLink href="/memberships" look="quiet">See the plans</ButtonLink>
            </Card>
          )}
          {note && <Card className="grid justify-items-start gap-3 max-desktop:order-last">
            <h2 className="text-28">Your notes</h2>
            <p className="text-muted">Your instructors write these to teach you better. They are never shown to other members.</p>
            <Act to="delete-notes" look="text" sure="Delete every note about you?">Delete my notes</Act>
          </Card>}
        </div>
      </div>
    </div>
  );
}

function Coming({ booking }: { booking: MyPage["coming"][number] }) {
  const { line } = booking;
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-5">
      <div className="mr-auto grid leading-snug">
        <span className="font-display text-28">{shortDay(booking.date)} {dayNumber(booking.date)}, {booking.time}</span>
        <strong className="font-[550]">{kindName(booking.kind)}</strong>
        <span className="text-small text-muted">with {INSTRUCTORS[booking.instructor].name}</span>
      </div>
      <Tag tone={line === null ? "good" : "hot"}>{line === null ? "Booked" : `${ORDER[line] ?? `${line}th`} in line`}</Tag>
      <Act
        to="cancel-booking"
        data={{ id: booking.id }}
        look="quiet"
        sure={booking.free || line !== null ? "Sure?" : "It is less than 12 hours away, so this class is charged. Cancel it?"}
        aria-label={`${line === null ? "Cancel" : "Leave the waitlist for"} ${kindName(booking.kind)}, ${shortDay(booking.date)} ${booking.time}`}
      >
        {line === null ? "Cancel" : "Leave"}
      </Act>
    </li>
  );
}

function Plan({ plan }: { plan: MyPage["plans"][number] }) {
  const left = plan.total - plan.used;
  const isPack = plan.plan === PACK.id;
  return (
    <section className="grid gap-4 rounded-28 max-desktop:order-first bg-wall p-6 text-on-deep tablet:rounded-36 tablet:p-8">
      <h2 className="text-28">{planTitle(plan.plan, plan.classType)}</h2>
      <p className="flex items-baseline gap-3"><span className="font-display text-72 leading-none font-light">{left}</span> of {plan.total} classes left{plan.renewsOn && " this month"}</p>
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length: plan.total }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-8 bg-on-deep ${i < plan.used ? "opacity-25" : ""}`} />)}
      </div>
      <p>{plan.pausedUntil ? `Paused until ${dayAndMonth(plan.pausedUntil)}. ` : ""}{plan.renewsOn && `${plan.total} new classes on ${dayAndMonth(plan.renewsOn)}. `}{isPack ? "Use them before" : "Your plan ends on"} {dayAndMonth(plan.endsOn)}{plan.renewsOn && ` ${plan.endsOn.slice(0, 4)}`}.</p>
      <p className="text-small">{plan.renewsOn ? "First month paid" : "Paid"} at the desk, {dayAndMonth(plan.startsOn)}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {left > 0 && <ButtonLink href="/schedule">Book with your plan</ButtonLink>}
        {left === 0 && !plan.renewsOn && <ButtonLink href="/memberships">Get more classes</ButtonLink>}
        {!plan.pausedUntil && !isPack && <Act to="pause-plan" data={{ id: plan.id }} look="text" sure="Pause for two weeks?">Pause for two weeks</Act>}
      </div>
    </section>
  );
}
