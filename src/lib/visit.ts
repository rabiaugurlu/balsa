import "server-only";
import { cookies } from "next/headers";
import { callOne } from "./db";

const COOKIE = "balsa_visit";
const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/;

export const SAFE_COOKIE = { httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" && process.env.BALSA_DB !== "local" } as const;

/** This visitor's private copy of the studio, if they have one. */
export async function currentVisit(): Promise<string | null> {
  const id = (await cookies()).get(COOKIE)?.value ?? "";
  return UUID.test(id) ? id : null;
}

/** The same, but starts a copy when there is none. Only for requests that save something. */
export async function openVisit(): Promise<string> {
  const { id } = await callOne("use_visit", { p_visit: await currentVisit() });
  (await cookies()).set(COOKIE, id, { ...SAFE_COOKIE, maxAge: 7 * 24 * 3600 });
  return id;
}

export async function forgetVisit() {
  (await cookies()).delete(COOKIE);
}
