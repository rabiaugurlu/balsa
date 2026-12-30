"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { post } from "@/lib/post";
import { Button } from "./ui/button";

type Props = Omit<ComponentProps<typeof Button>, "onClick"> & {
  /** A name from lib/actions, or a full path. */
  to: string;
  data?: object;
  /** Asks this first, for something that can't be undone. */
  sure?: string;
  /** Where to go after. Without it the page loads its data again. */
  then?: string;
};

/** A button that does one thing on the server and shows the answer. */
export function Act({ to, data = {}, sure, then, children, disabled, ...button }: Props) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "asking" | "busy">("idle");
  const [error, setError] = useState("");

  async function go() {
    setState("busy");
    setError("");
    const answer = await post(to.startsWith("/") ? to : `/api/do/${to}`, data);
    if (!answer.ok) {
      setState("idle");
      return setError(answer.error);
    }
    // A full load after a login change, so nothing of the old person stays on the screen.
    if (then) location.assign(then);
    else {
      router.refresh();
      setState("idle");
    }
  }

  if (state === "asking") {
    return (
      <span className="flex flex-wrap items-center gap-3">
        <span className="font-[550]">{sure}</span>
        <Button size="small" onClick={go}>Yes</Button>
        <Button look="quiet" onClick={() => setState("idle")}>No</Button>
      </span>
    );
  }
  return (
    <span className="grid justify-items-start gap-2">
      <Button {...button} disabled={disabled || state === "busy"} onClick={() => (sure ? setState("asking") : go())}>{children}</Button>
      {error && <span role="alert" className="text-small text-error">{error}</span>}
    </span>
  );
}
