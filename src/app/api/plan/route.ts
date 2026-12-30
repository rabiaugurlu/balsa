import { notSaved, readJson } from "@/lib/api";
import { call } from "@/lib/db";
import { PlanInput } from "@/lib/forms";
import { tooMany } from "@/lib/limits";
import { memberIn, memberOrNew } from "@/lib/member";
import { planAction, planTitle } from "@/lib/plans";
import { openVisit } from "@/lib/visit";

/** Asks for a plan. It waits at the Front Desk until a person has the payment. */
export async function POST(request: Request) {
  const member = await memberIn();
  const input = await readJson(request, PlanInput, undefined, member);
  if (!input.ok) return input.response;
  const { plan, classType } = input.data;
  try {
    const stop = await tooMany(request, "booking");
    if (stop) return stop;
    const who = await memberOrNew(request, member, input.data);
    if (who instanceof Response) return who;
    await call("request_plan", {
      p_visit: await openVisit(), p_name: who.name, p_email: who.email, p_by_member: true,
      p_body: `I would like ${planTitle(plan, classType)}.`,
      p_reply: "We have your request. You pay at the desk, and then your classes are ready to use.",
      p_action: planAction(plan, classType, who.name),
    });
    return Response.json({ saved: true });
  } catch {
    return notSaved();
  }
}
