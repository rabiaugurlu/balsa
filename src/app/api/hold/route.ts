import { notSaved, readJson } from "@/lib/api";
import { call, callOne } from "@/lib/db";
import { HoldInput } from "@/lib/forms";
import { tooMany } from "@/lib/limits";
import { currentVisit, openVisit } from "@/lib/visit";

/** Keeps a spot for five minutes. It books nothing: only the person can do that. */
export async function POST(request: Request) {
  const input = await readJson(request, HoldInput);
  if (!input.ok) return input.response;
  try {
    const stop = await tooMany(request, "booking");
    if (stop) return stop;
    return Response.json(await callOne("hold_class", { p_visit: await openVisit(), p_class: input.data.classId, p_date: input.data.date }));
  } catch {
    return notSaved();
  }
}

export async function DELETE() {
  const visit = await currentVisit();
  if (visit) await call("release_hold", { p_visit: visit }).catch(() => {});
  return Response.json({ released: true });
}
