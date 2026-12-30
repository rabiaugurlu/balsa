import type { Slot } from "@/data/timetable";
import { decide } from "./policy";
import { buildReply } from "./reply";
import type { Decision } from "./schema";

export type Result = { reply: string; decision: Decision };
/** Asks the AI for a suggestion. `unknown`, because the policy checks it before anything trusts it. */
export type Sorter = (message: string) => Promise<unknown>;

/** message -> AI suggestion -> our policy -> reply */
export async function handleMessage(message: string, sort: Sorter, slots: Slot[] = []): Promise<Result> {
  let suggestion: unknown = null;
  try {
    suggestion = await sort(message);
  } catch (error) {
    // If the AI is down, the visitor still gets an answer and a person still gets the message.
    console.error("sorting_failed", error instanceof Error ? error.message : "unknown");
  }
  const decision = decide(message, suggestion);
  return { reply: buildReply(message, decision, slots), decision };
}
