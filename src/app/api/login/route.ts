import { notSaved, readJson } from "@/lib/api";
import { LoginInput } from "@/lib/forms";
import { tooMany } from "@/lib/limits";
import { logIn } from "@/lib/session";

export async function POST(request: Request) {
  const input = await readJson(request, LoginInput);
  if (!input.ok) return input.response;
  try {
    const stop = await tooMany(request, "login");
    if (stop) return stop;
    const home = await logIn(input.data.email, input.data.password);
    if (home) return Response.json({ home });
    return Response.json({ error: "That email and password do not match. Try again.", field: "password" }, { status: 401 });
  } catch {
    return notSaved();
  }
}
