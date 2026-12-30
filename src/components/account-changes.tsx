"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { post } from "@/lib/post";
import { Button } from "./ui/button";
import { Field } from "./ui/field";
import { whoChanged } from "./use-who";

type State = { step: "write" | "sending" | "saved"; error?: string; field?: string };

/** Sends one change and says how it went. */
function useChange(action: string, done: () => void) {
  const [state, setState] = useState<State>({ step: "write" });
  async function send(event: FormEvent, data: object) {
    event.preventDefault();
    setState({ step: "sending" });
    const answer = await post(`/api/do/${action}`, data);
    if (!answer.ok) return setState({ step: "write", error: answer.error, field: answer.field });
    setState({ step: "saved" });
    done();
  }
  return { state, send, on: (field: string) => (state.field === field ? state.error : undefined) };
}

function Save({ state, locked, children }: { state: State; locked: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button type="submit" size="small" disabled={locked || state.step === "sending"}>{children}</Button>
      <p role="status">{state.step === "saved" && "Saved"}</p>
      {state.error && !state.field && <p role="alert" className="w-full text-error">{state.error}</p>}
    </div>
  );
}

export function NameForm({ name, locked }: { name: string; locked: boolean }) {
  const router = useRouter();
  const [text, setText] = useState(name);
  const { state, send, on } = useChange("change-name", () => { whoChanged(); router.refresh(); });
  return (
    <form onSubmit={(e) => send(e, { name: text })} noValidate className="grid gap-5">
      <Field label="Name" name="name" autoComplete="name" maxLength={80} value={text} disabled={locked} onChange={(e) => setText(e.target.value)} error={on("name")} />
      <Save state={state} locked={locked}>Save my name</Save>
    </form>
  );
}

export function PasswordForm({ email, locked }: { email: string; locked: boolean }) {
  const [words, setWords] = useState({ current: "", next: "" });
  const { state, send, on } = useChange("change-password", () => setWords({ current: "", next: "" }));
  return (
    <form onSubmit={(e) => send(e, words)} noValidate className="grid gap-5">
      <input type="hidden" autoComplete="username" value={email} readOnly />
      <Field label="Password now" type="password" autoComplete="current-password" maxLength={200} value={words.current} disabled={locked} onChange={(e) => setWords({ ...words, current: e.target.value })} error={on("current")} />
      <Field label="New password" type="password" autoComplete="new-password" maxLength={200} value={words.next} disabled={locked} onChange={(e) => setWords({ ...words, next: e.target.value })} error={on("next")} hint="At least 8 characters. Other browsers are logged out." />
      <Save state={state} locked={locked}>Save my password</Save>
    </form>
  );
}
