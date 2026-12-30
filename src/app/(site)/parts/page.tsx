import type { Metadata } from "next";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { ClassRow } from "@/components/class-row";
import { MessageDesk } from "@/components/message-desk";
import type { Slot } from "@/data/timetable";
import { FilterExample } from "./filter-example";

export const metadata: Metadata = { title: "Parts" };

const COLOURS = ["bg-page", "bg-card", "bg-sage", "bg-selected", "bg-deep", "bg-action"];
const TEXTS = [
  ["font-display text-72", "72"],
  ["font-display text-48", "48"],
  ["font-display text-28", "28"],
  ["text-lead", "20 lead"],
  ["text-body", "18 body"],
  ["text-small text-muted", "16 small"],
];

function Part({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-line pt-8">
      <h2 className="text-32">{name}</h2>
      {children}
    </section>
  );
}

const SLOTS: Slot[] = [
  { id: 1, date: "2027-01-04", day: 0, time: "08:00", kind: "reformer", instructor: "maya", level: "Intermediate", places: 8, left: 3, bookable: true },
  { id: 2, date: "2027-01-04", day: 0, time: "09:00", kind: "first", instructor: "maya", level: "Beginner", places: 8, left: 4, bookable: true },
  { id: 4, date: "2027-01-04", day: 0, time: "18:00", kind: "reformer", instructor: "maya", level: "Advanced", places: 8, left: 0, bookable: true },
  { id: 5, date: "2027-01-11", day: 0, time: "19:30", kind: "restorative", instructor: "lena", level: "All levels", places: 10, left: 5, bookable: false },
];

/** Every reusable part on one page, so a change can be checked in one look. */
export default function Parts() {
  return (
    <div className="grid gap-12 px-edge py-12">
      <h1 className="text-48 tablet:text-64">Parts</h1>
      <Part name="Colours">
        <ul className="grid grid-cols-2 gap-4 tablet:grid-cols-3 wide:grid-cols-6">
          {COLOURS.map((name) => (
            <li key={name} className="grid gap-2 text-small"><span className={`h-16 rounded-16 border border-line ${name}`} />{name.replace("bg-", "")}</li>
          ))}
        </ul>
      </Part>
      <Part name="Text">
        <ul className="grid gap-4">{TEXTS.map(([style, name]) => <li key={name} className={`leading-tight ${style}`}>Balsa {name}</li>)}</ul>
      </Part>
      <Part name="Button">
        <div className="flex flex-wrap items-center gap-4">
          <Button>Book a class</Button>
          <Button disabled>Sending</Button>
          <Button look="quiet">Another one</Button>
          <ButtonLink look="text" href="/">Go to the home page</ButtonLink>
        </div>
      </Part>
      <Part name="Filter"><FilterExample /></Part>
      <Part name="Field">
        <div className="grid grid-cols-1 gap-6 tablet:grid-cols-2">
          <Field label="Email" type="email" name="email" autoComplete="email" hint="We send your booking here." />
          <Field label="Your name" name="name" defaultValue="" error="Write your name so we can hold the spot." />
        </div>
      </Part>
      <Part name="Card">
        <div className="grid grid-cols-1 gap-4 tablet:grid-cols-2">
          <Card><h3 className="text-24">Card</h3><p className="text-muted">For the main content.</p></Card>
          <Card tone="sage"><h3 className="text-24">Sage card</h3><p>For help and highlights.</p></Card>
        </div>
      </Part>
      <Part name="Class row">
        <ul>{SLOTS.map((slot) => <ClassRow key={slot.time} slot={slot} />)}</ul>
      </Part>
      <Part name="Message rules"><MessageDesk /></Part>
    </div>
  );
}
