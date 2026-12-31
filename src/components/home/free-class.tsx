"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Minutes } from "@/components/ui/minutes";
import { INSTRUCTORS } from "@/data/studio";
import type { Slot } from "@/data/timetable";
import { cx } from "@/lib/cx";
import { bookingLink, leftText, shortDay } from "@/lib/timetable";

const PARTS = [
  { minutes: 5, what: "Meet your instructor" },
  { minutes: 20, what: "Try the reformer, with an easier option for every move" },
  { minutes: 5, what: "Hear which class suits you" },
];

/** `slots` are the next free classes with a place, three at most. */
export function FreeClass({ slots }: { slots: Slot[] }) {
  const [picked, setPicked] = useState(0);
  const when = (slot: Slot) => `${shortDay(slot.date)} ${slot.time}`;
  const chosen = slots[picked] ?? slots[0];

  return (
    <section id="first" className="relative z-10 mx-3 -mt-16 grid grid-cols-1 gap-8 rounded-28 bg-card p-6 tablet:mx-edge tablet:-mt-24 tablet:rounded-36 tablet:p-12 desktop:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] desktop:gap-x-16 desktop:gap-y-12 wide:p-16">
      <div className="grid content-start gap-4">
        <h2 className="text-40 tablet:text-56 wide:text-64">Your first class is free</h2>
        <p className="text-muted">Thirty minutes, beginners only, everything provided. No card, and no pressure to join after.</p>
      </div>
      <div className="grid gap-5">
        {slots.length > 0 && <fieldset>
          <legend className="sr-only">Pick a time for your free class</legend>
          {slots.map((slot, i) => (
            <label key={bookingLink(slot)} className={cx("-mx-3 grid min-h-16 cursor-pointer grid-cols-[7rem_minmax(0,1fr)_1.5rem] items-center gap-3 px-3 has-focus-visible:outline-2 tablet:-mx-4 tablet:grid-cols-[8.5rem_minmax(0,1fr)_1.5rem] tablet:px-4", slot === chosen ? "rounded-16 bg-sage" : "border-b border-line")}>
              <span className="font-display text-24 whitespace-nowrap tablet:text-28">{when(slot)}</span>
              <span className="text-muted">with {INSTRUCTORS[slot.instructor].name.split(" ")[0]}, {leftText(slot)}</span>
              <input type="radio" name="free-class" checked={slot === chosen} onChange={() => setPicked(i)} className="size-6 cursor-pointer accent-action outline-none" />
            </label>
          ))}
        </fieldset>}
        <div className="grid items-center gap-x-4 gap-y-2 text-center tablet:flex tablet:flex-wrap">
          {chosen && <ButtonLink href={bookingLink(chosen)} className="whitespace-nowrap">Reserve {when(chosen)}</ButtonLink>}
          <ButtonLink href="/schedule?show=first" look="text" className="whitespace-nowrap">See all free class times</ButtonLink>
        </div>
      </div>
      <div className="desktop:col-span-2"><Minutes parts={PARTS} /></div>
    </section>
  );
}
