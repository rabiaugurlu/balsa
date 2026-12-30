"use client";

import { ButtonLink } from "./ui/button";
import { useWho } from "./use-who";

/** The card at the end of every page. A member has already been to a first class, so they get the schedule instead. */
export function FooterCard() {
  const member = useWho().role === "member";
  return (
    <section aria-labelledby="footer-card-title" className="mt-20 bg-linear-to-b from-sage from-50% to-deep to-50% px-3 tablet:px-edge">
      <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-6 rounded-28 bg-card p-6 tablet:rounded-36 tablet:px-12 tablet:py-12">
        <div className="grid gap-2">
          <h2 id="footer-card-title" className="text-40 tablet:text-48 wide:text-56">{member ? "Your next class" : "Your first class is free"}</h2>
          <p className="text-muted">{member ? "See what is on this week and save your spot." : "Thirty minutes, beginners only. No card needed."}</p>
        </div>
        <ButtonLink href={member ? "/schedule" : "/schedule?show=first"} className="w-full tablet:w-auto">{member ? "Open the schedule" : "See free class times"}</ButtonLink>
      </div>
    </section>
  );
}
