import "server-only";
import { createHash } from "node:crypto";
import { callOne } from "./db";

/** How often one address may do something. [times, seconds] */
const LIMITS = {
  login: [10, 600],
  account: [5, 600],
  message: [10, 600],
  booking: [20, 600],
  find: [20, 600],
} as const;

/** The address is hashed with the day, so the table never holds an address and yesterday's rows mean nothing today. */
function anonymous(request: Request): string {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  return createHash("sha256").update(`${address} ${new Date().toDateString()}`).digest("base64url").slice(0, 22);
}

export async function tooMany(request: Request, what: keyof typeof LIMITS): Promise<Response | null> {
  const [times, seconds] = LIMITS[what];
  const factor = process.env.BALSA_DB === "local" ? 100 : 1; // the browser tests all come from one address
  const { allowed } = await callOne("take_turn", { p_key: `${what}:${anonymous(request)}`, p_limit: times * factor, p_seconds: seconds });
  return allowed ? null : Response.json({ error: "That is a lot of tries. Please wait ten minutes, or call us at (503) 555-0142." }, { status: 429 });
}
