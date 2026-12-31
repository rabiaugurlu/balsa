import type { Slot, SlotKind } from "@/data/timetable";
import { mentionsHealth } from "./lead/words";
import { leftText } from "./timetable";

type Found = { slot: Slot; why: string };
export type FindResult = { type: "found"; classes: Found[] } | { type: "health" } | { type: "unclear" };

const LONG_DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

/** "mon", "tues" and "fridays" all count. Three letters are enough to know the day. */
function daysIn(words: string): number[] {
  const written = words.match(/[a-z]{3,}/g) ?? [];
  return LONG_DAYS.flatMap((day, i) => (written.some((w) => day.startsWith(w) || w === `${day}s`) ? [i] : []));
}

/** While someone types a day, offers to finish it: "fr" gives "Friday", "Friday morning" and "Friday after work". */
export function suggestDays(text: string): string[] {
  const [, before, last] = text.match(/^(.*?)([a-z]+)$/i) ?? [];
  if (!last || last.length < 2) return [];
  const days = LONG_DAYS.filter((day) => day.startsWith(last.toLowerCase())).map((day) => `${before}${before ? day : day[0].toUpperCase() + day.slice(1)}`);
  return days.length === 1 && !before ? [days[0], `${days[0]} morning`, `${days[0]} after work`] : days;
}

const TIMES: [RegExp, string, (hour: number) => boolean][] = [
  [/\b(after work|evenings?|(to)?nights?)\b/, "Starts after work", (h) => h >= 17],
  [/\b(mornings?|early|before work)\b/, "In the morning", (h) => h < 12],
  [/lunch|noon|midday/, "Around lunch", (h) => h >= 12 && h < 14],
  [/afternoon/, "In the afternoon", (h) => h >= 12 && h < 18],
];

const FEELINGS: [RegExp, string, SlotKind[]][] = [
  [/\breformer\b/, "", ["reformer"]],
  [/\bmat\b/, "", ["mat"]],
  [/\byoga\b/, "", ["slow-flow", "restorative"]],
  [/\bpilates\b/, "", ["reformer", "mat"]],
  [/slow|relax|calm|gentle|tired|rest\b|quiet|stretch/, "slow pace", ["slow-flow", "restorative"]],
  [/strong|strength|hard\b|core|muscle|sweat/, "builds strength", ["reformer", "mat"]],
];

/** What someone asks for, or null when the rules below can't read it. "Good evening" is a greeting, not a wish. */
export function readWish(text: string): Wish | null {
  const words = text.toLowerCase().replace(/\bgood (morning|afternoon|evening)\b/g, "");
  const time = TIMES.find(([pattern]) => pattern.test(words));
  const feeling = FEELINGS.find(([pattern]) => pattern.test(words));
  const isNew = /\b(first|new|beginner|never|start(ing)?)\b/.test(words);
  const days = /weekend/.test(words)
    ? [5, 6]
    : /weekday/.test(words)
      ? [0, 1, 2, 3, 4]
      : daysIn(words);

  if (!time && !feeling && !isNew && days.length === 0) return null;
  return { days, hour: time?.[2], kinds: feeling?.[2] ?? [], isNew, reasons: [time?.[1], feeling?.[1]] };
}

/**
 * Turns "after work, something slow" into real classes with free places.
 * Plain rules, no AI: it is instant, free, and it can't invent a class.
 * Sentences it can't read go to the AI, see ai/find.ts.
 */
export function findClass(text: string, slots: Slot[]): FindResult {
  if (mentionsHealth(text)) return { type: "health" };
  const wish = readWish(text);
  return wish ? pickClasses(slots, wish) : { type: "unclear" };
}

type Wish = { days: number[]; hour?: (hour: number) => boolean; kinds: SlotKind[]; isNew: boolean; reasons: (string | undefined)[] };

/** Every class with a free place that fits a wish. */
export function classesFor(slots: Slot[], { days, hour, kinds, isNew }: Wish): Slot[] {
  return slots.filter((slot) => {
    if (slot.left === 0 || !slot.bookable) return false;
    if (hour && !hour(Number(slot.time.slice(0, 2)))) return false;
    if (days.length > 0 && !days.includes(slot.day)) return false;
    if (kinds.length > 0 && !kinds.includes(slot.kind)) return false;
    if (isNew) return slot.level === "Beginner" || (kinds.length > 0 && slot.level === "All levels");
    return slot.kind !== "first";
  });
}

/** The best three for a wish, and why. Both the rules above and the AI end here. */
export function pickClasses(slots: Slot[], wish: Wish): FindResult {
  const { isNew, reasons } = wish;
  const matches = classesFor(slots, wish);
  if (isNew) matches.sort((a, b) => Number(b.kind === "first") - Number(a.kind === "first"));
  if (matches.length === 0) return { type: "unclear" };

  return {
    type: "found",
    classes: varied(matches).map((slot) => {
      const why = [...reasons, isNew && (slot.kind === "first" ? "free, only for beginners" : "fine for beginners"), leftText(slot)].filter(Boolean).join(", ");
      return { slot, why: why[0].toUpperCase() + why.slice(1) };
    }),
  };
}

/** Up to three classes. If there is a second kind of class, one of them is that kind. */
function varied(slots: Slot[]): Slot[] {
  const first = slots[0];
  const other = slots.find((s) => s.kind !== first.kind);
  const picks = [first, ...(other ? [other] : [])];
  for (const slot of slots) if (picks.length < 3 && !picks.includes(slot)) picks.push(slot);
  return picks;
}
