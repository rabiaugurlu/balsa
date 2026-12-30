"use client";

import { useSyncExternalStore } from "react";

const PLACES: Record<string, [string, string]> = {
  member: ["/my-classes", "My classes"],
  owner: ["/desk", "Front Desk"],
  instructor: ["/desk", "Front Desk"],
  support: ["/support", "Support"],
};

/** A small cookie with a role and a first name. It only changes how the page looks; the server always checks the real login. */
const readWho = () => new URLSearchParams(document.cookie.replaceAll("; ", "&").replaceAll("+", "%2B")).get("balsa_who") ?? "";
const CHANGED = "balsa-who";
const listen = (tell: () => void) => {
  addEventListener(CHANGED, tell);
  return () => removeEventListener(CHANGED, tell);
};

/** Call this after a request that can log someone in, so the header knows without a new page. */
export const whoChanged = () => dispatchEvent(new Event(CHANGED));

/** `href` and `label` lead to this person's own page, or to the login. `name` is empty when nobody is logged in. */
export function useWho() {
  const [role, ...rest] = useSyncExternalStore(listen, readWho, () => "").split(".");
  const known = PLACES[role];
  const [href, label] = known ?? ["/login", "Log in"];
  return { role, name: known ? rest.join(".") : "", href, label };
}
