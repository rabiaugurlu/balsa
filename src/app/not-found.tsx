import type { Metadata } from "next";
import { SiteShell } from "@/components/site-shell";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <SiteShell>
      <Notice title="This page is not here" text="The link may be old, or the address has a typo.">
        <ButtonLink href="/">Go to the home page</ButtonLink>
        <ButtonLink href="/classes" look="quiet" size="big">See the classes</ButtonLink>
      </Notice>
    </SiteShell>
  );
}
