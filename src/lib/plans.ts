import { FOR_SALE, PACK, PLAN_KINDS, type PlanKind } from "@/data/plans";
import { getClass } from "@/data/studio";
import type { PlanAction } from "./db/calls";
import { usd } from "./money";

const kindOf = (id: string) => PLAN_KINDS.find((k) => k.id === id)!;

/** "12 weeks, Reformer" */
export const planTitle = (planId: string, kindId: string) => `${FOR_SALE.find((p) => p.id === planId)?.name ?? planId}, ${kindOf(kindId)?.label ?? kindId}`;

export function planPrices(planId: string, kindId: PlanKind) {
  const plan = FOR_SALE.find((p) => p.id === planId)!;
  const perClass = plan.perClassUsd[kindId];
  const total = perClass * plan.classes;
  return {
    perClass: usd(perClass),
    pay: plan.months ? `${usd(total / plan.months)} a month` : `${usd(total)} in total`,
    saves: usd(kindOf(kindId).singleUsd * plan.classes - total),
  };
}

/** What the desk needs to start a plan. Every number comes from the price list, never from the browser. */
export function planAction(planId: string, kindId: PlanKind, name: string): PlanAction {
  const plan = FOR_SALE.find((p) => p.id === planId)!;
  const title = planTitle(planId, kindId);
  const classes = plan.months ? plan.classes / plan.months : plan.classes;
  const first = name.trim().split(" ")[0];
  return {
    plan: planId, name: title, classType: kindId, total: classes, monthly: Boolean(plan.months), daysAhead: plan.bookDaysAhead, lasts: plan.lasts,
    due: plan.months ? `${usd(plan.perClassUsd[kindId] * classes)} for the first month` : usd(plan.perClassUsd[kindId] * classes),
    title: `Start ${title} for ${first}`,
    detail: `${classes} classes${plan.months ? " a month" : ""}, ${planPrices(planId, kindId).pay}. Say yes when the payment is in.`,
    button: "Paid, start it",
    reply: `Hi ${first}, thank you. ${title} has started, with ${classes} classes${plan.months ? " a month" : ""} for you. Pick your first one on the Schedule page.`,
  };
}

/** "5 classes left on your plan", for the top of the schedule. */
export function plansLeft(plans: { total: number; used: number; classType: string }[]): string | null {
  const open = plans.filter((p) => p.used < p.total);
  const left = open.reduce((sum, p) => sum + p.total - p.used, 0);
  if (left === 0) return null;
  const only = open.every((p) => p.classType !== "reformer") ? " for mat and yoga" : "";
  return `You have ${left} ${left === 1 ? "class" : "classes"} left on your plan${only}. Pick a class, there is nothing more to pay.`;
}

/** What someone can buy without a plan. The `pack` is asked for like a plan; one class is booked on the schedule. */
export function singles(kindId: PlanKind): { name: string; note: string; price: string; href: string; pack?: true }[] {
  const price = (id: string) => usd(getClass(id)!.priceUsd);
  if (kindId === "mat-and-yoga") {
    return [
      { name: "One mat class", note: "Mat Pilates", price: price("mat"), href: "/schedule?show=pilates" },
      { name: "One yoga class", note: "Slow Flow or Restorative", price: price("slow-flow"), href: "/schedule?show=yoga" },
    ];
  }
  const five = planPrices(PACK.id, kindId);
  return [
    { name: "One class", note: "Reformer Pilates", price: price("reformer"), href: "/schedule?show=pilates" },
    { name: PACK.name, note: `${five.perClass} a class, valid for ${PACK.lasts}`, price: usd(PACK.perClassUsd[kindId] * PACK.classes), href: `/memberships?plan=${PACK.id}&type=${kindId}`, pack: true },
  ];
}
