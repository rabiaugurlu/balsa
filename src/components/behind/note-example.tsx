"use client";

import { useEffect, useRef, useState } from "react";
import { MicIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";

const SAID = "She did well today. Next time we try the long box.";
const NOTE = "You did well today. Next time we will try the long box.";
const LOUD = [12, 30, 62, 88, 54, 26, 48, 92, 70, 36, 16, 34, 66, 98, 74, 40, 22, 46, 80, 58, 28, 64, 38, 14];
const TALK = 50; // steps of a tenth of a second while she talks
const WRITE = 14; // a short wait, then the note
const END = TALK + WRITE + NOTE.split(" ").length * 2;

/** The words so far. The rest already takes its place, so nothing jumps while it is written. */
function Growing({ text, count }: { text: string; count: number }) {
  const words = text.split(" ");
  const shown = Math.max(0, count);
  return <p>{words.slice(0, shown).join(" ")} <span className="invisible">{words.slice(shown).join(" ")}</span></p>;
}

/** An example that plays once when you reach it. It starts and ends as the finished picture, so it also works without a script or motion. */
export function NoteExample() {
  const box = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(END);
  const talking = step < TALK || step >= END; // the finished picture shows a voice, not a flat line

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      setStep(0);
    }, { threshold: 0.6 });
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (step >= END) return;
    const next = setTimeout(() => setStep(step + 1), 100);
    return () => clearTimeout(next);
  }, [step]);

  const waiting = step >= TALK && step < TALK + WRITE;
  return (
    <div ref={box} data-step={step >= END ? "done" : "playing"} className="grid min-w-0 grid-cols-1 gap-3 rounded-36 bg-sage p-5 tablet:p-8">
      <p className="sr-only">An example. Maya says: “{SAID}” The note to Ana becomes: “{NOTE}”</p>
      <div aria-hidden="true" className="grid grid-cols-1 gap-3">
        <div className="flex items-center gap-4 rounded-28 bg-deep p-5 tablet:gap-5 text-on-deep">
          <span className="grid size-16 flex-none place-items-center rounded-full bg-action"><MicIcon /></span>
          <span className="text-24 tabular-nums">0:{String(Math.min(5, Math.floor(step / 10))).padStart(2, "0")}</span>
          <span className="flex h-12 min-w-0 flex-1 items-center justify-between tablet:max-w-[12rem]">
            {LOUD.map((_, i) => <span key={i} className="w-[2px] rounded-full bg-on-deep tablet:w-1" style={{ height: `${talking ? LOUD[(i + step) % LOUD.length] : 10}%` }} />)}
          </span>
        </div>
        <div className="grid gap-1 rounded-28 bg-card p-5"><p className="text-small text-muted">What Maya says</p><Growing text={SAID} count={Math.ceil((step / TALK) * SAID.split(" ").length)} /></div>
        <div className="grid gap-1 rounded-28 bg-card p-5"><p className="text-small text-muted">{waiting ? "AI is writing the note" : "Note to Ana, waiting for Maya’s yes"}</p><Growing text={NOTE} count={Math.floor((step - TALK - WRITE) / 2)} /></div>
      </div>
      <Button look="text" disabled={step < END} onClick={() => setStep(0)} className="justify-self-start text-small">Play it again</Button>
    </div>
  );
}
