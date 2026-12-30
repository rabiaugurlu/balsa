import { z } from "zod";

export const CATEGORIES = [
  "trial_booking",
  "health_safety",
  "new_client_info",
  "current_client",
  "partnership",
  "other",
] as const;

export const SUBTOPICS = ["pricing", "schedule", "class_fit", "cancellation", "payment"] as const;

/** What a visitor may send us. */
export const MessageInput = z.object({
  message: z.string().trim().min(1, "Please write a message.").max(1000, "Please keep it under 1000 characters."),
});

/** What we accept back from the AI. Anything else is rejected, not repaired. */
export const Classification = z.object({
  category: z.enum(CATEGORIES),
  subtopics: z.array(z.enum(SUBTOPICS)).max(5),
  summary: z.string().max(200),
  confidence: z.number().min(0).max(1),
});

export type Category = (typeof CATEGORIES)[number];
export type Subtopic = (typeof SUBTOPICS)[number];
export type Classification = z.infer<typeof Classification>;
export type Priority = "urgent" | "high" | "normal" | "low";

/** The final decision, made by our code and not by the AI. */
export type Decision = {
  category: Category;
  subtopics: Subtopic[];
  priority: Priority;
  needsHuman: boolean;
  /** Which facts can answer this without a person. */
  answer: "price" | "times" | null;
  /** The message tried to change the studio's rules. It gets a fixed reply. */
  blocked: boolean;
  summary: string;
  confidence: number;
  /** Why the policy decided this. Useful when reading logs. */
  reasons: string[];
};
