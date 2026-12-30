import { getClass } from "./studio";

export type PlanKind = "reformer" | "mat-and-yoga";

export const PLAN_KINDS: { id: PlanKind; label: string; singleUsd: number }[] = [
  { id: "reformer", label: "Reformer", singleUsd: getClass("reformer")!.priceUsd },
  { id: "mat-and-yoga", label: "Mat and yoga", singleUsd: getClass("mat")!.priceUsd },
];

export type Plan = {
  id: string;
  name: string;
  classes: number;
  /** Set only when the plan is paid by the month. */
  months?: number;
  perClassUsd: Record<PlanKind, number>;
  bookDaysAhead: number;
  /** From the day the studio starts it. */
  lasts: string;
  friend?: string;
};

/** Enough for two classes a week. Totals are worked out from these, never typed in. */
export const PLANS: Plan[] = [
  { id: "4-weeks", name: "4 weeks", classes: 8, perClassUsd: { reformer: 27, "mat-and-yoga": 18 }, bookDaysAhead: 7, lasts: "4 weeks", friend: "once" },
  { id: "8-weeks", name: "8 weeks", classes: 16, perClassUsd: { reformer: 25.5, "mat-and-yoga": 17 }, bookDaysAhead: 10, lasts: "8 weeks", friend: "twice" },
  { id: "12-weeks", name: "12 weeks", classes: 24, perClassUsd: { reformer: 24, "mat-and-yoga": 16 }, bookDaysAhead: 14, lasts: "12 weeks", friend: "three times" },
  { id: "one-year", name: "One year", classes: 96, months: 12, perClassUsd: { reformer: 20, "mat-and-yoga": 13.5 }, bookDaysAhead: 30, lasts: "1 year", friend: "once a month" },
];

/** Bought at once and used when you like. Sold for reformer only, but it pays for any class. It starts like a plan. */
export const PACK: Plan = { id: "5-classes", name: "Five classes", classes: 5, perClassUsd: { reformer: 28.8, "mat-and-yoga": 28.8 }, bookDaysAhead: 7, lasts: "3 months" };

/** Everything a member can ask for. */
export const FOR_SALE: Plan[] = [...PLANS, PACK];
