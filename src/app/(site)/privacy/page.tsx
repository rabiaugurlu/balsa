import type { Metadata } from "next";
import { Act } from "@/components/act";
import { Part, Policy } from "@/components/policy";
import { CONTACT } from "@/data/site";

export const metadata: Metadata = { title: "Privacy" };

// Keep this page true. When a step changes what is stored, change the words here too.
export default function PrivacyPage() {
  return (
    <Policy title="Privacy" intro="What we keep, who reads it, and how to have it removed.">
      <Part title="About this site"><p>Balsa is a concept project and the studio is fictional. You work in your own copy of the studio: nobody else sees what you send. It is deleted a week after you start. Please use a made-up name and email, and no real health details.</p></Part>
      <Part title="What we keep">
        <ul>
          <li>Your name and email, so we can hold your spot or answer you.</li>
          <li>The classes you book, the plan you ask for and the messages you write.</li>
          <li>If you make an account: your password as a scrambled code that nobody can read back.</li>
          <li>What you tell your instructor when you book, if you fill it in.</li>
        </ul>
      </Part>
      <Part title="Who reads it"><p>Maya and Jonah answer messages. Only your instructor reads what you tell us about your health when you book.</p></Part>
      <Part title="Where we use AI"><p>AI sorts messages, helps with simple questions and writes drafts that a person checks. The model is Google Gemini, so the text of your message goes to Google. AI never reads what you tell your instructor when you book. A voice recording is never kept.</p></Part>
      <Part title="On your device"><p>We remember if you chose light or dark. When you send something or log in, a cookie connects this browser to your copy of the studio. There are no tracking cookies.</p></Part>
      <Part title="Your choices">
        <p>You can delete everything you sent from this browser now: bookings, messages, plan requests, notes and your login.</p>
        <Act to="/api/forget" then="/" look="quiet" sure="Delete all of it? This can’t be undone.">Delete everything I sent</Act>
        <p>You can also write to <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.</p>
      </Part>
    </Policy>
  );
}
