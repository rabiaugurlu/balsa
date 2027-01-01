import { CLASSES } from "@/data/studio";
import { FOR_SALE } from "@/data/plans";
import { mentionsHealth } from "../lead/words";

/* Checks on what the AI wrote, before a person even sees it. Plain code, so it can't be talked round. */

const PRICES = new Set([...CLASSES.map((c) => c.priceUsd), ...FOR_SALE.flatMap((p) => Object.values(p.perClassUsd).flatMap((each) => [each, (each * p.classes) / (p.months ?? 1)]))]);

// "I have moved you", "you are booked": only true when a person did it.
const CLAIMS = /\b(i|we)(['’]ve| have)? (just )?(moved|booked|cancell?ed|refunded|added|returned|changed)\b|\byou(['’]re| are) (now )?(booked|in|on the)\b/i;

/** Gives the reason a draft can't be used, or null when it is fine. */
export function problemWith(draft: string): "health" | "price" | "claim" | null {
  if (mentionsHealth(draft)) return "health";
  for (const [, amount] of draft.matchAll(/\$\s?([\d,]+(?:\.\d+)?)/g)) if (!PRICES.has(Number(amount.replace(",", "")))) return "price";
  if (CLAIMS.test(draft)) return "claim";
  return null;
}

const PRAISE = /\b(great|well done|(did|doing|went|going|worked|moved|so|really|very) well|(good|nice|lovely) (job|work|class|session|effort|start|progress)|nicely|excellent|amazing|awesome|wonderful|fantastic|beautiful(ly)?|brilliant|impress\w*|proud|perfect(ly)?|keep it up)\b/i;
/** Anything an instructor says when something went well. Wider than the list above, because people say it in many ways. */
const WENT_WELL = new RegExp(`${PRAISE.source}|\\b(good|better|stronger|improv\\w*|progress|calmer|steadier|longer|love[ds]?|nice|finally|managed)\\b`, "i");
/** "Not so good", "needs better balance": the same words, and the opposite meaning. */
const BUT_NOT = /\b(not|never|no|nothing|hardly|isn['’]?t|wasn['’]?t|didn['’]?t|doesn['’]?t|needs?|should|could|has to|have to)\b[^.,;!?]*/gi;

/** The model likes to be kind. "She needs stretching again" became "You did great with stretching today". */
export function withoutInventedPraise(said: string, written: string): string {
  if (WENT_WELL.test(said.replace(BUT_NOT, ""))) return written;
  return written
    .split(/(?<=[.!?])\s+|,? (?:and|but|so) (?=next|we|let)/)
    .filter((part) => part && !PRAISE.test(part))
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ")
    .trim();
}
