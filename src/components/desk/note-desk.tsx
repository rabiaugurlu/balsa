"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Slot } from "@/data/timetable";
import { cx } from "@/lib/cx";
import type { ClassNote } from "@/lib/db/calls";
import { post } from "@/lib/post";
import { INSTRUCTORS } from "@/data/studio";
import { dayNumber, leftText, shortDay, slotName } from "@/lib/timetable";
import { Button } from "../ui/button";
import { LongField } from "../ui/field";
import { CheckIcon, MicIcon, StopIcon } from "../ui/icons";
import { useRecorder } from "./use-recorder";

type Draft = { said: string; note: string; forInstructor: string };
type Props = { note: ClassNote; aiOn: boolean; suggestions: Slot[]; next: { id: string; name: string } | null };

/** Talk or write, check what AI made of it, send. Nothing goes to the student before the last button. */
export function NoteDesk({ note, aiOn, suggestions, next }: Props) {
  const router = useRouter();
  const name = note.person_name.split(" ")[0];
  // Without AI there is nothing to turn into a note, so the page starts at the note itself.
  const [step, setStep] = useState<"talk" | "write" | "working" | "check">(aiOn ? "talk" : "check");
  const [words, setWords] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [spoken, setSpoken] = useState(false);
  const [text, setText] = useState("");
  const [forInstructor, setForInstructor] = useState("");
  const [pick, setPick] = useState(0);
  const [error, setError] = useState("");
  const recorder = useRecorder((sound) => makeNote(sound));
  const slot = suggestions.length > 0 ? suggestions[pick % suggestions.length] : null;

  async function makeNote(said: object) {
    const before = "text" in said ? "write" : "talk";
    setStep("working");
    setError("");
    const answer = await post<Draft>("/api/do/write-note", said);
    if (!answer.ok) {
      setError(answer.error);
      return setStep(before);
    }
    setSpoken(before === "talk");
    setDraft(answer.data);
    setText(answer.data.note);
    setForInstructor(answer.data.forInstructor);
    setStep("check");
  }

  async function send() {
    setError("");
    const answer = await post("/api/do/send-note", { id: note.id, draft: draft?.note ?? null, text, forInstructor, next: slot && { id: slot.id, date: slot.date } });
    if (!answer.ok) return setError(answer.error);
    router.replace(`/desk/after-class?n=${note.id}`); // stay with this person
    router.refresh();
  }

  return (
    <article className="grid grid-cols-1 content-start gap-6 px-5 py-8 tablet:px-12 desktop:max-w-[52rem]">
      <Link href="/desk/after-class" className="justify-self-start font-[550] underline desktop:hidden">Everyone in this class</Link>
      {note.sent ? (
        <>
          <span className="grid size-16 place-items-center rounded-full bg-sage"><CheckIcon /></span>
          <header className="grid gap-1"><h2 className="text-32">Sent to {name}</h2><p className="text-muted">{name} sees it under My classes, with a button to book.</p></header>
          <p className="rounded-28 border border-line p-6">{note.sent}</p>
          {note.for_instructor && <p>For the next instructor: {note.for_instructor}</p>}
          {next && <Link href={`/desk/after-class?n=${next.id}`} className="justify-self-start font-[550] underline">Next: {next.name}</Link>}
        </>
      ) : (
        <>
          <header className="grid gap-1"><h2 className="text-32">{note.person_name}</h2><p className="text-muted">{note.info}</p></header>

          {(step === "talk" || step === "working") && (
            <section className="grid justify-items-center gap-4 rounded-36 bg-sage p-8 text-center tablet:p-12">
              <h3 className="text-40">How did it go?</h3>
              <p className="max-w-[24em]">Talk for about 20 seconds: what went well, what comes next.</p>
              <button
                type="button"
                disabled={step === "working"}
                onClick={recorder.seconds === null ? recorder.start : recorder.stop}
                aria-label={recorder.seconds === null ? "Start talking" : "Stop and write the note"}
                className={cx("grid size-24 place-items-center rounded-full bg-action text-on-action hover:bg-action-hover", recorder.seconds !== null && "outline-4 outline-offset-4 outline-action")}
              >
                {recorder.seconds === null ? <MicIcon /> : <StopIcon />}
              </button>
              <p role="status" className="font-[550]">{step === "working" ? "Writing the note" : recorder.seconds === null ? "Press and talk" : `Listening, ${recorder.seconds} s. Press to stop`}</p>
            </section>
          )}
          {step === "write" && (
            <section className="grid justify-items-start gap-4">
              <LongField label="What happened in class?" rows={4} maxLength={1500} placeholder={`${name}’s balance is much better. Next time one more spring.`} value={words} onChange={(e) => setWords(e.target.value)} className="w-full" />
              <Button onClick={() => makeNote({ text: words })}>Make a note of it</Button>
            </section>
          )}
          {step === "check" && (
            <section className="grid gap-6">
              <LongField label={`Your note to ${name}`} rows={4} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} hint={draft ? `Written by AI from what you ${spoken ? "said" : "wrote"}. Change anything before it goes out.` : undefined} />
              {slot && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-28 border border-moss p-6">
                  <div><h3 className="text-24">Next class</h3><p className="font-[550]">{shortDay(slot.date)} {dayNumber(slot.date)}, {slot.time}, {slotName(slot)}</p><p className="text-muted">With {INSTRUCTORS[slot.instructor].name}, {leftText(slot)}</p></div>
                  <Button look="quiet" onClick={() => setPick(pick + 1)}>Another one</Button>
                </div>
              )}
              <LongField label="For the next instructor (optional)" rows={2} maxLength={400} value={forInstructor} onChange={(e) => setForInstructor(e.target.value)} hint="Only instructors see this." />
              {draft && <details><summary className="cursor-pointer font-[550] underline">{spoken ? "What you said" : "What you wrote"}</summary><p className="mt-2 text-muted">{draft.said}</p></details>}
              <div className="flex flex-wrap gap-3">
                <Button onClick={send}>Send to {name}</Button>
                {draft && <Button look="quiet" size="big" onClick={() => { setDraft(null); setStep("talk"); }}>Start again</Button>}
              </div>
              {draft && spoken && <p className="text-small text-muted">The recording is already gone. We never keep it.</p>}
            </section>
          )}

          {recorder.blocked && <p role="alert" className="font-[550] text-error">We can’t hear you. Allow the microphone in your browser, or write it instead.</p>}
          {error && <p role="alert" className="font-[550] text-error">{error}</p>}
          {step === "talk" && recorder.seconds === null && <Button look="text" className="justify-self-start" onClick={() => setStep("write")}>Write it instead</Button>}
          {step === "write" && <Button look="text" className="justify-self-start" onClick={() => setStep("talk")}>Talk instead</Button>}
          {!aiOn && <p className="text-muted">AI is off, so you write the note yourself.</p>}
          {aiOn && step !== "check" && <p className="text-small text-muted">Leave out health details. AI does not work with them.</p>}
        </>
      )}
    </article>
  );
}
