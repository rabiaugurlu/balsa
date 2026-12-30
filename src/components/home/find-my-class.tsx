"use client";

import { useId, useState, type FormEvent } from "react";
import { MessageButton } from "@/components/message-drawer";
import { Button, ButtonLink } from "@/components/ui/button";
import type { Slot } from "@/data/timetable";
import { cx } from "@/lib/cx";
import { post } from "@/lib/post";
import { findClass, suggestDays, type FindResult } from "@/lib/find-class";
import { bookingLink, shortDay, slotName } from "@/lib/timetable";

const EXAMPLES = ["After work, something slow", "First time, in the morning", "Stronger, at the weekend"];

type Props = {
  slots: Slot[];
  /** Title on the left and form on the right, for a full-width place. */
  wide?: boolean;
  onPick?: (slot: Slot) => void;
};

export function FindMyClass({ slots, wide = false, onPick }: Props) {
  const id = useId();
  const [text, setText] = useState("");
  const [asked, setAsked] = useState("");
  const [result, setResult] = useState<FindResult | null>(null);
  const [thinking, setThinking] = useState(false);

  /** The rules in the browser answer at once. Only a sentence they can't read goes to the server and the AI. */
  async function find(words: string) {
    setText(words);
    setAsked(words);
    if (!words.trim()) return setResult(null);
    const plain = findClass(words, slots);
    setResult(plain);
    if (plain.type !== "unclear") return;
    setThinking(true);
    const answer = await post<FindResult>("/api/find", { text: words });
    setThinking(false);
    if (answer.ok) setResult(answer.data);
  }

  // While you type a day, the examples make room for ways to finish it.
  const suggestions = text === asked ? [] : suggestDays(text);
  const chips = suggestions.length > 0 ? suggestions : EXAMPLES;
  return (
    <div className={cx("grid grid-cols-1 content-start gap-4 rounded-28 bg-sage p-5 tablet:rounded-36 tablet:p-8", wide ? "desktop:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] desktop:items-center desktop:gap-16" : "wide:p-12")}>
      <div className="grid gap-2">
        <h2 className={wide ? "text-32 tablet:text-40" : "text-40 wide:text-48"}>Find my class</h2>
        <p id={`${id}-hint`}>Say when you can come and how you want to feel. You see real classes with free spots.</p>
      </div>
      <div className="grid grid-cols-1 gap-4">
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
      <div aria-live="polite">
        {result?.type === "found" && (
          <ul className="grid gap-3">
            {result.classes.map(({ slot, why }) => (
              <li key={bookingLink(slot)} className="flex items-center gap-4 rounded-28 bg-card py-4 pr-4 pl-5">
                <div className="grid min-w-0 flex-1 leading-snug">
                  <span className="font-display text-24 tablet:text-28">{shortDay(slot.date)} {slot.time}</span>
                  <strong className="font-[550]">{slotName(slot)}</strong>
                  <span className="text-small text-muted">{why}</span>
                </div>
                <ButtonLink href={bookingLink(slot)} onClick={(e) => { if (onPick) { e.preventDefault(); onPick(slot); } }} aria-label={`Book ${slotName(slot)}, ${shortDay(slot.date)} ${slot.time}`} size="tight" className="px-5">Book</ButtonLink>
              </li>
            ))}
          </ul>
        )}
        {result?.type === "health" && (
          <div className="grid justify-items-start gap-4 rounded-28 bg-card p-5">
            <p>That sounds like a question for an instructor. Tell us a little, and we write back before you book.</p>
            <MessageButton look="main" size="small">Message an instructor</MessageButton>
          </div>
        )}
        {thinking && <p className="rounded-28 bg-card p-5">Looking for a class that fits.</p>}
        {result?.type === "unclear" && !thinking && (
          <p className="rounded-28 bg-card p-5">No class fits that. Try a time and a feeling, like “Sat morning” or “something strong”.</p>
        )}
      </div>
      </div>
    </div>
  );
}
