"use client";

import { useEffect, useRef } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { CheckList } from "@/components/ui/check-list";
import { CheckIcon } from "@/components/ui/icons";
import { CONTACT } from "@/data/site";
import type { Slot } from "@/data/timetable";
import { calendarFile } from "@/lib/calendar";
import { longDay, slotName, slotWhen } from "@/lib/timetable";

/** `place` is the place in the waitlist, or null when the spot is booked. */
export type Booked = { place: number | null };

export function BookingDone({ slot, booked, left, onClose }: { slot: Slot; booked: Booked; left?: number | null; onClose: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  const waiting = booked.place !== null;

  // The form is gone, so the focus moves to the result. A screen reader reads it out.
  useEffect(() => title.current?.focus(), []);

  function save() {
    const url = URL.createObjectURL(new Blob([calendarFile(slot)], { type: "text/calendar" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "balsa-class.ics" });
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-5">
      <span className="grid size-16 place-items-center rounded-full bg-sage"><CheckIcon /></span>
      <h2 id="booking-title" ref={title} tabIndex={-1} className="text-40 outline-none">{waiting ? "You’re on the waitlist" : `See you ${longDay(slot.date)}`}</h2>
      <p className="font-[550]">{slotName(slot)}, {slotWhen(slot)}</p>
      <p className="text-muted">
        {waiting ? `You are number ${booked.place} in line. ` : "Your spot is saved. "}
        This is a concept project, so we don’t send an email.
      </p>
      {!waiting && Boolean(left) && <p className="rounded-16 bg-sage px-4 py-3 font-[550]">Paid with your plan. {left! - 1} left.</p>}
      {!waiting && (
        <CheckList items={["Come 10 minutes early the first time", ...(slot.kind === "reformer" || slot.kind === "first" ? ["Bring grip socks for the reformer"] : []), CONTACT.address]} />
      )}
      <div className="grid gap-3">
        {!waiting && <Button onClick={save}>Add to calendar</Button>}
        <ButtonLink href="/my-classes" look="quiet" size="big">See my classes</ButtonLink>
        <Button look="text" onClick={onClose}>Book another class</Button>
      </div>
    </div>
  );
}
