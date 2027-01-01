import type { Slot, SlotKind } from "@/data/timetable";
import { mentionsHealth } from "./lead/words";
import { leftText, shortDayName } from "./timetable";

type Found = { slot: Slot; why: string };
export type FindResult =
  | { type: "found"; classes: Found[]; wish: Wish; byAi?: boolean }
  | { type: "none"; wish: Wish; byAi?: boolean } // understood, but no class fits
  | { type: "health" }
  | { type: "unclear" };

/** What someone asks for. Plain data, so the server can send it and the page can take a part out again. */
export type Wish = {
  days: number[];
  from: number; // whole hours: a class fits when it starts at `from` or later, and before `to`
  to: number;
  kinds: SlotKind[];
  about: string; // the kinds in the visitor's own terms, like "Something gentle"
  isNew: boolean;
  people: number;
};
export const ANYTHING: Wish = { days: [], from: 0, to: 24, kinds: [], about: "", isNew: false, people: 1 };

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

const TIMES: [RegExp, number, number][] = [
  [/\b(after work|evenings?|(to)?nights?)\b/, 17, 24],
  [/\b(mornings?|early|before work)\b/, 0, 12],
  [/afternoon/, 12, 18],
  [/lunch|noon|midday/, 12, 14],
];

const FEELINGS: [RegExp, string, SlotKind[]][] = [
  [/\breformer\b/, "Reformer", ["reformer"]],
  [/\bmat\b/, "Mat", ["mat"]],
  [/\byoga\b/, "Yoga", ["slow-flow", "restorative"]],
  [/\bpilates\b/, "Pilates", ["reformer", "mat"]],
  [/slow|relax|calm|gentle|tired|rest\b|quiet|stretch/, "Something gentle", ["slow-flow", "restorative"]],
  [/strong|strength|hard\b|core|muscle|sweat/, "Something strong", ["reformer", "mat"]],
];

const SOMEONE = "(?:sister|brother|friend|partner|wife|husband|mum|mom|mother|dad|father|colleague)";
const TWO = new RegExp(`\\b(?:with|and|bring|bringing) (?:my|a) ${SOMEONE}\\b|\\bmy ${SOMEONE} and (?:i|me)\\b|\\b(?:two|2|both) of us\\b|\\bfor (?:two|2)\\b(?! (?:hours|weeks|months|days|years))`);
const THREE = /\b(?:three|3) of us\b|\bfor (?:three|3)\b(?! (?:hours|weeks|months|days|years))/;

/** How many places are needed. "With my sister" means two. */
export function peopleIn(text: string): number {
  const words = text.toLowerCase();
  return THREE.test(words) ? 3 : TWO.test(words) ? 2 : 1;
}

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
  return { days, from: time?.[1] ?? 0, to: time?.[2] ?? 24, kinds: feeling?.[2] ?? [], about: feeling?.[1] ?? "", isNew, people: peopleIn(text) };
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

export type Part = "days" | "time" | "kinds" | "isNew" | "people";

/** A wish in short words, one for each part: "Weekend", "After 17:00", "Two places". */
export function understood({ days, from, to, kinds, about, isNew, people }: Wish): { part: Part; label: string }[] {
  const clock = (hour: number) => `${String(hour).padStart(2, "0")}:00`;
  const all = days.join();
  const parts: [Part, string | false][] = [
    ["days", days.length > 0 && (all === "5,6" ? "Weekend" : all === "0,1,2,3,4" ? "Weekdays" : days.map(shortDayName).join(", "))],
    ["time", (from > 0 || to < 24) && (to === 24 ? `After ${clock(from)}` : from === 0 ? `Before ${clock(to)}` : `${clock(from)} to ${clock(to)}`)],
    ["kinds", kinds.length > 0 && about],
    ["isNew", isNew && "First time"],
    ["people", people > 1 && (people === 2 ? "Two places" : `${people} places`)],
  ];
  return parts.flatMap(([part, label]) => (label ? [{ part, label }] : []));
}

/** The same wish without one part, for when we understood something wrong. */
export function without(wish: Wish, part: Part): Wish {
  if (part === "time") return { ...wish, from: 0, to: 24 };
  if (part === "kinds") return { ...wish, kinds: [], about: "" };
  return { ...wish, [part]: ANYTHING[part] };
}

/** Every class with enough free places that fits a wish. */
export function classesFor(slots: Slot[], { days, from, to, kinds, isNew, people }: Wish): Slot[] {
  return slots.filter((slot) => {
    if (slot.left < people || !slot.bookable) return false;
    const hour = Number(slot.time.slice(0, 2));
    if (hour < from || hour >= to) return false;
    if (days.length > 0 && !days.includes(slot.day)) return false;
    if (kinds.length > 0 && !kinds.includes(slot.kind)) return false;
    if (isNew) return slot.level === "Beginner" || (kinds.length > 0 && slot.level === "All levels");
    return slot.kind !== "first";
  });
}

/** The best three for a wish, and why. Both the rules above and the AI end here. */
export function pickClasses(slots: Slot[], wish: Wish): Extract<FindResult, { wish: Wish }> {
  const { isNew, kinds } = wish;
  const matches = classesFor(slots, wish);
  if (isNew) matches.sort((a, b) => Number(b.kind === "first") - Number(a.kind === "first"));
  if (matches.length === 0) return { type: "none", wish };

  return {
    type: "found",
    wish,
    classes: varied(matches).map((slot) => {
      const why = [kinds.length > 0 && PACE[slot.kind], isNew && (slot.kind === "first" ? "free, only for beginners" : "fine for beginners"), leftText(slot)].filter(Boolean).join(", ");
      return { slot, why: why[0].toUpperCase() + why.slice(1) };
    }),
  };
}

const PACE: Record<SlotKind, string> = { first: "", reformer: "builds strength", mat: "builds strength", "slow-flow": "slow pace", restorative: "deep rest" };

/** Up to three classes. If there is a second kind of class, one of them is that kind. */
function varied(slots: Slot[]): Slot[] {
  const first = slots[0];
  const other = slots.find((s) => s.kind !== first.kind);
  const picks = [first, ...(other ? [other] : [])];
  for (const slot of slots) if (picks.length < 3 && !picks.includes(slot)) picks.push(slot);
  return picks;
}
