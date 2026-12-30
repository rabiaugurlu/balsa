import { findWithAi } from "@/lib/ai/find";
import { readJson } from "@/lib/api";
import { FindInput } from "@/lib/forms";
import { tooMany } from "@/lib/limits";
import { getSchedule } from "@/lib/schedule";
import { openVisit } from "@/lib/visit";

/** For sentences the plain rules in the browser can't read. */
export async function POST(request: Request) {
  const input = await readJson(request, FindInput);
  if (!input.ok) return input.response;
  try {
    const stop = await tooMany(request, "find");
    if (stop) return stop;
    const visit = await openVisit();
    return Response.json(await findWithAi(input.data.text, (await getSchedule(visit)) ?? [], visit));
  } catch {
    return Response.json({ type: "unclear" });
  }
}
