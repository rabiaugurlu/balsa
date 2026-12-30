import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountPage } from "@/components/account-page";
import { LoginForm } from "@/components/login-form";
import { MessageButton } from "@/components/message-drawer";
import { currentPerson, HOME } from "@/lib/session";

export const metadata: Metadata = { title: "Log in" };

/** Only two of our own pages can ask to come back, so a link can never send someone to another website. */
const backTo = (next = "") => (/^\/(schedule|memberships)(\?[\w=&-]*)?$/.test(next) ? next : undefined);

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = backTo(String((await searchParams).next ?? ""));
  const person = await currentPerson();
  if (person) redirect(HOME[person.role]);
  return (
    <AccountPage title="Log in" text="See your classes, your plan and notes from your instructor.">
      <LoginForm next={next}>
        <div className="grid justify-items-start gap-1">
          <p>New here? <Link href="/join" className="font-[550] underline">Create an account</Link></p>
          <MessageButton>I forgot my password</MessageButton>
        </div>
      </LoginForm>
    </AccountPage>
  );
}
