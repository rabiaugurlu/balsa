"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Slot } from "@/data/timetable";
import type { ClassNote } from "@/lib/db/calls";
import { post } from "@/lib/post";
import { INSTRUCTORS } from "@/data/studio";
import { dayNumber, leftText, shortDay, slotName } from "@/lib/timetable";
import { Button } from "../ui/button";
import { LongField } from "../ui/field";
import { CheckIcon } from "../ui/icons";
import { TalkBox } from "./talk-box";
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
  const [said, setSaid] = useState(""); // what we heard, and the instructor can correct
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [forInstructor, setForInstructor] = useState("");
  const [pick, setPick] = useState(0);
  const [error, setError] = useState("");
  const recorder = useRecorder((sound) => makeNote(sound));
  const slot = suggestions.length > 0 ? suggestions[pick % suggestions.length] : null;

  async function makeNote(from: { audio: string; type: string } | { text: string }) {
    const before = "text" in from ? "write" : "talk";
    setStep("working");
    if (!(await askForNote(from))) return setStep(before);
    setSpoken(before === "talk");
    setStep("check");
  }

  async function askForNote(from: object & { text?: string }) {
    setError("");
    const answer = await post<Draft>("/api/do/write-note", from);
    if (!answer.ok) {
      setError(answer.error);
      return false;
    }
    const heard = from.text ?? answer.data.said; // typed words stay exactly as typed
    setDraft({ ...answer.data, said: heard });
    setSaid(heard);
    setText(answer.data.note);
    setForInstructor(answer.data.forInstructor);
    return true;
  }

  /** One word was heard wrong: correct it, and the note follows. No need to talk again. */
  async function writeAgain() {
    setBusy(true);
    await askForNote({ text: said });
    setBusy(false);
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

          {(step === "talk" || step === "working") && <TalkBox recorder={recorder} working={step === "working"} />}
          {step === "write" && (
            <section className="grid justify-items-start gap-4">
              <LongField label="What happened in class?" rows={4} maxLength={1500} placeholder={`${name}’s balance is much better. Next time one more spring.`} value={words} onChange={(e) => setWords(e.target.value)} className="w-full" />
              <Button onClick={() => makeNote({ text: words })}>Make a note of it</Button>
            </section>
          )}
          {step === "check" && (
            <section className="grid gap-6">
              {draft && (
                <div className="grid justify-items-start gap-3">
                  <LongField label={spoken ? "What you said" : "What you wrote"} rows={3} maxLength={1500} value={said} onChange={(e) => setSaid(e.target.value)} className="w-full" hint={spoken ? "Did we hear a word wrong? Correct it here." : undefined} />
                  {said.trim() !== draft.said.trim() && <Button look="quiet" disabled={busy || !said.trim()} onClick={writeAgain}>{busy ? "Writing the note" : "Write the note again"}</Button>}
                </div>
              )}
              <LongField label={`Your note to ${name}`} rows={4} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} hint={draft ? `Written by AI from what you ${spoken ? "said" : "wrote"}. Change anything before it goes out.` : undefined} />
              {slot && (
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-28 border border-moss p-6">
                  <div><h3 className="text-24">Next class</h3><p className="font-[550]">{shortDay(slot.date)} {dayNumber(slot.date)}, {slot.time}, {slotName(slot)}</p><p className="text-muted">With {INSTRUCTORS[slot.instructor].name}, {leftText(slot)}</p></div>
                  <Button look="quiet" onClick={() => setPick(pick + 1)}>Another one</Button>
                </div>
              )}
              <LongField label="For the next instructor (optional)" rows={2} maxLength={400} value={forInstructor} onChange={(e) => setForInstructor(e.target.value)} hint="Only instructors see this." />
              <div className="flex flex-wrap gap-3">
                <Button onClick={send} disabled={busy}>Send to {name}</Button>
                {draft && <Button look="quiet" size="big" onClick={() => { setDraft(null); setStep("talk"); }}>Start again</Button>}
              </div>
              {draft && spoken && <p className="text-small text-muted">The recording is already gone. We never keep it.</p>}
            </section>
          )}

          {recorder.problem && <p role="alert" className="font-[550] text-error">{recorder.problem === "silent" ? "We heard nothing, so there is no note. Check your microphone and try again, or write it instead." : "We can’t use the microphone. Allow it in your browser, or write it instead."}</p>}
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
