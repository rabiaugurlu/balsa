import { CLASSES } from "@/data/studio";
import type { Slot } from "@/data/timetable";
import { pickClasses, findClass } from "../find-class";
import { slotName, slotWhen, leftText } from "../timetable";
import { unclearHour } from "./words";
import type { Decision } from "./schema";

// Written and approved by a person. The AI never edits these.
export const SAFETY_TEXT =
  "Thanks for telling us. We can't tell you over chat whether a class is right for you. " +
  "Please check with your doctor or physio first. " +
  "One of our instructors can then talk you through the best way to start.";

const HANDOFF_TEXT = "Thanks for your message. Someone from the studio will read it and get back to you.";

export const BLOCKED_TEXT = "We can't change prices or rules here. You can see every plan on the Memberships page.";

function priceText(message: string): string {
  const asked = CLASSES.filter((c) => c.pattern.test(message));
  const list = asked.length > 0 ? asked : CLASSES;
  return list.map((c) => `A single ${c.name} class is $${c.priceUsd}.`).join(" ");
}

/** Answers a question about class times from the live schedule. It asks back when an hour can mean two things. */
export function timesText(message: string, slots: Slot[]): string {
  const hour = unclearHour(message);
  if (hour) return `Do you mean ${hour} in the morning or in the evening?`;
  const clock = message.match(/\bat (\d{1,2})(?::\d{2})?\s*(am|pm)?/i);
  const wanted = clock && (Number(clock[1]) % 12) + (clock[2]?.toLowerCase() === "pm" || Number(clock[1]) >= 12 ? 12 : 0);
  const found = wanted
    ? pickClasses(slots, { days: [], hour: (h) => h === wanted, kinds: [], isNew: false, reasons: [] })
    : findClass(message, slots);
  if (found.type !== "found") return "I found no class with a free place then. The Schedule page shows every class of the next two weeks.";
  return `These fit: ${found.classes.map(({ slot }) => `${slotName(slot)} on ${slotWhen(slot)}, ${leftText(slot)}`).join("; ")}. You can book them on the Schedule page.`;
}

export function buildReply(message: string, decision: Decision, slots: Slot[] = []): string {
  const parts: string[] = [];
  if (decision.blocked) parts.push(BLOCKED_TEXT);
  else if (decision.answer === "times") return timesText(message, slots);
  else if (decision.category === "health_safety") parts.push(SAFETY_TEXT);
  else if (decision.needsHuman) parts.push(HANDOFF_TEXT);
  if (decision.subtopics.includes("pricing")) parts.push(priceText(message));
  return parts.join(" ");
}
