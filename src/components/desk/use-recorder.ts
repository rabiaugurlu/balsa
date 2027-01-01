"use client";

import { useEffect, useRef, useState } from "react";
import { QUIET, watchLevel } from "./sound-level";

export const LIMIT = 60; // seconds
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const BARS = 24; // about two and a half seconds of sound
const SILENCE = Array<number>(BARS).fill(0);

type Sound = { audio: string; type: string };
type Problem = "blocked" | "silent" | null;

/** Records from the microphone. The sound stays in this page's memory until it is sent, and is then gone. */
export function useRecorder(onDone: (sound: Sound) => void) {
  const recorder = useRef<MediaRecorder | null>(null);
  const here = useRef(true);
  const [asking, setAsking] = useState(false); // the browser is asking for the microphone
  const [seconds, setSeconds] = useState<number | null>(null);
  const [levels, setLevels] = useState(SILENCE);
  const [heard, setHeard] = useState<boolean | null>(null); // null: we can't measure it
  const [problem, setProblem] = useState<Problem>(null);

  const stop = () => recorder.current?.state === "recording" && recorder.current.stop();

  useEffect(() => {
    if (seconds === null) return;
    if (seconds >= LIMIT) return void stop();
    const tick = setTimeout(() => setSeconds(seconds + 1), 1000);
    return () => clearTimeout(tick);
  }, [seconds]);

  // Leaving the page turns the microphone off.
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function start() {
    setProblem(null);
    setAsking(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const turnOff = () => stream.getTracks().forEach((track) => track.stop());
      if (!here.current) return turnOff(); // the page was left while the browser was asking

      const parts: Blob[] = [];
      let voice: boolean | null = null;
      const made = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 });
      const stopWatching = watchLevel(stream, (loudness) => {
        voice = voice || loudness > QUIET;
        setHeard(voice);
        setLevels((before) => [...before.slice(1), Math.min(1, loudness * 8)]);
      });
      made.ondataavailable = (e) => parts.push(e.data);
      made.onstop = async () => {
        stopWatching();
        turnOff();
        setSeconds(null);
        if (!here.current) return;
        // From silence, AI would have to invent a note.
        if (voice === false) return setProblem("silent");
        const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
        let text = "";
        for (const byte of bytes) text += String.fromCharCode(byte);
        onDone({ audio: btoa(text), type: made.mimeType.split(";")[0] });
      };
      recorder.current = made;
      made.start();
      setLevels(SILENCE);
      setHeard(null);
      setSeconds(0);
    } catch {
      setProblem("blocked"); // no microphone, or the person said no
    } finally {
      setAsking(false);
    }
  }

  return { asking, seconds, levels, heard, problem, start, stop };
}
