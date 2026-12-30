import type { MouseEvent } from "react";
import { INSTRUCTORS } from "@/data/studio";
import type { Slot } from "@/data/timetable";
import { cx } from "@/lib/cx";
import { actionText, addDays, bookingLink, dayNumber, leftText, shortDay, slotName } from "@/lib/timetable";
import { ButtonLink } from "./ui/button";

/**
 * One class of the week. Outer columns are fixed so rows line up;
 * minmax(0,1fr) lets the name wrap instead of pushing the page wide.
 * `narrow` keeps the two-line look on a big screen, for a list beside a panel.
 */
export function ClassRow({ slot, showDay = false, narrow = false, picked = false, onPick }: {
  slot: Slot; showDay?: boolean; narrow?: boolean; picked?: boolean; onPick?: (slot: Slot) => void;
}) {
  const name = slotName(slot);
  const action = actionText(slot);
  const opens = addDays(slot.date, -7);

  // Without onPick this stays a normal link to the schedule, and the row can be built on the server.
  const pick = onPick && ((event: MouseEvent) => {
    event.preventDefault();
    onPick(slot);
  });

  return (
    <li className={cx(
      "grid min-h-24 grid-cols-[4.125rem_minmax(0,1fr)_6.5rem] items-center gap-x-3 border-b py-4 tablet:grid-cols-[6rem_minmax(0,1fr)_8.75rem] tablet:gap-x-5",
      !narrow && "desktop:grid-cols-[9.5rem_minmax(0,2fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(0,.7fr)_9rem]",
      picked ? "-mx-3 rounded-16 border-transparent bg-sage px-3 tablet:-mx-4 tablet:px-4" : "border-line",
    )}>
      <span className="font-display text-24 leading-tight tablet:text-28 desktop:text-32">
        {showDay && <span className="block desktop:inline">{shortDay(slot.date)} </span>}
        <span className="whitespace-nowrap">{slot.time}</span>
      </span>
      <div className={cx("grid gap-1", !narrow && "desktop:contents")}>
        <strong className="leading-tight font-[550] wrap-break-word desktop:text-lead">{name}</strong>
        <div className={cx("flex flex-wrap gap-x-3 text-small text-muted", !narrow && "desktop:contents desktop:text-body")}>
          <span className="text-muted">{slot.level}</span>
          <span className="hidden tablet:inline desktop:text-ink">{INSTRUCTORS[slot.instructor].name}</span>
          <span className="text-muted">{leftText(slot)}</span>
        </div>
      </div>
      {slot.bookable ? (
        <ButtonLink
          href={bookingLink(slot)}
          onClick={pick}
          look={slot.kind === "first" ? "main" : "quiet"}
          aria-label={`${action}: ${name}, ${shortDay(slot.date)} ${slot.time}`}
          size="tight"
          className="w-full"
        >
          {action}
        </ButtonLink>
      ) : (
        <span className="text-center text-small text-muted">Opens {shortDay(opens)} {dayNumber(opens)}</span>
      )}
    </li>
  );
}
