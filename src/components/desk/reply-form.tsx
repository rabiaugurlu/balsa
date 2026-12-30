"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { post } from "@/lib/post";
import { Button } from "../ui/button";
import { LongField } from "../ui/field";

/** A person writes, or checks what AI wrote. `start` is a standard text of the studio, not of AI. Nothing leaves the studio without this button. */
export function ReplyForm({ id, draft, start = "", button, canDraft }: { id: string; draft: string | null; start?: string; button: string; canDraft: boolean }) {
  const router = useRouter();
  const [text, setText] = useState(draft ?? start);
  const [fromAi, setFromAi] = useState(Boolean(draft));
  const [busy, setBusy] = useState<"" | "draft" | "send">("");
  const [error, setError] = useState("");

  async function run(what: "draft" | "send") {
    setBusy(what);
    setError("");
    const answer = what === "draft" ? await post<{ draft?: string }>("/api/do/draft-reply", { id }) : await post<{ draft?: string }>("/api/do/answer-message", { id, reply: text });
    setBusy("");
    if (!answer.ok) return setError(answer.error);
    if (answer.data.draft) {
      setText(answer.data.draft);
      setFromAi(true);
    } else {
      router.replace(`/desk?m=${id}`); // stay with this message
      router.refresh();
    }
  }

  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); run("send"); }} noValidate className="grid justify-items-start gap-4">
      <LongField label={fromAi ? "Reply, written by AI. Please check it" : "Your reply"} rows={4} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)} error={error} className="w-full" />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy !== ""}>{busy === "send" ? "Sending" : button}</Button>
        {canDraft && !fromAi && <Button look="quiet" size="big" disabled={busy !== ""} onClick={() => run("draft")}>{busy === "draft" ? "Writing" : "Ask AI for a draft"}</Button>}
      </div>
      <p className="text-small text-muted">In this demo the reply is not emailed. If you wrote the message yourself on the website, you find the answer there, under Message us.</p>
    </form>
  );
}
