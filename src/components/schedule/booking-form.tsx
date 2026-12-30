"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AccountFields, type NewPerson } from "@/components/account-fields";
import { Button } from "@/components/ui/button";
import { LongField } from "@/components/ui/field";
import type { Slot } from "@/data/timetable";
import { whoChanged } from "@/components/use-who";
import { post } from "@/lib/post";
import { bookingLink, cancelText } from "@/lib/timetable";
import type { Booked } from "./booking-done";
import type { Member } from "./booking-panel";

type Props = { slot: Slot; member: Member | null; person: NewPerson; setPerson: (p: NewPerson) => void; onClose: () => void; onBooked: (booked: Booked) => void };

/** What the database answered, in the visitor's words. */
const REFUSED: Record<string, string> = {
  full: "Someone just took the last spot. You are not booked.",
  already: "This email already has a spot in this class.",
  free_used: "This email already has its free class. Pick any other class instead.",
  closed: "This class can’t be booked any more. Pick another one.",
};

export function BookingForm({ slot, member, person, setPerson, onClose, onBooked }: Props) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [waitlist, setWaitlist] = useState(slot.left === 0);

  async function send(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setError(null);
    const answer = await post<{ status: string; place: number | null }>("/api/book", { classId: slot.id, date: slot.date, ...(member ? {} : person), note, waitlist });
    setSending(false);
    if (!member) {
      whoChanged(); // the account exists now, even if someone else took the spot
      router.refresh();
    }

    if (!answer.ok) return setError({ text: answer.error, field: answer.field });
    const { status, place } = answer.data;
    if (status === "booked" || status === "waitlist") return onBooked({ place });
    if (status === "full") setWaitlist(true); // the button now offers the waitlist
    setError({ text: REFUSED[status] });
  }

  const on = (field: string) => (error?.field === field ? error.text : undefined);
  const elsewhere = error && !["name", "email", "password", "note"].includes(error.field ?? "") ? error.text : null;

  return (
    <form onSubmit={send} noValidate className="grid gap-5">
      {member
        ? <p>Booking as <strong className="font-[550]">{member.name}</strong>, <span className="wrap-anywhere">{member.email}</span></p>
        : <AccountFields person={person} setPerson={setPerson} on={on} next={bookingLink(slot)} />}
      <LongField label="Anything we should know? (optional)" name="note" rows={2} maxLength={500} placeholder="An injury, a pregnancy, a recent surgery" value={note} onChange={(e) => setNote(e.target.value)} error={on("note")} hint="Only your instructor reads this." />
      {elsewhere && <p role="alert" className="font-[550] text-error">{elsewhere}</p>}
      <div className="grid gap-3">
        <Button type="submit" disabled={sending}>{sending ? "Reserving" : waitlist ? (member ? "Join the waitlist" : "Create account and join the waitlist") : member ? "Reserve my spot" : "Create account and book"}</Button>
        {elsewhere && <Button look="quiet" size="big" onClick={onClose}>Pick another class</Button>}
      </div>
      <p className="text-small text-muted">{waitlist ? "You only pay if you get a spot and come." : cancelText(slot)}</p>
    </form>
  );
}
