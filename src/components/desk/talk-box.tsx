import { cx } from "@/lib/cx";
import { MicIcon, StopIcon } from "../ui/icons";
import { clock, LIMIT, type useRecorder } from "./use-recorder";

/** The big button, and proof that it hears you: a clock, and bars that move with your voice. */
export function TalkBox({ recorder, working }: { recorder: ReturnType<typeof useRecorder>; working: boolean }) {
  const { asking, seconds, levels, heard } = recorder;
  const on = seconds !== null;
  const unheard = on && seconds >= 3 && heard === false;
  const status = working ? "Writing the note"
    : asking ? "Allow the microphone in your browser"
    : unheard ? "We can’t hear you yet. Is the microphone on?"
    : on ? "Recording. Press to stop"
    : "Press and talk";

  return (
    <section className={cx("grid justify-items-center gap-4 rounded-36 p-8 text-center tablet:p-12", on ? "bg-deep text-on-deep" : "bg-sage")}>
      <h3 className="text-40">How did it go?</h3>
      <p className="max-w-[24em]">Say what went well and what comes next. Twenty seconds is enough, and you have a minute.</p>
      <button
        type="button"
        disabled={working || asking}
        onClick={on ? recorder.stop : recorder.start}
        aria-label={on ? "Stop and write the note" : "Start talking"}
        className="grid size-24 place-items-center rounded-full bg-action text-on-action hover:bg-action-hover"
      >
        {on ? <StopIcon /> : <MicIcon />}
      </button>
      {on && (
        <div aria-hidden="true" className="grid justify-items-center gap-3 tablet:flex tablet:items-center tablet:gap-4">
          <span className="text-24 tabular-nums">{clock(seconds)} / {clock(LIMIT)}</span>
          <span data-testid="sound" className="flex h-12 items-center gap-1">
            {levels.map((level, i) => <span key={i} className="w-1 rounded-full bg-on-deep" style={{ height: `${10 + level * 90}%` }} />)}
          </span>
        </div>
      )}
      <p role="status" className="font-[550]">{status}</p>
    </section>
  );
}
