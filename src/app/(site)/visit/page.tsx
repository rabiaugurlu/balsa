import type { Metadata } from "next";
import Image from "next/image";
import { StudioMap } from "@/components/map";
import { MessageButton } from "@/components/message-drawer";
import { ContactLink } from "@/components/contact-link";
import { ButtonAnchor, buttonStyle, ButtonLink } from "@/components/ui/button";
import { PageIntro, Section, SectionTitle } from "@/components/ui/section";
import { DOOR } from "@/data/pictures";
import { CONTACT } from "@/data/site";

export const metadata: Metadata = { title: "Visit", description: "How to find the studio, what happens on your first visit, and access." };

const WAYS = [
  ["By bus or tram", "The nearest stop is four minutes away on foot. The path is flat and lit."],
  ["By bike", "Ride your own bike and lock it under cover by the door. There is room for twelve."],
  ["By car", "Street parking is free after 18:00. Before that, allow ten minutes to find a spot."],
];
const STEPS = [
  ["Look for the green wall", "Come 10 minutes early. We show you around and you choose a locker."],
  ["Change and leave your things", "Showers, lockers, water and mats are free to use."],
  ["Meet your instructor", "Tell them how you feel that day. They set up your reformer."],
];
const GOOD_TO_KNOW = [
  ["No steps", "The entrance is level with the street, and the doors are 90 cm wide."],
  ["Showers and lockers", "Free to use. Towels are there, so you can go straight to work."],
  ["Wheelchair access", "One shower and one toilet are fully accessible."],
  ["Mats and blocks", "All here and cleaned after each class. Bring your own if you like."],
];

export default function VisitPage() {
  return (
    <>
      <PageIntro title="Come and see the room">{CONTACT.address}. We are open every day from 07:00 to 21:00.</PageIntro>
      <div className="flex flex-wrap gap-3 px-edge pt-6">
        <ButtonAnchor href={CONTACT.directions}>Get directions</ButtonAnchor>
        <ContactLink to="phone" className={buttonStyle({ look: "quiet", size: "big" })}>Call {CONTACT.phone}</ContactLink>
      </div>
      <div className="px-edge pt-8 tablet:pt-12"><StudioMap className="h-[19rem] w-full rounded-28 tablet:h-[32rem] tablet:rounded-36" /></div>

      <Section className="grid grid-cols-1 gap-6 tablet:grid-cols-3 tablet:gap-8 desktop:gap-12">
        <h2 className="sr-only">How to get here</h2>
        {WAYS.map(([name, text]) => <div key={name}><h3 className="mb-2 text-24 tablet:text-28">{name}</h3><p className="text-muted">{text}</p></div>)}
      </Section>

      <Section className="grid grid-cols-1 gap-8 desktop:grid-cols-2 desktop:items-center desktop:gap-20">
        <Image src={DOOR.src} alt={DOOR.alt} sizes="(width >= 62.5625rem) 50vw, 100vw" className="h-[20rem] w-full rounded-28 object-cover object-[30%_50%] tablet:h-[31rem] tablet:rounded-36 desktop:h-[37rem] dark:brightness-[.82]" />
        <div>
          <h2 className="text-40 tablet:text-48 wide:text-56">Your first visit</h2>
          <ol className="mt-6 mb-8">
            {STEPS.map(([name, text], i) => (
              <li key={name} className="grid grid-cols-[3.75rem_minmax(0,1fr)] border-b border-line py-4">
                <span aria-hidden="true" className="row-span-2 font-display text-48 leading-none font-light">{i + 1}</span>
                <strong className="text-lead font-[550]">{name}</strong>
                <p className="text-muted">{text}</p>
              </li>
            ))}
          </ol>
          <ButtonLink href="/schedule?show=first">See free class times</ButtonLink>
        </div>
      </Section>

      <Section>
        <SectionTitle>Good to know</SectionTitle>
        <dl className="mt-8 mb-4 grid gap-x-8 tablet:grid-cols-2 wide:grid-cols-4">
          {GOOD_TO_KNOW.map(([name, text]) => <div key={name} className="border-t border-line py-5"><dt className="mb-1 font-display text-24 font-[480]">{name}</dt><dd className="text-muted">{text}</dd></div>)}
        </dl>
        <MessageButton>Ask us something else</MessageButton>
      </Section>
    </>
  );
}
