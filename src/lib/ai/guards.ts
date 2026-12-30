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
