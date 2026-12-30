"use client";

import { useState, type FormEvent } from "react";
import { post } from "@/lib/post";
import { Button } from "./ui/button";
import { Field } from "./ui/field";

/** Asks for an email after a message that a person will answer. Without it nobody could write back. */
export function MessageEmail({ id }: { id: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ step: "ask" | "sending" | "saved"; error?: string }>({ step: "ask" });

  async function send(event: FormEvent) {
    event.preventDefault();
    setState({ step: "sending" });
    const answer = await post("/api/message/email", { id, email });
    setState(answer.ok ? { step: "saved" } : { step: "ask", error: answer.error });
  }

  if (state.step === "saved") return <p className="mr-8 rounded-16 bg-sage px-4 py-3">Thank you. The answer comes here, and in a real studio also to {email}.</p>;
  return (
    <form onSubmit={send} noValidate className="grid gap-3 rounded-16 border border-line p-4">
      <Field label="Where can we write back?" name="email" type="email" autoComplete="email" maxLength={120} placeholder="ana@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={state.error} />
      <Button type="submit" look="quiet" disabled={state.step === "sending"}>Save my email</Button>
    </form>
  );
}
