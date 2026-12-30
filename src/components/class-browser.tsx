"use client";

import { useState } from "react";
import type { Slot } from "@/data/timetable";
import { cx } from "@/lib/cx";
import { dayNumber, filterSlots, KINDS, LEVELS, longDay, shortDay, type Kind, type LevelFilter } from "@/lib/timetable";
import { ClassRow } from "./class-row";
import { Button } from "./ui/button";
import { Chip } from "./ui/chip";
import { SectionTitle } from "./ui/section";

type Props = {
  slots: Slot[];
  /** The seven dates to show, first one first. */
  days: string[];
  /** With a title it is a section of a page. Without one it stands beside the booking panel. */
  title?: string;
  startDay?: string;
  startKind?: Kind;
  picked?: Slot | null;
  onPick?: (slot: Slot) => void;
};

/** Seven days of classes with filters. The home page and the schedule both use it. */
export function ClassBrowser({ slots, days, title, startDay, startKind = "All", picked, onPick }: Props) {
  const [day, setDay] = useState(startDay ?? days[0]);
  const [kind, setKind] = useState<Kind>(startKind);
  const [level, setLevel] = useState<LevelFilter>("Any");

  const fitting = filterSlots(slots, kind, level);
  const today = fitting.filter((s) => s.date === day);
  const next = fitting.find((s) => s.date > day && days.includes(s.date)) ?? fitting.find((s) => days.includes(s.date));

  const kinds = (
    <div role="group" aria-label="Kind of class" className="flex flex-wrap gap-2">
      {KINDS.map((k) => <Chip key={k} surface={title ? "card" : "sage"} on={k === kind} onClick={() => setKind(k)}>{k}</Chip>)}
    </div>
  );

  return (
    <div>
      {title ? <SectionTitle aside={kinds}>{title}</SectionTitle> : kinds}
      <div role="group" aria-label="Level" className={cx("mt-2 flex flex-wrap gap-x-4 text-small desktop:gap-x-5", title && "desktop:justify-end")}>
        {LEVELS.map((l) => (
          <button key={l} type="button" aria-pressed={l === level} onClick={() => setLevel(l)} className={cx("min-h-tap", l === level ? "font-semibold underline" : "text-muted hover:text-ink")}>{l}</button>
        ))}
      </div>
      <div role="group" aria-label="Day" className="mt-5 mb-3 grid grid-cols-7 gap-1 tablet:gap-2">
        {days.map((date) => (
          <button
            key={date}
            type="button"
            aria-pressed={date === day}
            onClick={() => setDay(date)}
            className={cx("grid min-h-[4.5rem] content-center justify-items-center rounded-16 text-tab tablet:min-h-20 tablet:rounded-28 tablet:text-small", date === day ? "bg-selected text-on-selected" : title ? "hover:bg-card" : "hover:bg-sage")}
          >
            {shortDay(date)}
            <span className="font-display text-24 leading-tight tablet:text-28">{dayNumber(date)}</span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="min-h-[24rem]">
        {today.length > 0 ? (
          <ul>{today.map((s) => <ClassRow key={s.id} slot={s} narrow={!title} picked={picked?.id === s.id && picked.date === s.date} onPick={onPick} />)}</ul>
        ) : (
          <div className="grid justify-items-start gap-4 py-8">
            <p className="text-muted">{kind === "All" && level === "Any" ? `No more classes on ${longDay(day)}.` : `Nothing like this on ${longDay(day)}.`}</p>
            {next && <Button look="quiet" onClick={() => setDay(next.date)}>Go to {longDay(next.date)}</Button>}
          </div>
        )}
      </div>
    </div>
  );
}
