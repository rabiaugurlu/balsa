"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/ui/icons";

/** One of four files: day or night, wide or tall. */
function fitting(): string {
  const night = document.documentElement.dataset.theme === "dark";
  const wide = matchMedia("(width >= 62.5625rem)").matches;
  return `/video/${night ? "night" : "hero"}${wide ? "" : "-tall"}.mp4`;
}

/**
 * The page works without this: the picture under it is already there.
 * The video loads after the page, and not at all for someone who
 * asked for less motion or is saving data.
 */
export function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = video.current!;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    let allowed = !matchMedia("(prefers-reduced-motion: reduce)").matches && !saving;

    const load = () => {
      const file = fitting();
      if (element.getAttribute("src") === file) return;
      allowed = allowed && !element.dataset.stopped;
      element.src = file;
      if (allowed) element.play().catch(() => {});
    };
    if (allowed) load();

    // Changing the theme or turning a tablet needs a different file.
    const theme = new MutationObserver(() => element.hasAttribute("src") && load());
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    const width = matchMedia("(width >= 62.5625rem)");
    const turned = () => element.hasAttribute("src") && load();
    width.addEventListener("change", turned);
    return () => {
      theme.disconnect();
      width.removeEventListener("change", turned);
    };
  }, []);

  function toggle() {
    const element = video.current!;
    if (playing) {
      element.dataset.stopped = "yes";
      element.pause();
      return;
    }
    delete element.dataset.stopped;
    if (!element.hasAttribute("src")) element.src = fitting();
    element.play().catch(() => {});
  }

  return (
    <>
      <video
        ref={video}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 size-full object-cover object-[50%_34%] desktop:object-[100%_60%]"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause the video" : "Play the video"}
        className="absolute right-5 bottom-24 z-10 grid size-control place-items-center rounded-full border border-on-deep/65 bg-deep/55 tablet:right-edge tablet:bottom-[8rem] desktop:right-12"
      >
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
    </>
  );
}
