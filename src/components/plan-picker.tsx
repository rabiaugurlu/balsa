"use client";

import { useRef, useState } from "react";
import { FOR_SALE, PACK, PLAN_KINDS, PLANS, type PlanKind } from "@/data/plans";
import { cx } from "@/lib/cx";
import { planPrices, singles } from "@/lib/plans";
import { PlanForm } from "./plan-form";
import { Button, ButtonLink } from "./ui/button";
import { CheckList } from "./ui/check-list";
import { Chip } from "./ui/chip";
import { SectionTitle } from "./ui/section";

/** Choose a kind and a length, and see the price. `full` adds what the plan includes. */
type Props = { title: string; full?: boolean; startPlan?: string; startKind?: string };

export function PlanPicker({ title, full = false, startPlan, startKind }: Props) {
  // The start values can come from the address bar, so they are only used if we know them.
  const [kind, setKind] = useState<PlanKind>((startPlan !== PACK.id && PLAN_KINDS.find((k) => k.id === startKind)?.id) || "reformer");
  const [planId, setPlanId] = useState((full ? FOR_SALE : PLANS).find((p) => p.id === startPlan)?.id ?? "12-weeks");
  const [asking, setAsking] = useState(false);
  const details = useRef<HTMLDivElement>(null);
  const plan = FOR_SALE.find((p) => p.id === planId)!;
  const isPack = plan.id === PACK.id;
  const prices = planPrices(planId, kind);
  const planName = plan.months ? "one year" : isPack ? "five classes" : plan.name;

  /** Another choice starts from the beginning, so an open form never belongs to the wrong plan. */
  function choose(id: string, forKind = kind) {
    setPlanId(id);
    setKind(forKind);
    setAsking(false);
  }

  return (
    <div>
      <SectionTitle
        aside={
          <div role="group" aria-label="Class type" className="flex flex-wrap gap-2">
            {PLAN_KINDS.map((k) => <Chip key={k.id} on={k.id === kind} onClick={() => choose(isPack ? "12-weeks" : planId, k.id)} surface="card">{k.label}</Chip>)}
          </div>
        }
      >
        {title}
      </SectionTitle>

      <div role="group" aria-label="Length" className="mt-8 grid grid-cols-2 rounded-28 bg-card p-2 tablet:rounded-36 tablet:p-3 desktop:mt-12 desktop:grid-cols-4">
        {PLANS.map((p) => {
          const price = planPrices(p.id, kind);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === planId}
              onClick={() => choose(p.id)}
              className={cx("grid content-start gap-1 rounded-28 px-4 py-6 text-left text-small tablet:px-6 tablet:py-8", p.id === planId && "bg-selected text-on-selected")}
            >
              <span className="text-lead font-[550]">{p.name}</span>
              <span>{p.months ? `${p.classes / p.months} classes a month` : `${p.classes} classes`}</span>
              <span className="mt-3 font-display text-40 leading-tight font-[320] tablet:mt-5 tablet:text-48 wide:text-56">{price.perClass}</span>
              <span>a class</span>
              <span>{price.pay}</span>
            </button>
          );
        })}
      </div>

      {full ? (
        <div ref={details} className={cx("scroll-mt-6 mt-4 grid grid-cols-1 gap-8 rounded-28 bg-card p-6 tablet:rounded-36 tablet:p-12 desktop:gap-12", asking ? "desktop:grid-cols-2 desktop:items-start" : "desktop:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] desktop:items-center")}>
          <div aria-live="polite" className="grid gap-2">
            <h2 className="text-32 tablet:text-40">{plan.name}, {PLAN_KINDS.find((k) => k.id === kind)!.label}</h2>
            <p className="text-lead font-[550]">{prices.pay}{plan.months ? `, for ${plan.months} months` : ""}</p>
            <p className="text-muted">You save {prices.saves} compared with single classes.</p>
            {asking && <p className="text-muted">Nothing is charged online. You pay at the desk on your first visit.</p>}
          </div>
          {!asking && <CheckList
            items={isPack ? ["Use them for any class", `Valid for ${plan.lasts}`, `Book up to ${plan.bookDaysAhead} days ahead`] : [
              plan.months ? "8 new classes every month" : "Come when you like, about twice a week",
              `Book up to ${plan.bookDaysAhead} days ahead`,
              "Pause for two weeks whenever you need",
              `Bring a friend ${plan.friend}`,
              kind === "reformer" ? "Swap any class for mat or yoga" : "Switch between mat and yoga as you like",
            ]}
          />}
          {asking
            ? <PlanForm key={`${planId} ${kind}`} plan={planId} classType={kind} onBack={() => setAsking(false)} />
            : <Button onClick={() => setAsking(true)}>Start with {planName}</Button>}
        </div>
      ) : (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-12 gap-y-5">
          <p className="text-muted">You can pause any plan for two weeks.</p>
          <ButtonLink href={`/memberships?plan=${planId}&type=${kind}`} className="w-full tablet:w-auto">Choose {planName}</ButtonLink>
        </div>
      )}

      {full && <h2 className="mt-16 text-32 tablet:text-40">Or pay as you go</h2>}
      <ul className="mt-8 grid grid-cols-1 gap-3 tablet:grid-cols-2 tablet:gap-4">
        {singles(kind).map((s) => (
          <li key={s.name} className="flex items-center gap-4 rounded-28 bg-card px-5 py-5 tablet:px-6">
            <p className="mr-auto grid leading-snug"><strong className="font-[550]">{s.name}</strong><span className="text-small text-muted">{s.note}</span></p>
            <span className="font-display text-32 leading-none wide:text-40">{s.price}</span>
            {s.pack && full
              ? <Button look="quiet" size="tight" aria-label={`Choose ${s.name}`} onClick={() => { choose(PACK.id, "reformer"); details.current?.scrollIntoView({ block: "center" }); }}>Choose</Button>
              : <ButtonLink href={s.href} look="quiet" aria-label={`${s.pack ? "Choose" : "Book"} ${s.name}, ${s.note}`} size="tight">{s.pack ? "Choose" : "Book"}</ButtonLink>}
          </li>
        ))}
      </ul>
    </div>
  );
}
