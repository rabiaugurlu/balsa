import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { call, callOne } from "./db";
import type { Calls, Role } from "./db/calls";
import { hashPassword, passwordFits } from "./passwords";
import { currentVisit, openVisit, SAFE_COOKIE } from "./visit";

/*
  Login without a library, on purpose small: a random token in the browser, its hash in the database.
  A real studio that sends email would use Supabase Auth instead. Only this file would change.
*/

const COOKIE = "balsa_session";
/** For the look of the header only: a first name and where the menu leads. It gives no rights. */
const WHO_COOKIE = "balsa_who";

export type Person = Calls["read_session"]["row"];

export const HOME: Record<Role, string> = { member: "/my-classes", instructor: "/desk", owner: "/desk", support: "/support" };

const hashToken = (token: string) => createHash("sha256").update(token).digest("base64url");

/** Gives back where to go, or null. It never says whether the email or the password was wrong. */
export async function logIn(email: string, password: string): Promise<string | null> {
  const [found] = await call("find_login", { p_email: email, p_visit: await currentVisit() });
  if (!(await passwordFits(password, found?.password_hash)) || !found) return null;
  return startSession(found.id);
}

/** Makes a member account in this visitor's copy and logs them in. Null when the email already has an account. */
export async function signUp(name: string, email: string, password: string): Promise<string | null> {
  const visit = await openVisit();
  const [made] = await call("create_account", { p_visit: visit, p_name: name, p_email: email, p_password_hash: await hashPassword(password) });
  return made ? startSession(made.id, visit) : null;
}

async function startSession(personId: string, visit?: string): Promise<string> {
  await logOut(); // a new login always gets a new token
  visit ??= await openVisit();
  await callOne("fill_visit", { p_visit: visit });
  const token = randomBytes(32).toString("base64url");
  await callOne("start_session", { p_token_hash: hashToken(token), p_person: personId, p_visit: visit });
  const jar = await cookies();
  const oneDay = { maxAge: 24 * 3600 };
  jar.set(COOKIE, token, { ...SAFE_COOKIE, ...oneDay });
  const person = await callOne("read_session", { p_token_hash: hashToken(token) });
  await showWho(person.role, person.name);
  return HOME[person.role];
}

async function showWho(role: Role, name: string) {
  (await cookies()).set(WHO_COOKIE, `${role}.${name.split(" ")[0].slice(0, 20)}`, { ...SAFE_COOKIE, maxAge: 24 * 3600, httpOnly: false });
}

/** False for a demo person, whose account is shared by everyone. */
export async function changeName(person: Person, name: string): Promise<boolean> {
  const { changed } = await callOne("change_name", { p_visit: person.visit, p_person: person.id, p_name: name });
  if (changed) await showWho(person.role, name);
  return changed;
}

export async function changePassword(person: Person, current: string, next: string): Promise<"changed" | "wrong" | "shared"> {
  if (!person.own) return "shared";
  const [found] = await call("find_login", { p_email: person.email, p_visit: person.visit });
  if (!(await passwordFits(current, found?.password_hash))) return "wrong";
  const token = (await cookies()).get(COOKIE)?.value ?? "";
  await callOne("change_password", { p_visit: person.visit, p_person: person.id, p_password_hash: await hashPassword(next), p_keep_token_hash: hashToken(token) });
  return "changed";
}

export async function logOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await call("end_session", { p_token_hash: hashToken(token) });
  jar.delete(COOKIE);
  jar.delete(WHO_COOKIE);
}

/** Who is asking? Read from the database every time, so a logged-out token stops working at once. */
export const currentPerson = cache(async (): Promise<Person | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return (await call("read_session", { p_token_hash: hashToken(token) }))[0] ?? null;
});

/** The header believes a small cookie. When the login behind it is gone, this removes the cookie. */
export async function stillHere(): Promise<boolean> {
  if (await currentPerson()) return true;
  await logOut();
  return false;
}

/** For pages. Nobody: to the login. The wrong role: the page does not exist for them. */
export async function onlyFor(...roles: Role[]): Promise<Person> {
  const person = await currentPerson();
  if (!person) redirect("/login");
  if (!roles.includes(person.role)) notFound();
  return person;
}
