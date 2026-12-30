"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { post } from "@/lib/post";
import { Button } from "../ui/button";
import { LongField } from "../ui/field";

/** Staff say what a wrong answer should have been. Support turns it into a tested fix. */
export function ReportForm({ id, topic }: { id: string; topic: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [expected, setExpected] = useState("");
  const [error, setError] = useState("");

  async function send(event: FormEvent) {
    event.preventDefault();
    const answer = await post("/api/do/report-answer", { id, topic, expected });
    if (answer.ok) router.refresh();
    else setError(answer.error);
  }

  if (!open) return <Button look="text" className="justify-self-start" onClick={() => setOpen(true)}>Report this answer</Button>;
  return (
    <form onSubmit={send} noValidate className="grid justify-items-start gap-4">
      <LongField label="What should it have said?" rows={2} maxLength={500} value={expected} onChange={(e) => setExpected(e.target.value)} error={error} className="w-full" />
      <Button type="submit" size="small">Send to support</Button>
    </form>
  );
}
