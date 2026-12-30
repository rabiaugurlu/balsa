import type { Metadata } from "next";
import Link from "next/link";
import { Part, Policy } from "@/components/policy";
import { CONTACT } from "@/data/site";

export const metadata: Metadata = { title: "Accessibility" };

export default function AccessibilityPage() {
  return (
    <Policy title="Accessibility" intro="How the site and the studio work for you, and what to do if something is in your way.">
      <Part title="On this site">
        <ul>
          <li>You can use everything with a keyboard, and you can see where you are.</li>
          <li>Text can be enlarged to 200% without losing anything.</li>
          <li>Videos have no sound and can be paused. They stay still if your device asks for less motion.</li>
          <li>There is a light and a dark version.</li>
        </ul>
        <p>Our goal is WCAG 2.2, level AA. An automatic check runs on every page after each change. Automatic checks don’t find everything, so tell us what we missed.</p>
      </Part>
      <Part title="At the studio"><p>See <Link href="/visit">Visit</Link> for the entrance and access. Tell us before your first class if you need anything set up.</p></Part>
      <Part title="Something not working?"><p>Write to <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or call <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>. Tell us the page and what happened.</p></Part>
    </Policy>
  );
}
