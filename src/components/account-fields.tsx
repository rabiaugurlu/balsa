"use client";

import Link from "next/link";
import { Field } from "./ui/field";

export type NewPerson = { name: string; email: string; password: string };
type Props = {
  person: NewPerson;
  setPerson: (person: NewPerson) => void;
  /** Gives the error for one field, if there is one. */
  on: (field: string) => string | undefined;
  /** Where to come back to after logging in, for someone who already has an account. */
  next?: string;
};

export const nobody: NewPerson = { name: "", email: "", password: "" };

/** Name, email and password. Booking, asking for a plan and signing up all start with these three. */
export function AccountFields({ person, setPerson, on, next }: Props) {
  const login = next ? `/login?next=${encodeURIComponent(next)}` : "/login";
  return (
    <>
      <p>Already have an account? <Link href={login} className="font-[550] underline">Log in</Link></p>
      <Field label="Your name" name="name" autoComplete="name" maxLength={80} value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} error={on("name")} />
      <Field label="Email" type="email" name="email" autoComplete="username" maxLength={120} value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} error={on("email")} hint="This is a concept project. Please use a made-up name and email." />
      <Field label="Choose a password" type="password" name="password" autoComplete="new-password" maxLength={200} value={person.password} onChange={(e) => setPerson({ ...person, password: e.target.value })} error={on("password")} hint="At least 8 characters, and not one you use anywhere else." />
    </>
  );
}
