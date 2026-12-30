"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { nobody, type NewPerson } from "@/components/account-fields";
import { CheckList } from "@/components/ui/check-list";
import { Facts } from "@/components/ui/facts";
import { CloseIcon } from "@/components/ui/icons";
import { CLASS_PICTURES } from "@/data/pictures";
import { INSTRUCTORS } from "@/data/studio";
import type { Slot } from "@/data/timetable";
import { slotMinutes, slotName, slotPrice, slotWhen } from "@/lib/timetable";
import { BookingDone, type Booked } from "./booking-done";
import { BookingForm } from "./booking-form";

/** Who is logged in. */
export type Member = { name: string; email: string };
type Props = { slot: Slot | null; member: Member | null; onClose: () => void; onBooked: () => void };

/**
 * One <dialog> with two lives. Beside the list on a big screen it is a normal box.
 * On a phone or tablet it opens as a modal, so the browser traps the focus and Escape closes it.
 */
export function BookingPanel({ slot, member, onClose, onBooked }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [person, setPerson] = useState(nobody);
  const key = slot ? `${slot.id} ${slot.date}` : "";

  useEffect(() => {
    const element = dialog.current!;
    if (!key) return element.close();
    if (matchMedia("(width >= 62.5625rem)").matches) {
      if (!element.open) element.show();
    } else if (!element.open) element.showModal();
    element.scrollTo(0, 0);
  }, [key]);

  return (
    <div className="desktop:sticky desktop:top-6">
      {!slot && (
        <aside className="hidden gap-4 rounded-36 bg-card p-8 desktop:grid">
          <h2 className="text-40">Pick a class</h2>
          <p className="text-muted">Press Book next to any class. You see the details here before you reserve.</p>
          <CheckList items={["No payment online", "A new student’s first class is free", "Full classes have a waitlist"]} />
        </aside>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="booking-title"
        onClose={onClose}
        className="m-0 ml-auto h-dvh max-h-none w-full max-w-none bg-page text-ink tablet:max-w-[30rem] desktop:static desktop:h-auto desktop:max-w-none desktop:rounded-36 desktop:bg-card"
      >
        {slot && (
          <div className="relative p-5 tablet:p-8">
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="absolute top-4 right-4 z-10 grid size-control place-items-center rounded-full border border-line bg-card hover:border-ink">
              <CloseIcon />
            </button>
            <Panel key={key} slot={slot} member={member} person={person} setPerson={setPerson} onBooked={onBooked} onClose={() => dialog.current?.close()} />
          </div>
        )}
      </dialog>
    </div>
  );
}

function Panel({ slot, member, person, setPerson, onBooked, onClose }: { slot: Slot; member: Member | null; person: NewPerson; setPerson: (p: NewPerson) => void; onBooked: () => void; onClose: () => void }) {
  const [booked, setBooked] = useState<Booked | null>(null);
  // The database says which plan would pay, with the same rule it books with. Kept from before the booking.
  const [left] = useState(slot.left > 0 ? slot.fromPlan : null);
  if (booked) return <BookingDone slot={slot} booked={booked} left={left} onClose={onClose} />;

  const picture = CLASS_PICTURES[slot.kind === "first" ? "reformer" : slot.kind];
  return (
    <div className="grid gap-5">
      <Image src={picture.src} alt="" sizes="(width >= 62.5625rem) 22rem, 30rem" className="h-[10rem] w-full rounded-28 object-cover dark:brightness-[.82]" />
      <div className="grid gap-2">
        <h2 id="booking-title" className="text-32 tablet:text-40">{slotName(slot)}</h2>
        <p className="font-[550]">{slotWhen(slot)}</p>
      </div>
      <Facts className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-5" items={[["With", INSTRUCTORS[slot.instructor].name], ["Length", `${slotMinutes(slot)} min`], ["Level", slot.level], ["Price", left ? `1 of your ${left} class${left === 1 ? "" : "es"}` : slotPrice(slot)]]} />
      <BookingForm slot={slot} member={member} person={person} setPerson={setPerson} onClose={onClose} onBooked={(b) => { setBooked(b); onBooked(); }} />
    </div>
  );
}
