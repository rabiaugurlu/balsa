import { z } from "zod";
import { notSaved, readJson } from "@/lib/api";
import { call } from "@/lib/db";
import { logOut } from "@/lib/session";
import { currentVisit, forgetVisit } from "@/lib/visit";

/** Deletes everything this visitor sent: bookings, messages, requests, notes and the login. */
export async function POST(request: Request) {
  const input = await readJson(request, z.object({}));
  if (!input.ok) return input.response;
  try {
    const visit = await currentVisit();
    if (visit) await call("delete_visit", { p_visit: visit });
    await logOut();
    await forgetVisit();
    return Response.json({ deleted: true });
  } catch {
    return notSaved();
  }
}
