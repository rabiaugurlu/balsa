import type { Metadata } from "next";
import { PlanPicker } from "@/components/plan-picker";
import { Questions } from "@/components/ui/questions";
import { PageIntro, Section, SectionTitle } from "@/components/ui/section";

export const metadata: Metadata = { title: "Memberships", description: "Classes for twice a week for 4, 8 or 12 weeks, or a year. The longer you stay, the less each class costs." };

const QUESTIONS = [
  { q: "Do I have to come twice a week?", a: "No. Come once this week and three times the next. You only need to use your classes before the plan ends." },
  { q: "How do I pay, and how do I book?", a: "Ask for a plan here and pay at the studio. The studio starts it, and you pick your classes on the schedule. There you see how many you have left instead of a price." },
  { q: "Can I pause my plan?", a: "Yes, for two weeks at a time. Tell us the day before, and your end date moves by the same two weeks." },
  { q: "What happens to classes I don’t use?", a: "They stay yours until the plan ends. With the one-year plan you get 8 new classes every month, and unused ones don’t move to the next month." },
  { q: "Can I stop early?", a: "Yes. We count the classes you took at the single price and give back the rest." },
  { q: "Can I try it first?", a: "Your first class is free. Take it before you choose a plan." },
];

type Props = { searchParams: Promise<{ plan?: string; type?: string }> };

/** /memberships?plan=one-year&type=mat-and-yoga opens with that plan chosen. */
export default async function MembershipsPage({ searchParams }: Props) {
  const { plan, type } = await searchParams;
  return (
    <>
      <div className="bg-sage pb-16 tablet:pb-20">
        <PageIntro title="Memberships">Every plan has enough classes for two a week. The longer you stay, the less each class costs.</PageIntro>
        <div className="px-edge pt-8"><PlanPicker title="Choose your plan" full startPlan={plan} startKind={type} /></div>
      </div>
      <Section>
        <SectionTitle>Before you start</SectionTitle>
        <div className="mt-5"><Questions items={QUESTIONS} /></div>
      </Section>
    </>
  );
}
