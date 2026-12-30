"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { post } from "@/lib/post";
import { Button } from "./ui/button";
import { Field } from "./ui/field";

const DEMO_PASSWORD = "balsa-demo";
/** Open to everyone on purpose: this is a demo, and each visitor gets a private copy of the studio. */
const DEMO = [
  { email: "ana@example.com", name: "Ana, a member", sees: "Her classes, plan and notes" },
  { email: "maya@balsa.example", name: "Maya, the owner", sees: "Messages, today, AI check, settings" },
  { email: "lena@balsa.example", name: "Lena, an instructor", sees: "Messages, today, her own students" },
  { email: "rabia@balsa.example", name: "Rabia, support", sees: "Fixes and tests the AI, no personal data" },
];

/** `next` is where a member goes after logging in, when they came from a class or a plan. */
export function LoginForm({ next, children }: { next?: string; children: ReactNode }) {
  const [person, setPerson] = useState({ email: "", password: "" });
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<{ error: string; field?: string } | null>(null);

  async function logIn(as: typeof person) {
    setSending(true);
    setProblem(null);
    const answer = await post<{ home: string }>("/api/login", as);
    if (answer.ok) return location.assign(answer.data.home === "/my-classes" && next ? next : answer.data.home); // a full load, so every part of the page knows
    setSending(false);
    setProblem(answer);
  }

  const on = (field: string) => (problem?.field === field ? problem.error : undefined);
  return (
    <>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); logIn(person); }} noValidate className="grid max-w-[34rem] gap-5">
        <Field label="Email" type="email" name="email" autoComplete="username" maxLength={120} value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} error={on("email")} />
        <Field label="Password" type="password" name="password" autoComplete="current-password" maxLength={200} value={person.password} onChange={(e) => setPerson({ ...person, password: e.target.value })} error={on("password")} />
        {problem && !on("email") && !on("password") && <p role="alert" className="font-[550] text-error">{problem.error}</p>}
        <Button type="submit" disabled={sending}>{sending ? "One moment" : "Log in"}</Button>
      </form>
      {children}
      <section aria-labelledby="demo-title" className="grid max-w-[34rem] gap-3 rounded-28 bg-sage p-5">
        <div className="grid gap-1"><h2 id="demo-title" className="text-24 font-[480]">Here to see the project?</h2><p>Look around as one of these four, no password needed. A real studio would not have this box.</p></div>
        <ul className="grid gap-2">
          {DEMO.map((d) => (
            <li key={d.email}>
              <button type="button" disabled={sending} onClick={() => logIn({ email: d.email, password: DEMO_PASSWORD })} className="grid w-full rounded-16 border border-transparent bg-card px-4 py-3 text-left leading-snug hover:border-moss">
                <span className="font-[550]">{d.name}</span>
                <span className="text-small text-muted">{d.sees}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="text-small text-muted">You get your own copy of the studio. Nobody else sees what you do, and it is deleted after a week.</p>
      </section>
    </>
  );
}
