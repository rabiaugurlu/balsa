"use client";

import { useState, type FormEvent } from "react";
import { post } from "@/lib/post";
import { AccountFields, nobody } from "./account-fields";
import { Button } from "./ui/button";

/** Makes an account without booking anything. */
export function AccountForm() {
  const [person, setPerson] = useState(nobody);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<{ error: string; field?: string } | null>(null);

  async function send(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setProblem(null);
    const answer = await post<{ home: string }>("/api/account", person);
    if (answer.ok) return location.assign(answer.data.home); // a full load, so every part of the page knows
    setSending(false);
    setProblem(answer);
  }

  return (
    <form onSubmit={send} noValidate className="grid max-w-[34rem] gap-5">
      <AccountFields person={person} setPerson={setPerson} on={(field) => (problem?.field === field ? problem.error : undefined)} />
      {problem && !problem.field && <p role="alert" className="font-[550] text-error">{problem.error}</p>}
      <Button type="submit" disabled={sending}>{sending ? "One moment" : "Create my account"}</Button>
    </form>
  );
}
