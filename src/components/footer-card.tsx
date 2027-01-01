"use client";

import { usePathname } from "next/navigation";
import { ButtonLink } from "./ui/button";
import { useWho } from "./use-who";

const CARDS = {
  visitor: { title: "Your first class is free", text: "Thirty minutes, beginners only. No card needed.", href: "/schedule?show=first", action: "See free class times" },
  member: { title: "Your next class", text: "See what is on this week and save your spot.", href: "/schedule", action: "Open the schedule" },
  owner: { title: "See it from every side", text: "Look around as the owner, an instructor or a member. No password needed.", href: "/login", action: "Choose a person" },
};

/** The card at the end of every page. A member has already been to a first class, and a studio owner does not come for one. */
export function FooterCard() {
  const who = useWho().role;
  const card = CARDS[usePathname() === "/behind-the-desk" ? "owner" : who === "member" ? "member" : "visitor"];
  return (
    <section aria-labelledby="footer-card-title" className="mt-20 bg-linear-to-b from-sage from-50% to-deep to-50% px-3 tablet:px-edge">
      <div className="flex flex-wrap items-center justify-between gap-x-12 gap-y-6 rounded-28 bg-card p-6 tablet:rounded-36 tablet:px-12 tablet:py-12">
        <div className="grid gap-2">
          <h2 id="footer-card-title" className="text-40 tablet:text-48 wide:text-56">{card.title}</h2>
          <p className="text-muted">{card.text}</p>
        </div>
        <ButtonLink href={card.href} className="w-full tablet:w-auto">{card.action}</ButtonLink>
      </div>
    </section>
  );
}
