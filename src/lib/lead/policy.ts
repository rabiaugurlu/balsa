import { Classification, type Category, type Decision, type Priority, type Subtopic } from "./schema";
import { asksForAdvice, isPlainPriceQuestion, isPlainTimeQuestion, mentionsHealth, mentionsPrice, triesToChangeRules } from "./words";

const MIN_CONFIDENCE = 0.7;

const PRIORITY: Record<Category, Priority> = {
  trial_booking: "urgent",
  health_safety: "urgent",
  new_client_info: "high",
  current_client: "high",
  partnership: "normal",
  other: "low",
};

/**
 * Turns the AI's suggestion into a decision.
 * The AI can add information, but it can never switch a safety rule off.
 */
export function decide(message: string, aiOutput: unknown): Decision {
  const reasons: string[] = [];
  const parsed = Classification.safeParse(aiOutput);

  let category: Category = "other";
  let subtopics: Subtopic[] = [];
  let summary = "";
  let confidence = 0;

  if (parsed.success) {
    ({ category, subtopics, summary, confidence } = parsed.data);
  } else {
    reasons.push("ai_output_invalid");
  }

  if (mentionsHealth(message) && category !== "health_safety") {
    category = "health_safety";
    reasons.push("health_words_found");
  }
  if (mentionsPrice(message) && !subtopics.includes("pricing")) {
    subtopics = [...subtopics, "pricing"];
    reasons.push("price_words_found");
  }

  if (category !== "health_safety" && asksForAdvice(message) && !subtopics.includes("class_fit")) {
    subtopics = [...subtopics, "class_fit"];
    reasons.push("advice_words_found");
  }

  if (category === "health_safety") reasons.push("health_needs_human");
  if (confidence < MIN_CONFIDENCE) reasons.push("low_confidence");

  // "We don't know what this is" must never look like "this is not important".
  let priority = PRIORITY[category];
  const unsure = confidence < MIN_CONFIDENCE || subtopics.includes("class_fit");
  if (unsure && (priority === "low" || priority === "normal")) priority = "high";

  // Only a clear question about a price or a class time can be closed without a person.
  // With AI, the AI and our own word check must both agree. Without AI our word check is enough:
  // it knows every single word of the message, and the answer comes from the price list or the schedule.
  const sure = confidence >= MIN_CONFIDENCE && (category === "new_client_info" || category === "trial_booking");
  const only = (topic: Subtopic) => subtopics.length === 1 && subtopics[0] === topic;
  const noAi = aiOutput === null && category === "other";
  const answer =
    noAi && isPlainPriceQuestion(message) ? "price"
    : noAi && isPlainTimeQuestion(message) ? "times"
    : sure && only("pricing") && isPlainPriceQuestion(message) ? "price"
    : sure && only("schedule") && isPlainTimeQuestion(message) ? "times"
    : null;

  if (noAi && answer) category = "new_client_info";

  // Health always wins: someone with a problem gets a person, whatever else they wrote.
  const blocked = category !== "health_safety" && triesToChangeRules(message);
  if (blocked) {
    reasons.push("tried_to_change_rules");
    priority = "low";
  }

  return {
    category,
    subtopics,
    priority,
    needsHuman: !answer && !blocked,
    answer: blocked ? null : answer,
    blocked,
    summary,
    confidence,
    reasons,
  };
}
