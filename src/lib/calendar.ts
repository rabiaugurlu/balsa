import { CONTACT } from "@/data/site";
import type { Slot } from "@/data/timetable";
import { slotMinutes, slotName } from "./timetable";

/** The moment a clock in the studio shows this date and time. */
export function studioTime(date: string, time: string): Date {
  const asIfUtc = Date.parse(`${date}T${time}:00Z`);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CONTACT.timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(asIfUtc));
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const shown = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return new Date(asIfUtc + (asIfUtc - shown));
}

/** An .ics file, which every calendar app can open. */
export function calendarFile(slot: Slot): string {
  const start = studioTime(slot.date, slot.time);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Balsa//Schedule//EN", "BEGIN:VEVENT",
    `UID:${slot.id}-${slot.date}@balsa.example`, `DTSTAMP:${stamp(start)}`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + slotMinutes(slot) * 60_000))}`,
    `SUMMARY:${slotName(slot)} at Balsa`, `LOCATION:${CONTACT.address.replace(",", "\\,")}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}
