import "server-only";
import { tooMany } from "./limits";
import { currentPerson, signUp } from "./session";

type Member = { name: string; email: string };

/** The logged-in member as form fields, or null. What they type never replaces who they are. */
export async function memberIn(): Promise<Member | null> {
  const person = await currentPerson().catch(() => null); // a database that is down is reported by the next call
  return person?.role === "member" ? { name: person.name, email: person.email } : null;
}

const refuse = (status: number, error: string, field: string) => Response.json({ error, field }, { status });

/**
 * The member who is booking or asking for a plan. Someone without a login gets an account in the same step:
 * we send no email, so only an account lets them see and cancel what they book.
 */
export async function memberOrNew(request: Request, member: Member | null, input: Member & { password?: string }): Promise<Member | Response> {
  if (member) return member;
  if (!input.password) return refuse(400, "Choose a password with at least 8 characters.", "password");
  const stop = await tooMany(request, "account");
  if (stop) return stop;
  const made = await signUp(input.name, input.email, input.password);
  return made ? { name: input.name, email: input.email } : refuse(409, "This email already has an account. Log in to use it.", "email");
}
