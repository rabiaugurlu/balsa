import { CONTACT } from "@/data/site";
import { getClass } from "@/data/studio";
import type { Level, Slot, SlotKind } from "@/data/timetable";
import { usd } from "./money";

export const KINDS = ["All", "First class", "Pilates", "Yoga"] as const;
export const LEVELS = ["Any", "Beginner", "Intermediate", "Advanced"] as const;
export type Kind = (typeof KINDS)[number];
export type LevelFilter = (typeof LEVELS)[number];

const PILATES: SlotKind[] = ["first", "reformer", "mat"];
const DAY = 86_400_000;

export const kindName = (kind: SlotKind) => (kind === "first" ? "Free first class" : getClass(kind)!.name);
export const slotName = (slot: Slot) => kindName(slot.kind);

export function slotMinutes(slot: Slot): number {
  return slot.kind === "first" ? 30 : getClass(slot.kind)!.minutes;
}

export function slotPrice(slot: Slot): string {
  return slot.kind === "first" ? "Free" : `${usd(getClass(slot.kind)!.priceUsd)}, at the desk`;
}

export function leftText(slot: Slot): string {
  return slot.left > 0 ? `${slot.left} left` : "Full";
}

export function actionText(slot: Slot): string {
  if (slot.left === 0) return "Waitlist";
  return slot.kind === "first" ? "Book free" : "Book";
}

/** The address that opens the booking panel for this class. */
export function bookingLink(slot: Slot): string {
  return `/schedule?class=${slot.id}&date=${slot.date}`;
}

/** A class for all levels fits every level, so it always stays in the list. */
function fitsLevel(level: Level, wanted: LevelFilter): boolean {
  return wanted === "Any" || level === "All levels" || level === wanted;
}

function fitsKind(kind: SlotKind, wanted: Kind): boolean {
  if (wanted === "All") return true;
  if (wanted === "First class") return kind === "first";
  return PILATES.includes(kind) === (wanted === "Pilates");
}

export function filterSlots(slots: Slot[], kind: Kind, level: LevelFilter): Slot[] {
  return slots.filter((s) => fitsKind(s.kind, kind) && fitsLevel(s.level, level));
}

/* Dates are plain text like 2027-01-04. Counting in UTC keeps every day 24 hours long. */

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}

export function daysFrom(date: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => addDays(date, i));
}

/** Today in the studio, which can be a different day than on the server or the visitor's phone. */
export function studioToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: CONTACT.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function say(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(new Date(date)).replace(",", "");
}

export const shortDay = (date: string) => say(date, { weekday: "short" });
/** 0 is Monday, as in the timetable. */
export const shortDayName = (day: number) => ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][day];
export const longDay = (date: string) => say(date, { weekday: "long" });
export const dayNumber = (date: string) => Number(date.slice(8));
export const dayAndMonth = (date: string) => say(date, { day: "numeric", month: "long" });
export const slotWhen = (slot: Slot) => `${say(slot.date, { weekday: "long", day: "numeric", month: "long" })}, ${slot.time}`;

/** Free to cancel until 12 hours before the start. */
export function cancelText(slot: Slot): string {
  const [hour, minutes] = slot.time.split(":");
  const until = `${String((Number(hour) + 12) % 24).padStart(2, "0")}:${minutes}`;
  return `Cancel for free until ${until} ${Number(hour) >= 12 ? "that day" : "the day before"}.`;
}
