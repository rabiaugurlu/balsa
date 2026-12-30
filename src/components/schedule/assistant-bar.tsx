"use client";

import { useEffect, useState } from "react";
import type { Slot } from "@/data/timetable";
import { leftText, slotName, slotWhen } from "@/lib/timetable";
import { Button } from "../ui/button";
import type { Hold } from "./use-assistant";

type Props = { slots: Slot[]; hold: Hold | null; onHold: (slot: Slot) => Promise<boolean>; onConfirm: (slot: Slot) => void; onRelease: () => void };

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Shows what an assistant did, and leaves the decision to the person. "Watch an example" plays the same steps. */
export function AssistantBar({ slots, hold, onHold, onConfirm, onRelease }: Props) {
  const [example, setExample] = useState<"" | "looking" | "found" | "none">("");
  const evening = slots.find((s) => s.bookable && s.left > 1 && s.time >= "17:00" && s.kind !== "first");

  async function play() {
    if (!evening) return setExample("none");
    setExample("looking");
    await wait(1800);
    setExample("found");
    await wait(1800);
    setExample((await onHold(evening)) ? "" : "none");
  }

  if (hold) return <Held key={hold.until} hold={hold} onConfirm={onConfirm} onRelease={onRelease} />;
  return (
    <div aria-live="polite" className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {example === "looking" || example === "found" ? (
        <p className="rounded-28 bg-sage px-6 py-4"><strong className="font-[550]">{example === "looking" ? "Your assistant looks at the evening classes." : `One class fits: ${slotName(evening!)}, ${slotWhen(evening!)}, ${leftText(evening!)}.`}</strong> It can hold a spot. Only you can book.</p>
      ) : (
        <>
          <p className="text-muted">Using an AI assistant? It can search here for you, and you confirm.</p>
          <Button look="text" onClick={play}>Watch an example</Button>
          {example === "none" && <p>No evening class has a free place right now.</p>}
        </>
      )}
    </div>
  );
}

function Held({ hold, onConfirm, onRelease }: { hold: Hold; onConfirm: (slot: Slot) => void; onRelease: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.round((hold.until - Date.now()) / 1000)));
  useEffect(() => {
    if (left <= 0) return onRelease();
    const tick = setTimeout(() => setLeft(Math.max(0, Math.round((hold.until - Date.now()) / 1000))), 1000);
    return () => clearTimeout(tick);
  }, [left, hold.until, onRelease]);

  return (
    <section aria-labelledby="held-title" className="flex flex-wrap items-center justify-between gap-6 rounded-28 bg-sage p-6 tablet:rounded-36 tablet:p-8">
      <div className="grid gap-1">
        <h2 id="held-title" role="status" className="text-32">Your spot is held. You decide.</h2>
        <p>{slotName(hold.slot)}, {slotWhen(hold.slot)}. Nothing is booked until you confirm.</p>
        <p className="font-[550]">Held for {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => onConfirm(hold.slot)}>Confirm</Button>
        <Button look="quiet" size="big" onClick={onRelease}>Let it go</Button>
      </div>
    </section>
  );
}
