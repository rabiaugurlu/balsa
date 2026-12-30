import type { Metadata } from "next";
import { StaffPage } from "@/components/desk/staff-shell";
import { ResultTable } from "@/components/support/results";
import { Card } from "@/components/ui/card";
import { Facts } from "@/components/ui/facts";
import { Tag } from "@/components/ui/tag";
import { runModel } from "@/lib/actions/support";
import { aiIsConnected, currentSettings } from "@/lib/ai/ask";
import { CHECK_LIST, CHECKS, TOPICS } from "@/lib/checks";
import { sayTime } from "@/lib/clock";
import { call, callOne } from "@/lib/db";
import { wordDiff } from "@/lib/diff";
import { middleTime, passed } from "@/lib/runs";
import { onlyFor } from "@/lib/session";

export const metadata: Metadata = { title: "AI check" };

export default async function AiCheckPage() {
  const person = await onlyFor("owner");
  const live = await currentSettings(person.visit);
  const [[run], issues, { data: numbers }] = await Promise.all([
    call("last_run", { p_model: runModel(live.model), p_instructions: live.instructions }),
    call("support_issues", { p_visit: person.visit }),
    callOne("ai_numbers", { p_visit: person.visit }),
  ]);

  return (
    <StaffPage title="AI check" text="The same 30 checks before every change. These are real results, not examples." tag={!person.ai_on && <Tag tone="bad">AI is off</Tag>}>
      {run ? (
        <section className="grid gap-8 rounded-28 bg-sage p-6 tablet:rounded-36 tablet:p-8 wide:grid-cols-[14rem_minmax(0,1fr)] wide:gap-12">
          <div className="grid content-start gap-6">
            <p><span className="block font-display text-92 leading-none font-light">{passed(run.results)}</span><span className="font-display text-28">of {CHECKS.length} passed</span></p>
            <Facts className="grid gap-4" items={[["Last run", sayTime(run.finished_at!, undefined, true)], ["Checked with", run.model], ["Answer time", `${middleTime(run.results)} s`]]} />
          </div>
          <ResultTable topics={TOPICS} checks={CHECK_LIST} results={run.results} />
        </section>
      ) : (
        <Card className="grid gap-2"><h2 className="text-28">Not checked yet</h2><p className="text-muted">Support runs the 30 checks. The result shows up here.{!aiIsConnected() && " AI is not connected, so for now only the plain rules can be checked."}</p></Card>
      )}

      <section>
        <h2 className="text-32">Answers you reported</h2>
        <ul className="mt-2">
          {issues.map((issue) => (
            <li key={issue.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-line py-4">
              <span className="mr-auto font-display text-24">{issue.question}</span>
              <span className="text-muted">{issue.topic}</span><span className="text-muted">{sayTime(issue.created_at)}</span>
              <Tag tone={issue.status === "live" ? "good" : "hot"}>{issue.status === "live" ? "Fixed" : "With support"}</Tag>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-4">
        <div><h2 className="text-32">What people changed</h2><p className="text-muted">AI writes a draft, a person decides.{numbers.minutes !== null && ` Half of your replies went out within ${numbers.minutes} minutes.`}</p></div>
        {numbers.corrections.map((c) => (
          <Card key={c.title + c.sent} className="grid gap-4 tablet:grid-cols-2 tablet:gap-8">
            <h3 className="text-24 tablet:col-span-2">{c.title}</h3>
            <div><p className="text-small text-muted">AI draft</p><p>{wordDiff(c.draft, c.sent).filter((p) => p.kind !== "new").map((p, i) => (p.kind === "gone" ? <del key={i} className="text-muted">{p.text} </del> : <span key={i}>{p.text} </span>))}</p></div>
            <div><p className="text-small text-muted">Sent</p><p>{wordDiff(c.draft, c.sent).filter((p) => p.kind !== "gone").map((p, i) => (p.kind === "new" ? <ins key={i} className="rounded-8 bg-good px-1 text-on-good no-underline">{p.text}</ins> : <span key={i}> {p.text} </span>))}</p></div>
          </Card>
        ))}
      </section>
    </StaffPage>
  );
}
