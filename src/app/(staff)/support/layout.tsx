import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StaffShell } from "@/components/desk/staff-shell";
import { call } from "@/lib/db";
import { onlyFor } from "@/lib/session";

export const metadata: Metadata = { title: { default: "Support", template: "%s | Support" } };

/** Support repairs the AI. It has no page with members, bookings or messages. */
export default async function SupportLayout({ children }: { children: ReactNode }) {
  const person = await onlyFor("support");
  const issues = await call("support_issues", { p_visit: person.visit });
  const links = [
    { href: "/support", label: "Issues", count: issues.filter((i) => i.status === "open").length },
    { href: "/support/model", label: "Model update" },
    { href: "/support/history", label: "History" },
  ];
  return <StaffShell place="Support" links={links} person={person}>{children}</StaffShell>;
}
