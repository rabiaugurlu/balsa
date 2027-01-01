"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { MessageButton } from "@/components/message-drawer";
import { Button, ButtonLink } from "@/components/ui/button";
import { TakeAwayIcon } from "@/components/ui/icons";
import type { Slot } from "@/data/timetable";
import { cx } from "@/lib/cx";
import { post } from "@/lib/post";
import { findClass, pickClasses, suggestDays, understood, without, type FindResult, type Part, type Wish } from "@/lib/find-class";
import { bookingLink, dayNumber, shortDay, slotName } from "@/lib/timetable";

const EXAMPLES = ["After work, something slow", "First time, in the morning", "Stronger, at the weekend"];
/** The home page opens with this one already answered, so you see what it does before you write a word. */
const SHOWN = "Something gentle after work, with my sister";

type Props = {
  slots: Slot[];
  /** "home" is a whole section with an example in it. "schedule" is a box above the list. */
  look: "home" | "schedule";
  onPick?: (slot: Slot) => void;
};

export function FindMyClass({ slots, look, onPick }: Props) {
  const id = useId();
  const answers = useRef<HTMLDivElement>(null);
  const home = look === "home";
  const [text, setText] = useState("");
  const [asked, setAsked] = useState("");
  const [result, setResult] = useState<FindResult | null>(() => example(home, slots));
  const [thinking, setThinking] = useState(false);

  /** The rules in the browser answer at once. Only a sentence they can't read goes to the server and the AI. */
  async function find(words: string) {
    setText(words);
    setAsked(words);
    if (!words.trim()) return setResult(example(home, slots));
    const plain = findClass(words, slots);
    setResult(plain);
    if (plain.type !== "unclear") return;
    setThinking(true);
    const answer = await post<FindResult>("/api/find", { text: words });
    setThinking(false);
    if (answer.ok) setResult(answer.data);
  }

  /** We understood something wrong, or nothing fits: one part goes, and the classes follow. */
  function takeAway(part: Part, from: { wish: Wish; byAi?: boolean }) {
    setResult({ ...pickClasses(slots, without(from.wish, part)), byAi: from.byAi });
    answers.current?.focus({ preventScroll: true }); // the pressed button is gone
  }

  // While you type a day, the examples make room for ways to finish it.
  const suggestions = text === asked ? [] : suggestDays(text);
  const chips = suggestions.length > 0 ? suggestions : EXAMPLES;
  const wish = result && "wish" in result ? result : null;
  const parts = wish ? understood(wish.wish) : [];
  const showing = !asked && result?.type === "found"; // the example of the home page

  const title = (
    <div className="grid content-start gap-3 tablet:gap-4">
      {home ? <h2 className="text-40 tablet:text-56 wide:text-64">Say it in your own words. <br />We find the class.</h2> : <h2 className="text-32 tablet:text-40">Find my class</h2>}
      <p id={`${id}-hint`} className="max-w-[32em]">Tell us when you can come and how you want to feel. You see classes that fit and still have room.</p>
    </div>
  );
  const form = (
    <div className="grid min-w-0 grid-cols-1 content-start gap-4">
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); find(text); }} className="flex gap-2 rounded-full bg-card p-2">
        <input
          aria-label="What are you looking for?"
          aria-describedby={`${id}-hint`}
          placeholder="Saturday morning"
          maxLength={200}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-w-0 flex-1 rounded-full bg-transparent px-4 placeholder:text-muted"
        />
        <Button type="submit" size="small">Find</Button>
      </form>
      <div role="group" aria-label={chips === EXAMPLES ? "Examples" : "Did you mean"} className="flex flex-wrap gap-2">
        {chips.map((e) => (
          <button key={e} type="button" onClick={() => find(e)} className={cx("min-h-tap rounded-full px-4 text-small", e === asked ? "bg-selected text-on-selected" : "bg-card")}>{e}</button>
        ))}
      </div>
    </div>
  );
  const answer = (
    <div ref={answers} tabIndex={-1} aria-live="polite" className="outline-none grid min-w-0 grid-cols-1 content-start gap-5">
      {showing && <p className="font-display text-24 leading-tight tablet:text-28">For example: “{SHOWN}”</p>}
      {wish && parts.length > 0 && (
        <div className="grid gap-2">
          <p id={`${id}-parts`} className="text-small text-muted">What we understood</p>
          <ul aria-labelledby={`${id}-parts`} className="flex flex-wrap gap-2">
            {parts.map(({ part, label }) => (
              <li key={part}>
                <button type="button" onClick={() => takeAway(part, wish)} aria-label={`Take away: ${label}`} className="flex min-h-tap items-center gap-2 rounded-full bg-selected pr-3 pl-4 text-small text-on-selected">{label}<TakeAwayIcon /></button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {result?.type === "found" && (
        <>
          <ul className="grid gap-3">
            {result.classes.slice(0, showing ? 2 : 3).map(({ slot, why }) => (
              <li key={bookingLink(slot)} className="flex items-center gap-4 rounded-28 bg-card py-4 pr-4 pl-5">
                <div className="grid min-w-0 flex-1 leading-snug">
                  <span className="font-display text-24 tablet:text-28">{shortDay(slot.date)} {dayNumber(slot.date)}, {slot.time}</span>
                  <strong className="font-[550]">{slotName(slot)}</strong>
                  <span className="text-small text-muted">{why}</span>
                </div>
                <ButtonLink href={bookingLink(slot)} onClick={(e) => { if (onPick) { e.preventDefault(); onPick(slot); } }} aria-label={`Book ${slotName(slot)}, ${shortDay(slot.date)} ${dayNumber(slot.date)}, ${slot.time}`} size="tight" className="px-5">Book</ButtonLink>
              </li>
            ))}
          </ul>
          <p className="text-small text-muted">
            {result.wish.people > 1 && "Each of you books with your own name. "}
            {result.byAi ? "AI read this sentence. The classes come from our live schedule." : "Our own rules read this one, and AI helps with harder sentences. The classes come from our live schedule."}
          </p>
        </>
      )}
      {result?.type === "none" && <p className="rounded-28 bg-card p-5">{parts.length > 0 ? "No class with enough free places fits all of this. Take one part away to see more." : "No class is open for booking right now."}</p>}
      {result?.type === "health" && (
        <div className="grid justify-items-start gap-4 rounded-28 bg-card p-5">
          <p>That sounds like a question for an instructor. Tell us a little, and we write back before you book.</p>
          <MessageButton look="main" size="small">Message an instructor</MessageButton>
        </div>
      )}
      {thinking && <p className="rounded-28 bg-card p-5">Looking for a class that fits.</p>}
      {result?.type === "unclear" && !thinking && (
        <p className="rounded-28 bg-card p-5">We can’t tell what you mean. Try a time and a feeling, like “Sat morning” or “something strong”.</p>
      )}
    </div>
  );

  return home ? (
    <div className="grid grid-cols-1 gap-8 desktop:grid-cols-2 desktop:gap-16">
      <div className="grid min-w-0 grid-cols-1 content-start gap-6">{title}{form}</div>
      {answer}
    </div>
  ) : (
    <div className="grid grid-cols-1 gap-4 rounded-28 bg-sage p-5 tablet:rounded-36 tablet:p-8 desktop:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] desktop:gap-16">
      {title}
      <div className="grid min-w-0 grid-cols-1 content-start gap-5">{form}{answer}</div>
    </div>
  );
}

function example(home: boolean, slots: Slot[]): FindResult | null {
  const result = home ? findClass(SHOWN, slots) : null;
  return result?.type === "found" ? result : null; // a week without such a class shows no example
}
