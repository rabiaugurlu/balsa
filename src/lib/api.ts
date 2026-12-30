import type { z } from "zod";

const MAX_BYTES = 8_000;

const refuse = (status: number, error: string, field?: string) => ({ ok: false as const, response: Response.json({ error, field }, { status }) });

/**
 * The front door of every address that takes data. Anyone can call these, not only our pages,
 * so nothing goes further until its kind, size and shape are right.
 * `known` is what we already know for sure, such as who is logged in. It replaces what was sent.
 */
export async function readJson<T extends z.ZodType>(request: Request, schema: T, maxBytes = MAX_BYTES, known: object | null = null) {
  // Another website can't send this kind of request with a plain form.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return refuse(415, "Please send JSON.");
  const raw = await request.text();
  if (raw.length > maxBytes) return refuse(413, "That is too long.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return refuse(400, "That is not valid JSON.");
  }
  const input = schema.safeParse(known && body && typeof body === "object" ? { ...body, ...known } : body);
  if (!input.success) {
    const [first] = input.error.issues;
    return refuse(400, first.message, String(first.path[0] ?? ""));
  }
  return { ok: true as const, data: input.data as z.infer<T> };
}

/** What a visitor hears when the database doesn't answer. */
export const notSaved = () => Response.json({ error: "We could not save this. Please try again, or call us at (503) 555-0142." }, { status: 503 });
