import "server-only";
import { z } from "zod";
import { CLASSES } from "@/data/studio";
import type { Slot } from "@/data/timetable";
import { classesFor, readWish } from "../find-class";
import { leftText, slotName, slotWhen } from "../timetable";
import { askAi } from "./ask";
import { problemWith } from "./guards";

const SYSTEM = `You write a first draft of a reply for the staff of Balsa, a small yoga and pilates studio in Portland. A person reads, changes and sends it.
Write two or three short, warm, plain sentences. Start with "Hi" and the name if you know it. No exclamation marks.
Use only the facts below. If something is missing, ask one question.
Suggest at most three classes, and only from the list of classes below. If they come with someone, each class needs enough places for all of them.
You can't book, move, cancel or refund anything, so never say that you did. Say what the person can do, or ask which option suits them.`;

const RULES = `Rules: cancelling and moving is free up to 12 hours before. Later, the class is charged; only a person can make an exception. A plan can be paused for two weeks. The first class is free, once per person. Payment is at the desk.`;

/**
 * Our code picks the classes, the model only writes about them. With the whole week in front of it,
 * a small model answered "a weekday evening, yoga" with a reformer class at noon.
 */
export function classFacts(message: string, slots: Slot[]): string {
  const list = (some: Slot[]) => some.slice(0, 12).map((s) => `${slotName(s)}, ${slotWhen(s)}, ${leftText(s)}`).join("; ");
  const wish = readWish(message);
  if (!wish) return `Next classes: ${list(slots.filter((s) => s.bookable && s.left > 0))}.`;
  const fitting = classesFor(slots, wish);
  return fitting.length > 0 ? `If they ask for a class, only these fit: ${list(fitting)}.` : "If they ask for a class: none with a free place fits. Say so, and ask which other day or time would work.";
}

export async function draftReply(message: { body: string; from_name: string; info: string }, slots: Slot[], visit: string): Promise<string | null> {
  const facts = [
    RULES,
    `Prices: ${CLASSES.map((c) => `${c.name} $${c.priceUsd}`).join(", ")}.`,
    classFacts(message.body, slots),
  ].join("\n");
  const answer = await askAi({
    task: "reply",
    system: `${SYSTEM}\n\n${facts}`,
    parts: [{ text: JSON.stringify({ from: message.from_name, about: message.info, message: message.body }) }],
    schema: z.object({ reply: z.string().min(1).max(900) }),
    visit,
  });
  return answer && !problemWith(answer.reply) ? answer.reply : null;
}
