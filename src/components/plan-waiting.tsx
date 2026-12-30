import { CONTACT } from "@/data/site";
import { cx } from "@/lib/cx";
import { CheckIcon } from "./ui/icons";

/** The way from asking for a plan to the first class. It says where you are and what to do next. */
export function PlanWaiting({ name, due }: { name: string; due: string }) {
  const steps = [
    { title: "Request sent", text: "The studio has it." },
    { title: `Pay ${due} at the studio`, text: `Say your name at the desk, ${CONTACT.address}. We are open every day from 07:00 to 21:00. Nothing is paid online.` },
    { title: "Pick your classes", text: "The studio starts your plan when you pay. Your classes then show up on this page." },
  ];
  return (
    <section className="grid gap-6 rounded-28 bg-sage p-6 tablet:rounded-36 tablet:p-8">
      <h2 className="text-32 tablet:text-40">{name}</h2>
      <ol className="grid grid-cols-1 gap-5 desktop:grid-cols-3 desktop:gap-8">
        {steps.map(({ title, text }, i) => (
          <li key={title} aria-current={i === 1 ? "step" : undefined} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4">
            <span aria-hidden="true" className={cx("grid size-control place-items-center rounded-full font-display text-24", i === 1 ? "bg-selected text-on-selected" : "bg-card")}>{i === 0 ? <CheckIcon /> : i + 1}</span>
            <div className="grid content-start gap-1 pt-2">
              <h3 className="font-body text-lead font-[550] tracking-normal">{title}{i === 0 && <span className="sr-only">, done</span>}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="text-small text-muted">This is a demo, so nobody is at the desk. Log out, look around as Maya, and start the plan yourself.</p>
    </section>
  );
}
