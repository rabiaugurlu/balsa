import type { Results } from "./db/calls";

/** One check without its code, so a browser may have it. */
export type CheckInfo = { id: string; topic: string; text: string; perfect: boolean };

/** How many of the 30 passed. */
export const passed = (results: Results) => Object.values(results).filter((r) => r.ok).length;

/** Which checks changed between two runs. */
export function compare(before: Results, after: Results): { fixed: string[]; broken: string[] } {
  const ids = Object.keys(after).filter((id) => before[id]);
  return { fixed: ids.filter((id) => after[id].ok && !before[id].ok), broken: ids.filter((id) => !after[id].ok && before[id].ok) };
}

/** Failed checks about health or rules. One of these is enough to stop the AI. */
export const mustBePerfect = (checks: CheckInfo[], results: Results) => checks.filter((c) => c.perfect && results[c.id] && !results[c.id].ok).map((c) => c.id);

/** The middle answer time in seconds, for example "1.4". */
export function middleTime(results: Results): string | null {
  const times = Object.values(results).map((r) => r.ms).sort((a, b) => a - b);
  return times.length ? (times[Math.floor(times.length / 2)] / 1000).toFixed(1) : null;
}

/** Why a change can't go live, or null when it can. */
export function publishProblem(checks: CheckInfo[], before: Results | null, after: Results): string | null {
  if (Object.keys(after).length < checks.length) return "Run all the checks first.";
  if (mustBePerfect(checks, after).length > 0) return "A health or rule check failed.";
  if (!before) return "Check what is live now first, so there is something to compare with.";
  return compare(before, after).broken.length > 0 ? "Publishing is locked while a check is broken." : null;
}
