import { getSchedule } from "@/lib/schedule";

/**
 * vercel.json calls this three times a day. The free database goes to sleep after a quiet week,
 * and a visitor would then find a schedule without classes. It reads what the Schedule page
 * shows to everyone, so it needs no key and tells nobody anything new.
 */
export async function GET() {
  const slots = await getSchedule();
  return slots ? Response.json({ classes: slots.length }) : Response.json({ error: "The database does not answer." }, { status: 503 });
}
