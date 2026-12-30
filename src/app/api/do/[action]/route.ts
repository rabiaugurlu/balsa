import { ACTIONS } from "@/lib/actions";
import { Refused } from "@/lib/actions/define";
import { notSaved, readJson } from "@/lib/api";
import { currentPerson } from "@/lib/session";

/** One door for everything a logged-in person can do. The role is checked here, before anything is read. */
export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action: name } = await params;
  const action = Object.hasOwn(ACTIONS, name) ? ACTIONS[name] : null;
  if (!action) return Response.json({ error: "Not found." }, { status: 404 });
  try {
    const person = await currentPerson();
    if (!person) return Response.json({ error: "Please log in again." }, { status: 401 });
    if (!action.who.includes(person.role)) return Response.json({ error: "Your account can’t do this." }, { status: 403 });
    const input = await readJson(request, action.input, action.maxBytes);
    if (!input.ok) return input.response;
    return Response.json(await action.run(input.data as never, person));
  } catch (error) {
    if (error instanceof Refused) return Response.json({ error: error.message }, { status: 409 });
    console.error("action_failed", name, error instanceof Error ? error.message : "unknown");
    return notSaved();
  }
}
