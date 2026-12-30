import "server-only";
import { z } from "zod";
import { INSTRUCTORS } from "@/data/studio";
import { aiIsConnected } from "../ai/ask";
import { writeNote } from "../ai/note";
import { draftReply } from "../ai/reply";
import { call, callOne } from "../db";
import { getSchedule } from "../schedule";
import { action, Refused } from "./define";

const STAFF = ["owner", "instructor"] as const;
const first = (name: string) => name.split(" ")[0];
const reply = z.string().trim().min(1, "Write the reply first.").max(1500);

const REFUSED: Record<string, string> = {
  already: "Someone else has just answered this.",
  full: "That class is full now, so nothing was moved and nothing was sent.",
  gone: "That booking no longer exists, so nothing was sent.",
  not_found: "This message no longer exists.",
};

export const deskActions = {
  /** Asked for by a person, one message at a time. Never for a message about health. */
  "draft-reply": action([...STAFF], z.object({ id: z.uuid() }), async ({ id }, person) => {
    const message = (await call("desk_messages", { p_visit: person.visit })).map((m) => m.data).find((m) => m.id === id);
    if (!message || message.category === "health_safety" || message.category === "plan_request") throw new Refused("AI writes no draft for this message.");
    if (!person.ai_on || !aiIsConnected()) throw new Refused("AI is off. Please write the reply yourself.");
    const draft = await draftReply(message, (await getSchedule(person.visit)) ?? [], person.visit);
    if (!draft) throw new Refused("AI could not write a safe draft. Please write the reply yourself.");
    await call("save_draft", { p_visit: person.visit, p_id: id, p_draft: draft });
    return { draft };
  }),
  "answer-message": action([...STAFF], z.object({ id: z.uuid(), reply }), async (data, person) => {
    const { status } = await callOne("answer_message", { p_visit: person.visit, p_id: data.id, p_reply: data.reply, p_who: first(person.name) });
    if (status !== "sent") throw new Refused(REFUSED[status]);
    return {};
  }),
  "pass-message": action([...STAFF], z.object({ id: z.uuid(), to: z.enum(Object.values(INSTRUCTORS).map((i) => first(i.name))) }), async (data, person) => {
    const { passed } = await callOne("pass_message", { p_visit: person.visit, p_id: data.id, p_to: data.to, p_who: first(person.name) });
    if (!passed) throw new Refused(REFUSED.already);
    return {};
  }),
  "report-answer": action([...STAFF], z.object({ id: z.uuid(), topic: z.string().max(60), expected: z.string().trim().min(1, "Write what it should have said.").max(500) }), async (data, person) => {
    const [issue] = await call("report_answer", { p_visit: person.visit, p_message: data.id, p_topic: data.topic, p_expected: data.expected, p_who: first(person.name) });
    if (!issue) throw new Refused("This answer is already reported.");
    return {};
  }),

  "write-note": action(
    [...STAFF],
    z.union([
      z.object({ text: z.string().trim().min(1, "Write a few words first.").max(1500) }),
      z.object({ audio: z.base64(), type: z.string().regex(/^audio\/[\w-]+$/) }),
    ]),
    async (said, person) => {
      if (!person.ai_on || !aiIsConnected()) throw new Refused("AI is off. You can write the note yourself.");
      const result = await writeNote(said, person.visit);
      if (!result.ok) {
        throw new Refused(result.why === "health"
          ? "That mentions someone’s health. AI does not work with it, and nothing was kept. Say it again without the health part."
          : "AI could not write this note. Try again, or write it yourself.");
      }
      return result;
    },
    4_000_000, // about a minute of speech
  ),
  "send-note": action(
    [...STAFF],
    z.object({
      id: z.uuid(),
      draft: z.string().max(600).nullable(),
      text: z.string().trim().min(1, "Write the note first.").max(600),
      forInstructor: z.string().trim().max(400),
      next: z.object({ id: z.int(), date: z.iso.date() }).nullable(),
    }),
    async (data, person) => {
      const { sent } = await callOne("send_note", {
        p_visit: person.visit, p_id: data.id, p_instructor: person.instructor, p_draft: data.draft, p_text: data.text,
        p_for_instructor: data.forInstructor, p_class: data.next?.id ?? null, p_date: data.next?.date ?? null,
      });
      if (!sent) throw new Refused("This note is already sent.");
      return {};
    },
  ),
  "set-ai": action(["owner"], z.object({ on: z.boolean() }), ({ on }, person) => callOne("set_ai", { p_visit: person.visit, p_on: on })),
};
