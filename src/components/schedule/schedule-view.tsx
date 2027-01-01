"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackIcon, NextIcon } from "@/components/ui/icons";
import type { Slot } from "@/data/timetable";
import { addDays, dayAndMonth, dayNumber, daysFrom, type Kind } from "@/lib/timetable";
import { ClassBrowser } from "../class-browser";
import { FindMyClass } from "../home/find-my-class";
import { AssistantBar } from "./assistant-bar";
import { BookingPanel, type Member } from "./booking-panel";
import { useAssistant } from "./use-assistant";

type Props = { slots: Slot[]; today: string; first: Slot | null; kind: Kind; member: Member | null; note: string | null };

const ROUND = "grid size-control place-items-center rounded-full border border-line hover:border-ink disabled:opacity-40";

/** "4 to 10 January", or "30 December to 5 January". */
function weekName(days: string[]): string {
  const [from, to] = [days[0], days[6]];
  return from.slice(0, 7) === to.slice(0, 7) ? `${dayNumber(from)} to ${dayAndMonth(to)}` : `${dayAndMonth(from)} to ${dayAndMonth(to)}`;
}

/** The week on the left, the class you are booking on the right. On a phone the right part covers the screen. */
export function ScheduleView({ slots, today, first, kind, member, note }: Props) {
  const router = useRouter();
  const assistant = useAssistant(slots);
  const [picked, setPicked] = useState<Slot | null>(first);
  const [week, setWeek] = useState(first && first.date > addDays(today, 6) ? 1 : 0);
  // Goes up when "Find my class" picks for you, so the list jumps to that day. Your own click never moves the list.
  const [jump, setJump] = useState(0);
  const firstTime = kind === "First class"; // someone who came for a free class doesn't need the search
  const days = daysFrom(addDays(today, week * 7), 7);

  function show(slot: Slot) {
    setPicked(slot);
    setWeek(slot.date > addDays(today, 6) ? 1 : 0);
    setJump(jump + 1);
  }

  // Without a chosen class, start on the first day that has something to show.
  const startDay = picked && days.includes(picked.date)
    ? picked.date
    : slots.find((s) => days.includes(s.date) && (kind !== "First class" || s.kind === "first"))?.date;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 px-edge pt-12 tablet:pt-20">
        <h1 className="text-48 tablet:text-64 desktop:text-72">{firstTime ? "Your free first class" : "Schedule"}</h1>
        <div className="flex items-center gap-4 max-tablet:w-full max-tablet:justify-between">
          <button type="button" disabled={week === 0} onClick={() => setWeek(0)} aria-label="Earlier week" className={ROUND}><BackIcon /></button>
          <p aria-live="polite" className="font-[550]">{weekName(days)}</p>
          <button type="button" disabled={week === 1} onClick={() => setWeek(1)} aria-label="Later week" className={ROUND}><NextIcon /></button>
        </div>
      </div>

      {note && !firstTime && <p className="mx-edge mt-8 rounded-28 bg-wall px-6 py-4 font-[550] text-on-deep">{note}</p>}
      {firstTime ? (
        <p className="max-w-[33em] px-edge pt-5 text-lead leading-normal text-muted">Thirty minutes, beginners only. Pick a time that suits you. <Link href="/schedule" className="text-ink underline">See every class</Link></p>
      ) : (
        <>
          <div className="px-edge pt-8"><FindMyClass slots={slots} look="schedule" onPick={show} /></div>
          <div className="px-edge pt-4">
            <AssistantBar slots={slots} hold={assistant.hold} onHold={assistant.holdSlot} onConfirm={show} onRelease={assistant.release} />
          </div>
        </>
      )}

      <div className="grid grid-cols-1 gap-12 px-edge pt-12 desktop:grid-cols-[minmax(0,1fr)_25rem] desktop:items-start wide:gap-16">
        <div>
          <ClassBrowser key={`${week} ${jump}`} slots={slots} days={days} startDay={startDay} startKind={kind} picked={picked} onPick={setPicked} />
          <p className="mt-6 text-small text-muted">All times are Portland time. You can cancel for free up to 12 hours before.</p>
        </div>
        <BookingPanel slot={picked} onClose={() => setPicked(null)} onBooked={() => { assistant.clear(); router.refresh(); }} member={member} />
      </div>
    </>
  );
}
