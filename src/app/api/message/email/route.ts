import { notSaved, readJson } from "@/lib/api";
import { callOne } from "@/lib/db";
import { MessageEmailInput } from "@/lib/forms";
import { openVisit } from "@/lib/visit";

/** Adds an email to a message that a person will answer. */
export async function POST(request: Request) {
  const input = await readJson(request, MessageEmailInput);
  if (!input.ok) return input.response;
  try {
    const { saved } = await callOne("add_message_email", { p_visit: await openVisit(), p_id: input.data.id, p_email: input.data.email });
    return saved ? Response.json({ saved }) : Response.json({ error: "We already have an email for this message." }, { status: 409 });
  } catch {
    return notSaved();
  }
}
