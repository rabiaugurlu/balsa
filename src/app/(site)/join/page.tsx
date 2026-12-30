import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/account-form";
import { AccountPage } from "@/components/account-page";
import { currentPerson, HOME } from "@/lib/session";

export const metadata: Metadata = { title: "Create an account" };

export default async function JoinPage() {
  const person = await currentPerson();
  if (person) redirect(HOME[person.role]);
  return (
    <AccountPage title="Create an account" text="See your classes, cancel in one step, and use your plan when you book.">
      <AccountForm />
    </AccountPage>
  );
}
