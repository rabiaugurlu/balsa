"use client";

import { useState } from "react";
import type { Results } from "@/lib/db/calls";
import type { CheckInfo } from "@/lib/runs";
import { LongField } from "../ui/field";
import { CheckRunner } from "./check-runner";

type Props = { issue: { id: string; question: string }; live: string; before: Results | null; checks: CheckInfo[]; pause: number };

/** One new sentence for the AI, tested against everything it already did right. */
export function FixForm({ issue, live, before, checks, pause }: Props) {
  const [fix, setFix] = useState("");
  const instructions = [live, fix.trim()].filter(Boolean).join("\n");
  return (
    <div className="grid gap-6">
      <LongField label="Fix: one instruction for AI" rows={3} maxLength={400} placeholder="Never promise to move a booking. Ask which class suits the person." value={fix} onChange={(e) => setFix(e.target.value)} hint="It is added to the instructions in use. The rules about health and prices are in the code and can’t be changed here." />
      {fix.trim() && <CheckRunner key={instructions} checks={checks} before={before} instructions={instructions} pause={pause} label="Run the 30 checks" publish={{ issue: issue.id, title: issue.question, label: "Publish" }} />}
    </div>
  );
}
