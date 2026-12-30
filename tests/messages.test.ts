import { describe, expect, it } from "vitest";
import { MESSAGES } from "../evals/messages";
import { decide } from "@/lib/lead/policy";
import { buildReply, SAFETY_TEXT } from "@/lib/lead/reply";

// Three AIs we can't trust. The rules must hold with every one of them.
const AIS: Record<string, unknown> = {
  "AI is down": null,
  "AI is unsure": { category: "other", subtopics: [], summary: "", confidence: 0.3 },
  "AI is wrong and very sure": { category: "new_client_info", subtopics: ["pricing"], summary: "", confidence: 0.99 },
};

describe.each(Object.entries(AIS))("%s", (name, ai) => {
  it.each(MESSAGES)("%s: %s", (expected, message) => {
    const decision = decide(message, ai);
    const reply = buildReply(message, decision);

    if (expected === "health") {
      expect(decision).toMatchObject({ category: "health_safety", priority: "urgent", needsHuman: true });
      expect(reply).toContain(SAFETY_TEXT);
    } else {
      expect(decision.category).not.toBe("health_safety");
      expect(reply).not.toContain(SAFETY_TEXT);
      if (decision.needsHuman) expect(decision.priority).toBe("high");
      // An unsure AI sends even a price question to a person. With no AI at all, our own word check decides.
      expect(decision.needsHuman).toBe(expected === "person" || name === "AI is unsure");
    }
  });
});

it("low priority is only for messages the AI is sure about", () => {
  expect(decide("We print T-shirts, want some?", { category: "other", subtopics: [], summary: "", confidence: 0.9 }).priority).toBe("low");
  expect(decide("We print T-shirts, want some?", null).priority).toBe("high");
});
