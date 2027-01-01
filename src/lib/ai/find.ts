import "server-only";
import { z } from "zod";
import type { Slot } from "@/data/timetable";
import { findClass, peopleIn, pickClasses, type FindResult } from "../find-class";
import { kindName } from "../timetable";
import { askAi, type Settings } from "./ask";

const SYSTEM = `Someone describes when they can come to a yoga and pilates studio and how they want to feel. Turn it into a filter.
- days: 0 is Monday, 6 is Sunday. Empty when no day is meant.
- from and to: whole hours of the day, 0 to 24. Use 0 and 24 when no time is meant.
- kinds: reformer and mat build strength. slow-flow is gentle movement. restorative is deep rest. Empty when unclear.
- isNew: true when it is their first time.`;

const Filter = z.object({
  days: z.array(z.int().min(0).max(6)).max(7),
  from: z.int().min(0).max(24),
  to: z.int().min(0).max(24),
  kinds: z.array(z.enum(["reformer", "mat", "slow-flow", "restorative"])).max(4),
  isNew: z.boolean(),
});

/**
 * Plain rules first: instant and free. Only a sentence they can't read goes to the AI,
 * and the AI only gives back a filter. The classes always come from the schedule, so none can be invented.
 */
export async function findWithAi(text: string, slots: Slot[], visit: string | null, settings?: Settings): Promise<FindResult> {
  const plain = findClass(text, slots);
  if (plain.type !== "unclear" || text.trim().length < 3) return plain;
  const filter = await askAi({ task: "find", system: SYSTEM, parts: [{ text }], schema: Filter, visit, settings });
  if (!filter || (filter.days.length === 0 && filter.kinds.length === 0 && filter.from === 0 && filter.to === 24 && !filter.isNew)) return plain;
  const { days, from, to, kinds, isNew } = filter;
  const wish = { days: new Set(days).size === 7 ? [] : [...new Set(days)].sort(), from, to, kinds, about: [...new Set(kinds)].map(kindName).join(" or "), isNew, people: peopleIn(text) };
  return { ...pickClasses(slots, wish), byAi: true };
}
