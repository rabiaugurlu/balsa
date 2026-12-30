import "server-only";
import { z } from "zod";
import { mentionsHealth } from "../lead/words";
import { askAi, type Settings } from "./ask";
import { problemWith } from "./guards";

const SYSTEM = `An instructor talks about one student after a yoga or pilates class. Turn it into two short texts.
- said: the instructor's own words, as text
- note: for the student. One to three warm, plain sentences that speak to "you". Say what went well, then what comes next.
- forInstructor: for the next instructor. One or two short facts that help to teach.
Keep strictly to what was said. Add no praise, exercise or fact of your own. No exclamation marks, no "must".`;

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
  if (problemWith(answer.note)) return { ok: false, why: "ai" };
  return { ok: true, ...answer };
}
