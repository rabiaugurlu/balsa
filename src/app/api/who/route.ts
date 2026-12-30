import { stillHere } from "@/lib/session";

/** Is the login behind the header still valid? Asked once per page load, and only by someone who looks logged in. */
export async function GET() {
  try {
    return Response.json({ here: await stillHere() });
  } catch {
    return Response.json({ here: true }); // the database is down, which is not the same as logged out
  }
}
