"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { Results } from "@/lib/db/calls";
import { post } from "@/lib/post";
import { compare, passed, publishProblem, type CheckInfo } from "@/lib/runs";
import { Button } from "../ui/button";

type Props = {
  checks: CheckInfo[];
  /** What is in use now, to compare with. Null when it was never checked. */
  before: Results | null;
  /** A finished run with these settings, if there is one. */
  known?: { id: string; results: Results } | null;
  instructions: string;
  next?: boolean;
  pause: number;
  label: string;
  publish?: { issue: string | null; title: string; label: string };
};

/** Runs the 30 checks one by one and shows what they mean. Publishing opens only when nothing got worse. */
export function CheckRunner({ checks, before, known = null, instructions, next = false, pause, label, publish }: Props) {
  const router = useRouter();
  const [run, setRun] = useState(known);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const stopped = useRef(false);

  async function start() {
    setBusy(true);
    setError("");
    setNote("");
    stopped.current = false;
    const answer = await post<{ id: string }>("/api/do/start-run", { instructions, next });
    if (!answer.ok) {
      setBusy(false);
      return setError(answer.error);
    }
    let results: Results = {};
    setRun({ id: answer.data.id, results });
    for (const check of checks) {
      if (stopped.current) break;
      const done = await post<{ ok: boolean; ms: number; stopped: boolean }>("/api/do/run-check", { run: answer.data.id, check: check.id });
      if (!done.ok) {
        setError(done.error);
        break;
      }
      results = { ...results, [check.id]: { ok: done.data.ok, ms: done.data.ms } };
      setRun({ id: answer.data.id, results });
      if (done.data.stopped) setNote("A health or rule check failed, so AI was turned off. Only plain price and time questions are still answered, from our own lists.");
      if (pause) await new Promise((wait) => setTimeout(wait, pause));
    }
    setBusy(false);
    router.refresh();
  }

  async function goLive() {
    const answer = await post("/api/do/publish", { run: run!.id, issue: publish!.issue, title: publish!.title });
    if (!answer.ok) return setError(answer.error);
    setNote("It is live now.");
    if (publish!.issue) router.replace(`/support?i=${publish!.issue}`); // stay with this issue
    router.refresh();
  }

  const count = run ? Object.keys(run.results).length : 0;
  const finished = count === checks.length;
  const { fixed, broken } = run && before ? compare(before, run.results) : { fixed: [], broken: [] };
  const problem = run && finished && publish ? publishProblem(checks, before, run.results) : null;
  const names = (ids: string[]) => ids.map((id) => checks.find((c) => c.id === id)!.text).join("; ") || "None";

  return (
    <div className="grid justify-items-start gap-5">
      {run && (
        <div aria-live="polite" className="grid w-full gap-5 rounded-28 border border-moss p-6 tablet:grid-cols-[auto_minmax(0,1fr)] tablet:items-center tablet:gap-12">
          <p>
            <span className="font-display text-56 leading-none font-light">{before && finished && publish ? `${passed(before)} to ${passed(run.results)}` : passed(run.results)}</span>
            <span className="block text-muted">{finished ? `of ${checks.length} passed` : `passed, ${count} of ${checks.length} checked`}</span>
          </p>
          {before && finished && publish && (
            <dl className="grid gap-2">
              <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3"><dt className="text-muted">Fixed</dt><dd className="font-[550]">{names(fixed)}</dd></div>
              <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3"><dt className="text-muted">Broken</dt><dd className="font-[550]">{names(broken)}</dd></div>
            </dl>
          )}
          {!finished && <progress value={count} max={checks.length} aria-label="Checks done" className="h-2 w-full accent-moss" />}
        </div>
      )}
      {error && <p role="alert" className="font-[550] text-error">{error}</p>}
      {note && <p role="status" className="font-[550]">{note}</p>}
      <div className="flex flex-wrap items-center gap-4">
        {finished && publish && !problem && !note && <Button onClick={goLive}>{publish.label}</Button>}
        {busy
          ? <Button look="quiet" size="big" onClick={() => { stopped.current = true; }}>Stop</Button>
          : <Button look={finished && !problem ? "quiet" : "main"} size="big" onClick={start}>{finished ? "Check again" : label}</Button>}
        {problem && <span className="text-muted">{problem}</span>}
        {busy && pause > 0 && <span className="text-muted">About three minutes. The free model answers slowly on purpose.</span>}
      </div>
    </div>
  );
}
