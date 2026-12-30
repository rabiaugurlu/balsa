import type { Metadata } from "next";
import { Part, Policy } from "@/components/policy";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <Policy title="Terms" intro="The rules for booking, cancelling and plans.">
      <Part title="About this site"><p>Balsa is a concept project. You can try a booking, but no real class takes place and nothing is paid.</p></Part>
      <Part title="Booking"><p>You book online with an account, so you can always see and cancel your classes. You pay at the desk. A new student’s first class is free, once per person.</p></Part>
      <Part title="Plans and packs"><p>A plan starts when you have paid at the desk. You can use the classes on any day until it ends. The one-year plan gives 8 classes a month, and unused ones don’t move to the next month. Five classes are valid for three months.</p></Part>
      <Part title="Cancelling"><p>Moving or cancelling is free up to 12 hours before class. After that the class is charged. The studio can make an exception.</p></Part>
      <Part title="Waitlist"><p>If a spot opens, we email the next person in line. You only pay if you get a spot and come.</p></Part>
      <Part title="Booking with an AI assistant"><p>Your assistant can search and hold a spot for five minutes. Nothing is booked until you confirm it.</p></Part>
    </Policy>
  );
}
