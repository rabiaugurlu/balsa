"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DEMO, DEMO_PASSWORD } from "@/data/demo";
import { post } from "@/lib/post";

/** Logs in as the demo owner and opens her page. What you do there stays in your own copy of the studio. */
export function TryAsMaya({ to, children }: { to: string; children: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function go() {
    setBusy(true);
    setError("");
    const maya = DEMO.find((d) => d.name.startsWith("Maya"))!;
    const answer = await post("/api/login", { email: maya.email, password: DEMO_PASSWORD });
    if (answer.ok) return location.assign(to);
    setError(answer.error);
    setBusy(false);
  }

  return (
    <div className="grid justify-items-start gap-2">
      <Button look="quiet" size="big" disabled={busy} onClick={go}>{busy ? "Opening" : children}</Button>
      {error && <p role="alert" className="text-small text-error">{error}</p>}
    </div>
  );
}
