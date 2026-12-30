"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LongField } from "@/components/ui/field";
import { post } from "@/lib/post";
import type { Decision } from "@/lib/lead/schema";

/** The decision only comes back while developing. A visitor's browser never gets it. */
type Result = { reply: string; decision?: Decision };

const EXAMPLE = "Hi, I have a herniated disc. Can I join the reformer class, and how much is it?";

export function MessageDesk() {
  const [message, setMessage] = useState(EXAMPLE);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function send(event: FormEvent) {
    event.preventDefault();
    setSending(true);
    setError("");
    setResult(null);
    const answer = await post<Result>("/api/message", { message });
    setSending(false);
    if (answer.ok) setResult(answer.data);
    else setError(answer.error);
  }

  const decision = result?.decision;
  const facts: [string, string][] = decision
    ? [
        ["Category", decision.category],
        ["Also asks about", decision.subtopics.join(", ") || "nothing else"],
        ["Priority", decision.priority],
        ["Goes to a person", decision.needsHuman ? "yes" : "no"],
        ["Why", decision.reasons.join(", ") || "answered from the price list"],
      ]
    : [];

  return (
    <Card className="grid grid-cols-1 gap-8 desktop:grid-cols-2 desktop:gap-16">
      <form onSubmit={send} className="grid content-start justify-items-start gap-5">
        <h3 className="text-32">Message</h3>
        <LongField
          label="Your message"
          hint="This is a demo. Please don't share real personal or health details."
          error={error}
          className="w-full"
          value={message}
          maxLength={1000}
          required
          onChange={(e) => setMessage(e.target.value)}
        />
        <Button type="submit" disabled={sending}>{sending ? "Sending" : "Send message"}</Button>
      </form>

      <div aria-live="polite" className="grid content-start gap-5">
        <h3 className="text-32">Reply</h3>
        {!result && <p className="text-muted">Send the example to see the reply and how the studio receives it.</p>}
        {result && (
          <>
            <p>{result.reply}</p>
            <dl className="border-t border-line text-small">
              {facts.map(([name, value]) => (
                <div key={name} className="flex justify-between gap-4 border-b border-line py-3">
                  <dt className="text-muted">{name}</dt>
                  <dd className="text-right font-[550] wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
    </Card>
  );
}
