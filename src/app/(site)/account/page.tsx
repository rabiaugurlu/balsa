import type { Metadata } from "next";
import { Act } from "@/components/act";
import { NameForm, PasswordForm } from "@/components/account-changes";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { onlyFor } from "@/lib/session";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const person = await onlyFor("member");
  return (
    <div className="grid gap-8 px-edge pt-12 tablet:gap-12 tablet:pt-20">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="grid gap-3">
          <h1 className="text-48 tablet:text-64 desktop:text-72">Account</h1>
          <p className="text-lead wrap-anywhere text-muted">{person.email}</p>
        </div>
        <ButtonLink href="/my-classes" look="quiet">My classes</ButtonLink>
      </div>
      {!person.own && <p className="rounded-28 bg-sage p-6">This demo account is shared by everyone, so its name and password can’t change. Make your own account to try this page.</p>}
      <div className="grid grid-cols-1 gap-5 desktop:grid-cols-2 desktop:items-start">
        <Card className="grid gap-5">
          <h2 className="text-32">Your name</h2>
          <NameForm name={person.name} locked={!person.own} />
        </Card>
        <Card className="grid gap-5">
          <h2 className="text-32">Password</h2>
          <PasswordForm email={person.email} locked={!person.own} />
        </Card>
        <Card className="grid justify-items-start gap-3 desktop:col-span-2">
          <h2 className="text-32">Delete everything</h2>
          <p className="text-muted">Your account, bookings, plan, messages and notes. It can’t be undone.</p>
          <Act to="/api/forget" then="/" look="quiet" sure="Delete all of it?">Delete my account</Act>
        </Card>
      </div>
    </div>
  );
}
