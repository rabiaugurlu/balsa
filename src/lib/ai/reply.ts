import "server-only";
import { z } from "zod";
import { CLASSES } from "@/data/studio";
import type { Slot } from "@/data/timetable";
import { leftText, slotName, slotWhen } from "../timetable";
import { askAi } from "./ask";
import { problemWith } from "./guards";

const SYSTEM = `You write a first draft of a reply for the staff of Balsa, a small yoga and pilates studio in Portland. A person reads, changes and sends it.
Write two or three short, warm, plain sentences. Start with "Hi" and the name if you know it. No exclamation marks.
Use only the facts below. If something is missing, ask one question.
You can't book, move, cancel or refund anything, so never say that you did. Say what the person can do, or ask which option suits them.`;

const RULES = `Rules: cancelling and moving is free up to 12 hours before. Later, the class is charged; only a person can make an exception. A plan can be paused for two weeks. The first class is free, once per person. Payment is at the desk.`;

export async function draftReply(message: { body: string; from_name: string; info: string }, slots: Slot[], visit: string): Promise<string | null> {
  const facts = [
    RULES,
    `Prices: ${CLASSES.map((c) => `${c.name} $${c.priceUsd}`).join(", ")}.`,
    `Next classes: ${slots.filter((s) => s.bookable).slice(0, 25).map((s) => `${slotName(s)}, ${slotWhen(s)}, ${leftText(s)}`).join("; ")}.`,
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
