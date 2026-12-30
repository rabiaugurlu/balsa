import { sortMessage } from "@/lib/ai/sort";
import { notSaved, readJson } from "@/lib/api";
import { call, callOne } from "@/lib/db";
import { handleMessage } from "@/lib/lead/handle-message";
import { MessageInput } from "@/lib/lead/schema";
import { tooMany } from "@/lib/limits";
import { getSchedule } from "@/lib/schedule";
import { memberIn } from "@/lib/member";
import { currentVisit, openVisit } from "@/lib/visit";

export async function POST(request: Request) {
  const input = await readJson(request, MessageInput);
  if (!input.ok) return input.response;
  const { message } = input.data;

  let visit: string;
  try {
    const stop = await tooMany(request, "message");
    if (stop) return stop;
    visit = await openVisit();
  } catch {
    return notSaved(); // "Someone will read it" would be a lie, so we don't say it
  }

  const slots = (await getSchedule(visit)) ?? [];
  const { reply, decision } = await handleMessage(message, (m) => sortMessage(m, visit), slots);
  const member = await memberIn();
  try {
    const { id, email } = await callOne("save_message", {
      p_visit: visit, p_body: message, p_category: decision.category, p_priority: decision.priority,
      p_status: decision.blocked ? "blocked" : decision.needsHuman ? "waiting" : "answered",
      p_reasons: decision.reasons, p_reply: reply, p_name: member?.name ?? null, p_email: member?.email ?? null,
    });
    // The id lets this visitor add an email. It is only needed when a person will answer and we don't know where to.
    const answer = { reply, waiting: decision.needsHuman, id: decision.needsHuman && !email ? id : undefined };
    // How we sort messages is our business. Only a developer's own computer gets the decision.
    return Response.json(process.env.NODE_ENV === "development" ? { ...answer, decision } : answer);
  } catch {
    return notSaved();
  }
}

/** The conversation so far, for the message panel. */
export async function GET() {
  const visit = await currentVisit();
  try {
    return Response.json({ messages: visit ? await call("my_messages", { p_visit: visit, p_member: (await memberIn())?.email ?? null }) : [] });
  } catch {
    return Response.json({ messages: [] });
  }
}
