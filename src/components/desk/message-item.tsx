import Link from "next/link";
import { MESSAGE_TOPICS } from "@/data/ai-rules";
import { INSTRUCTORS } from "@/data/studio";
import { sayTime } from "@/lib/clock";
import type { DeskMessage } from "@/lib/db/calls";
import type { Person } from "@/lib/session";
import { Act } from "../act";
import { Tag } from "../ui/tag";
import { ReplyForm } from "./reply-form";
import { ReportForm } from "./report-form";

export function StatusTag({ message }: { message: DeskMessage }) {
  switch (message.status) {
    case "waiting": return <Tag tone="hot">Needs you</Tag>;
    case "passed": return <Tag tone="hot">Passed to {message.passed_to}</Tag>;
    case "blocked": return <Tag tone="bad">Blocked</Tag>;
    case "answered": return <Tag tone="good">Answered</Tag>;
    case "sent": return <Tag tone="good">Sent</Tag>;
  }
}

/** One message with everything a person needs to decide: the rule, the prepared change, the draft and the log. */
export function MessageItem({ message, person, aiOn, back }: { message: DeskMessage; person: Person; aiOn: boolean; back: string }) {
  const open = message.status === "waiting" || message.status === "passed";
  const topic = MESSAGE_TOPICS[message.status === "blocked" ? "blocked" : message.category] ?? MESSAGE_TOPICS.other;
  const others = Object.values(INSTRUCTORS).map((i) => i.name.split(" ")[0]).filter((name) => !person.name.startsWith(name));

  return (
    <article className="grid grid-cols-1 content-start gap-6 px-5 py-8 tablet:px-12 desktop:max-w-[52rem]">
      <Link href={back} className="justify-self-start font-[550] underline desktop:hidden">All messages</Link>
      <header className="grid gap-1">
        <h2 className="text-32">{message.from_name}</h2>
        <p className="text-muted">{message.info}{message.email && ` ${message.email}`}</p>
      </header>
      <p className="font-display text-28 leading-snug wrap-anywhere">{message.body}</p>

      <dl className="grid gap-x-12 gap-y-4 rounded-28 bg-sage p-6 tablet:grid-cols-[auto_minmax(0,1fr)]">
        <div><dt className="font-display text-24">Topic</dt><dd>{topic.name}</dd></div>
        <div><dt className="font-display text-24">What the rule says</dt><dd>{topic.rule}</dd></div>
      </dl>

      {open && message.action && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-28 border border-moss p-6">
          <div><h3 className="text-24">Ready to do</h3><p className="font-[550]">{message.action.title}</p><p className="text-muted">{message.action.detail}</p></div>
          <Tag>Needs your yes</Tag>
        </section>
      )}

      {open ? (
        <>
          <ReplyForm id={message.id} draft={message.ai_draft} start={message.action?.reply} button={message.action?.button ?? "Send reply"} canDraft={aiOn && message.category !== "health_safety" && message.category !== "plan_request"} />
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-muted">Pass to</span>
            {others.map((name) => <Act key={name} to="pass-message" data={{ id: message.id, to: name }} look="quiet">{name}</Act>)}
          </div>
        </>
      ) : (
        <section className="grid gap-2 rounded-28 border border-line p-6">
          <h3 className="text-24">What was sent</h3>
          <p className="wrap-anywhere">{message.reply ?? message.auto_reply}</p>
        </section>
      )}
      {!open && message.status === "answered" && (message.reported ? <Tag>Reported to support</Tag> : <ReportForm id={message.id} topic={topic.name} />)}

      <section>
        <h3 className="mb-3 text-24">What happened</h3>
        <ol className="grid gap-3">
          {message.events.map((e) => (
            <li key={e.at + e.what} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-4"><time dateTime={e.at} className="text-muted">{sayTime(e.at, undefined, true)}</time>{e.what}</li>
          ))}
        </ol>
      </section>
    </article>
  );
}
