"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Slot } from "@/data/timetable";
import { findClass } from "@/lib/find-class";
import { post } from "@/lib/post";
import { leftText, slotName, slotWhen } from "@/lib/timetable";

/*
  Tools for a visitor's own AI assistant, with the browser's WebMCP interface. Chrome tests it behind a
  trial, other browsers don't have it, and its name may still change, so everything about it is in this file.
  An assistant may search and hold a spot. It can't book: only a person can press that button.
*/
type Tool = { name: string; description: string; inputSchema: object; annotations?: object; execute: (input: never) => Promise<object> };
type ModelContext = { registerTool: (tool: Tool, options?: { signal: AbortSignal }) => unknown };

export type Hold = { slot: Slot; until: number };

const say = (text: string) => ({ content: [{ type: "text", text }] });

export function useAssistant(slots: Slot[]) {
  const [hold, setHold] = useState<Hold | null>(null);
  const latest = useRef(slots);
  useEffect(() => { latest.current = slots; }, [slots]);

  const holdSlot = useCallback(async (slot: Slot) => {
    const answer = await post<{ status: string; expires_at: string | null }>("/api/hold", { classId: slot.id, date: slot.date });
    if (!answer.ok || !answer.data.expires_at) return false;
    setHold({ slot, until: Date.parse(answer.data.expires_at) });
    return true;
  }, []);

  const release = useCallback(() => {
    setHold(null);
    void fetch("/api/hold", { method: "DELETE" });
  }, []);

  useEffect(() => {
    const context = (document as Document & { modelContext?: ModelContext }).modelContext;
    if (!context?.registerTool) return;
    const end = new AbortController();
    const name = (s: Slot) => `${slotName(s)}, ${slotWhen(s)}, ${leftText(s)} (class ${s.id}, date ${s.date})`;

    void context.registerTool({
      name: "search_classes",
      description: "Search the Balsa studio's classes with free places, for example 'Friday evening, something slow'. Times are Portland time.",
      inputSchema: { type: "object", properties: { wish: { type: "string", description: "A day, a time and how the person wants to feel" } }, required: ["wish"] },
      annotations: { readOnlyHint: true },
      execute: async ({ wish }: { wish: string }) => {
        const found = findClass(String(wish), latest.current);
        if (found.type === "health") return say("A health question belongs to an instructor. Ask the person to use Message us on this site.");
        return say(found.type === "found" ? found.classes.map((c) => name(c.slot)).join("\n") : "No class fits. Try another day or time.");
      },
    } as Tool, { signal: end.signal });

    void context.registerTool({
      name: "hold_spot",
      description: "Hold one spot for five minutes. This does not book. The person must confirm on the page.",
      inputSchema: { type: "object", properties: { class: { type: "integer" }, date: { type: "string", description: "YYYY-MM-DD" } }, required: ["class", "date"] },
      execute: async ({ class: id, date }: { class: number; date: string }) => {
        const slot = latest.current.find((s) => s.id === Number(id) && s.date === date);
        if (!slot || !(await holdSlot(slot))) return say("This spot can't be held. Search again.");
        return say(`Held for five minutes: ${name(slot)}. Ask the person to press Confirm on the page. Nothing is booked yet.`);
      },
    } as Tool, { signal: end.signal });

    return () => end.abort();
  }, [holdSlot]);

  return { hold, holdSlot, release, clear: () => setHold(null) };
}
