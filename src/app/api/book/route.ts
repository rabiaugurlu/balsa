import { notSaved, readJson } from "@/lib/api";
import { callOne } from "@/lib/db";
import { BookingInput } from "@/lib/forms";
import { tooMany } from "@/lib/limits";
import { memberIn, memberOrNew } from "@/lib/member";
import { openVisit } from "@/lib/visit";

export async function POST(request: Request) {
  const member = await memberIn();
  const input = await readJson(request, BookingInput, undefined, member);
  if (!input.ok) return input.response;
  const { classId, date, note, waitlist } = input.data;

  try {
    const stop = await tooMany(request, "booking");
    if (stop) return stop;
    const who = await memberOrNew(request, member, input.data);
    if (who instanceof Response) return who;
    const visit = await openVisit();
    // The database decides, not this file: only it can see everyone who is booking right now.
    return Response.json(await callOne("book_class", {
      p_visit: visit, p_class: classId, p_date: date, p_name: who.name, p_email: who.email, p_note: note, p_waitlist: waitlist, p_member: who.email.toLowerCase(),
    }));
  } catch {
    return notSaved();
  }
}
