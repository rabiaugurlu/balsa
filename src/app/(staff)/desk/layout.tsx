import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StaffShell } from "@/components/desk/staff-shell";
import { deskMessages, deskNotes } from "@/lib/desk";
import { onlyFor } from "@/lib/session";

export const metadata: Metadata = { title: { default: "Front Desk", template: "%s | Front Desk" } };

export default async function DeskLayout({ children }: { children: ReactNode }) {
  // Every page below checks again: a layout is not a lock.
  const person = await onlyFor("owner", "instructor");
  const [messages, notes] = await Promise.all([deskMessages(person.visit), deskNotes(person.visit, person.instructor)]);
  const links = [
    { href: "/desk", label: "Messages", count: messages.filter((m) => m.status === "waiting" || m.status === "passed").length },
    { href: "/desk/after-class", label: "After class", count: notes.filter((n) => !n.sent).length },
    { href: "/desk/today", label: "Today" },
    ...(person.role === "owner" ? [{ href: "/desk/ai-check", label: "AI check" }, { href: "/desk/settings", label: "Settings" }] : []),
  ];
  return <StaffShell place="Front Desk" links={links} person={person}>{children}</StaffShell>;
}
