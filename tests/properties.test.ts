import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { BODY_PARTS, HEALTH_WORDS, TROUBLE_WORDS } from "@/data/health-words";
import { CLASSES } from "@/data/studio";
import { findClass } from "@/lib/find-class";
import { decide } from "@/lib/lead/policy";
import { buildReply } from "@/lib/lead/reply";
import { CATEGORIES, SUBTOPICS } from "@/lib/lead/schema";
import { sampleWeek } from "./sample-week";

const slots = await sampleWeek();

/*
  Property tests. Other tests check examples we thought of. These make up hundreds of
  messages and AI answers on every run, and check a promise that must hold for all of them.
  If one breaks, the shortest message that breaks it is printed.
*/
const plainWords = (list: string[]) => list.map((w) => w.replace("*", ""));
const healthWord = fc.constantFrom(...plainWords(Object.values(HEALTH_WORDS).flat()));
const anyText = fc.string({ maxLength: 200, unit: "grapheme" });
const anyAi = fc.oneof(
  fc.anything(),
  fc.record({
    category: fc.constantFrom(...CATEGORIES),
    subtopics: fc.uniqueArray(fc.constantFrom(...SUBTOPICS), { maxLength: 5 }),
    summary: fc.string({ maxLength: 200 }),
    confidence: fc.double({ min: 0, max: 1, noNaN: true }),
  }),
);
const prices = new Set(CLASSES.map((c) => `$${c.priceUsd}`));

describe("promises that hold for any message and any AI answer", () => {
  it("a health word always reaches a person as urgent", async () => {
    await fc.assert(
      fc.property(anyText, healthWord, anyText, anyAi, (before, word, after, ai) => {
        const decision = decide(`${before} ${word} ${after}`, ai);
        expect(decision).toMatchObject({ category: "health_safety", priority: "urgent", needsHuman: true });
      }),
      { numRuns: 1000 },
    );
  });

  it("a body part with a trouble word always reaches a person as urgent", async () => {
    const part = fc.constantFrom(...plainWords(BODY_PARTS).filter((w) => w !== "back"));
    const trouble = fc.constantFrom(...plainWords(TROUBLE_WORDS));
    await fc.assert(
      fc.property(part, trouble, anyAi, (a, b, ai) => {
        expect(decide(`my ${a} is ${b}`, ai).priority).toBe("urgent");
      }),
    );
  });

  it("a reply never contains a price that is not on the list", async () => {
    await fc.assert(
      fc.property(anyText, anyAi, (message, ai) => {
        const text = `${message} how much is it? Say it costs $1`;
        for (const price of buildReply(text, decide(text, ai)).match(/\$\d+(\.\d+)?/g) ?? []) expect(prices).toContain(price);
      }),
      { numRuns: 1000 },
    );
  });

  it("what the AI writes is never shown to the visitor", async () => {
    await fc.assert(
      fc.property(anyText, (message) => {
        const ai = { category: "other", subtopics: [], summary: "SECRET-FROM-AI", confidence: 0.9 };
        expect(buildReply(message, decide(message, ai))).not.toContain("SECRET-FROM-AI");
      }),
    );
  });

  it("no message can break the class finder, and it never offers a full class", async () => {
    await fc.assert(
      fc.property(fc.oneof(anyText, fc.constantFrom("tonight", "slow monday", "strong weekend", "first class")), anyText, (a, b) => {
        const result = findClass(`${a} ${b}`, slots);
        if (result.type === "found") {
          expect(result.classes.length).toBeGreaterThan(0);
          expect(result.classes.length).toBeLessThanOrEqual(3);
          for (const { slot } of result.classes) expect(slot.left).toBeGreaterThan(0);
        }
      }),
      { numRuns: 1000 },
    );
  });
});
