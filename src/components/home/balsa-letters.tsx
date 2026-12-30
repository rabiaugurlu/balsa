"use client";

import { useState, type CSSProperties } from "react";
import { VALUES } from "@/data/studio";
import { cx } from "@/lib/cx";
import styles from "./balsa-letters.module.css";

/** Five letters, five words. Point at one, tab to it or tap it, and its word pours down. */
export function BalsaLetters() {
  const [open, setOpen] = useState(0);
  return (
    <>
      <div role="group" aria-label="What the letters of Balsa stand for" className="mt-6 grid max-w-[39rem] grid-cols-5 desktop:max-w-[30rem] wide:max-w-[35rem]">
        {VALUES.map(({ name }, i) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={i === open}
            onClick={() => setOpen(i)}
            onFocus={() => setOpen(i)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
            className={cx(styles.word, i === open && styles.on)}
          >
            <span aria-hidden="true" className={styles.first}>{name[0]}</span>
            {[...name.slice(1)].map((letter, n) => (
              <span key={n} aria-hidden="true" data-letter={letter} style={{ "--wait": `${n * 60}ms` } as CSSProperties} className={styles.letter}>{letter}</span>
            ))}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-3 min-h-20 max-w-[26em] text-body tablet:min-h-16 tablet:text-lead">{VALUES[open].line}</p>
    </>
  );
}
