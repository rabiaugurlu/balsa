import type { APIRequestContext, Page } from "@playwright/test";
import type { Role } from "@/lib/db/calls";
import { EMAILS } from "../access";

/** Logs in without the form. The cookie then belongs to the page too. */
export async function logIn(from: Page | APIRequestContext, role: Role) {
  const request = "request" in from ? from.request : from;
  const answer = await request.post("/api/login", { data: { email: EMAILS[role], password: "balsa-demo" } });
  if (!answer.ok()) throw new Error(`Login failed: ${answer.status()}`);
}
