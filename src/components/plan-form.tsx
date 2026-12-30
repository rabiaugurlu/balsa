"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { post } from "@/lib/post";
import { AccountFields, nobody } from "./account-fields";
import { Button, ButtonLink } from "./ui/button";
import { useWho, whoChanged } from "./use-who";

/** Asks for a plan. Nothing is paid here: the studio starts it when the payment is in. */
export function PlanForm({ plan, classType, onBack }: { plan: string; classType: string; onBack: () => void }) {
  const member = useWho().role === "member"; // the server then uses the account
  const [person, setPerson] = useState(nobody);
  const [state, setState] = useState<{ step: "write" | "sending" | "sent"; error?: string; field?: string }>({ step: "write" });

  // The form is gone, so the answer gets the focus. On a phone that also brings it back into view.
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (state.step === "sent") title.current?.focus(); }, [state.step]);

  async function send(event: FormEvent) {
    event.preventDefault();
    setState({ step: "sending" });
    const answer = await post("/api/plan", { plan, classType, ...(member ? {} : person) });
    whoChanged(); // the account can be new
    setState(answer.ok ? { step: "sent" } : { step: "write", error: answer.error, field: answer.field });
  }

  if (state.step === "sent") {
    return (
      <div className="grid justify-items-start gap-4">
        <h3 ref={title} tabIndex={-1} className="scroll-mt-20 text-28 outline-none tablet:text-32">We have your request</h3>
        <p className="text-muted">Next, pay at the studio. Your account shows each step, and your classes as soon as the plan starts.</p>
        <ButtonLink href="/my-classes">See the next step</ButtonLink>
      </div>
    );
  }

  const on = (field: string) => (state.field === field ? state.error : undefined);
  return (
    <form onSubmit={send} noValidate className="grid gap-5">
      {member ? <p>We use the name and email of your account.</p> : <AccountFields person={person} setPerson={setPerson} on={on} next={`/memberships?plan=${plan}&type=${classType}`} />}
      {state.error && !["name", "email", "password"].includes(state.field ?? "") && <p role="alert" className="font-[550] text-error">{state.error}</p>}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button type="submit" disabled={state.step === "sending"}>{member ? "Send my request" : "Create account and ask"}</Button>
        <Button look="text" onClick={onBack}>Change the plan</Button>
      </div>
    </form>
  );
}
