import type { Metadata } from "next";
import Link from "next/link";
import { ListAndItem } from "@/components/desk/staff-shell";
import { CheckRunner } from "@/components/support/check-runner";
import { FixForm } from "@/components/support/fix-form";
import { Tag } from "@/components/ui/tag";
import { CHECK_LIST } from "@/lib/checks";
import { sayTime } from "@/lib/clock";
import { cx } from "@/lib/cx";
import { call } from "@/lib/db";
import { onlyFor } from "@/lib/session";
import { supportState } from "@/lib/support";

export const metadata: Metadata = { title: "Issues" };

export default async function IssuesPage({ searchParams }: { searchParams: Promise<{ i?: string }> }) {
  const person = await onlyFor("support");
  const [{ i }, issues, { live, liveRun, pause, connected }] = await Promise.all([searchParams, call("support_issues", { p_visit: person.visit }), supportState(person)]);
  const open = issues.find((x) => x.id === i);
  const shown = open ?? issues[0];

  return (
    <ListAndItem
      open={Boolean(open)}
      list={
        <>
          <div className="grid gap-2 px-5 pt-8 pb-5"><h1 className="text-40">Issues</h1><p className="text-muted">Wrong answers the studio reported</p></div>
          <ul>
            {issues.map((x) => (
              <li key={x.id}>
                <Link href={`/support?i=${x.id}`} aria-current={x.id === shown?.id ? "true" : undefined} className={cx("grid gap-2 border-t border-line p-5", x.id === shown?.id ? "desktop:bg-sage" : "hover:bg-page")}>
                  <span className="flex justify-between gap-4"><strong className="font-[550]">{x.topic}</strong><span className="text-small text-muted">{sayTime(x.created_at)}</span></span>
                  <span className="text-small wrap-anywhere">{x.question}</span>
                  <Tag tone={x.status === "live" ? "good" : "hot"}>{x.status === "live" ? "Live" : "Open"}</Tag>
                </Link>
              </li>
            ))}
          </ul>
        </>
      }
      item={shown && (
        <article className="grid grid-cols-1 content-start gap-6 px-5 py-8 tablet:px-12 desktop:max-w-[52rem]">
          <Link href="/support" className="justify-self-start font-[550] underline desktop:hidden">All issues</Link>
          <header className="grid gap-1"><h2 className="text-32 wrap-anywhere">{shown.question}</h2><p className="text-muted">Reported by {shown.reported_by}, {sayTime(shown.created_at)}</p></header>
          <dl className="grid gap-x-12 gap-y-4 rounded-28 bg-sage p-6 tablet:grid-cols-2">
            <div><dt className="font-display text-24">Answer given</dt><dd className="wrap-anywhere">{shown.answer}</dd></div>
            <div><dt className="font-display text-24">Expected</dt><dd className="wrap-anywhere">{shown.expected}</dd></div>
          </dl>
          {!connected && <p className="text-muted">AI is not connected. The checks below run on the plain rules alone, so an instruction changes nothing yet.</p>}
          {!liveRun ? (
            <section className="grid gap-4">
              <h3 className="text-28">First, check what is live now</h3>
              <p className="text-muted">A fix is only a fix when nothing else gets worse, so we need the result from before.</p>
              <CheckRunner checks={CHECK_LIST} before={null} instructions={live.instructions} pause={pause} label="Run the 30 checks" />
            </section>
          ) : shown.status === "live" ? (
            <p>This fix is live. You can take it back under History.</p>
          ) : (
            <FixForm key={shown.id} issue={shown} live={live.instructions} before={liveRun.results} checks={CHECK_LIST} pause={pause} />
          )}
        </article>
      )}
    />
  );
}
