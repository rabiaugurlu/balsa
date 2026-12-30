"use client";

import { useEffect, useRef, useState } from "react";

const LIMIT = 60; // seconds

type Sound = { audio: string; type: string };

/** Records from the microphone. The sound stays in this page's memory until it is sent, and is then gone. */
export function useRecorder(onDone: (sound: Sound) => void) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [blocked, setBlocked] = useState(false);

  const stop = () => recorder.current?.state === "recording" && recorder.current.stop();

  useEffect(() => {
    if (seconds === null) return;
    if (seconds >= LIMIT) return void stop();
    const tick = setTimeout(() => setSeconds(seconds + 1), 1000);
    return () => clearTimeout(tick);
  }, [seconds]);

  // Leaving the page turns the microphone off.
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((track) => track.stop()), []);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const parts: Blob[] = [];
      const made = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 });
      made.ondataavailable = (e) => parts.push(e.data);
      made.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        setSeconds(null);
        const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
        let text = "";
        for (const byte of bytes) text += String.fromCharCode(byte);
        onDone({ audio: btoa(text), type: made.mimeType.split(";")[0] });
      };
      recorder.current = made;
      made.start();
      setBlocked(false);
      setSeconds(0);
    } catch {
      setBlocked(true); // no microphone, or the person said no
    }
  }

  return { seconds, blocked, start, stop };
}
