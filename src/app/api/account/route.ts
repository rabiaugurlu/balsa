import { notSaved, readJson } from "@/lib/api";
import { AccountInput } from "@/lib/forms";
import { tooMany } from "@/lib/limits";
import { signUp } from "@/lib/session";

export async function POST(request: Request) {
  const input = await readJson(request, AccountInput);
  if (!input.ok) return input.response;
  try {
    const stop = await tooMany(request, "account");
    if (stop) return stop;
    const home = await signUp(input.data.name, input.data.email, input.data.password);
    if (home) return Response.json({ home });
    return Response.json({ error: "This email already has an account. Log in instead.", field: "email" }, { status: 409 });
  } catch {
    return notSaved();
  }
}
