"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

/** Shown when a page breaks. The visitor sees what to do, never the technical error. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("page_failed", error.digest ?? "no digest");
  }, [error]);

  return (
    <Notice title="This page did not load" text="Something went wrong on our side. Try again, or go back to the home page.">
      <Button onClick={reset}>Try again</Button>
      <ButtonLink href="/" look="quiet" size="big">Go to the home page</ButtonLink>
    </Notice>
  );
}
