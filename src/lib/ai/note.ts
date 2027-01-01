import "server-only";
import { z } from "zod";
import { mentionsHealth } from "../lead/words";
import { askAi, type Settings } from "./ask";
import { problemWith, withoutInventedPraise } from "./guards";

const SYSTEM = `An instructor talks about one student after a yoga or pilates class. Turn it into two short texts.
- said: the instructor's own words, as text
- note: for the student. One to three friendly, plain sentences that speak to "you". Only what the instructor said, in the same order. If it was one sentence, write one sentence.
- forInstructor: for the next instructor. One or two short facts that help to teach.
Keep strictly to what was said. Never turn something to work on into something that went well. Praise only what the instructor praised. Add no exercise or fact of your own. No exclamation marks, no "must".
Example: "She needs stretching again." becomes note "Next time we will work on your stretching again." and forInstructor "Needs stretching again."`;

const Note = z.object({ said: z.string().max(3000), note: z.string().min(1).max(600), forInstructor: z.string().max(400) });
export type NoteResult = { ok: true; said: string; note: string; forInstructor: string } | { ok: false; why: "health" | "ai" };
export type Said = { text: string } | { audio: string; type: string };

/** The recording goes to the AI and nowhere else. It is never written to a disk or a table. */
export async function writeNote(said: Said, visit: string | null, settings?: Settings): Promise<NoteResult> {
  // Words we can read are checked before the AI sees them. A recording can only be checked after.
  if ("text" in said && mentionsHealth(said.text)) return { ok: false, why: "health" };
  const answer = await askAi({ task: "note", system: SYSTEM, parts: [said], schema: Note, visit, settings });
  if (!answer) return { ok: false, why: "ai" };
  if (mentionsHealth(`${answer.said} ${answer.forInstructor}`)) return { ok: false, why: "health" };
  // Typed words are known. For a recording, what the model heard is all we have, and the instructor reads it on the page.
  const words = "text" in said ? said.text : answer.said;
  const note = withoutInventedPraise(words, answer.note);
  if (!note || problemWith(note)) return { ok: false, why: "ai" };
  return { ok: true, said: answer.said, note, forInstructor: withoutInventedPraise(words, answer.forInstructor) };
}
