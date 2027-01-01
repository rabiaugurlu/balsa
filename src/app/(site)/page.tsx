import Image from "next/image";
import Link from "next/link";
import { ClassBrowser } from "@/components/class-browser";
import { BalsaStory } from "@/components/home/balsa-story";
import { FindMyClass } from "@/components/home/find-my-class";
import { FreeClass } from "@/components/home/free-class";
import { Hero } from "@/components/home/hero";
import { StudioMap } from "@/components/map";
import { PlanPicker } from "@/components/plan-picker";
import { ScheduleDown } from "@/components/schedule-down";
import { StartingPoints } from "@/components/starting-points";
import { ButtonAnchor, ButtonLink } from "@/components/ui/button";
import { Questions } from "@/components/ui/questions";
import { Section, SectionTitle } from "@/components/ui/section";
import { CLASS_PICTURES, PORTRAITS } from "@/data/pictures";
import { CONTACT } from "@/data/site";
import { CLASSES, INSTRUCTORS, type InstructorId } from "@/data/studio";
import { getSchedule } from "@/lib/schedule";
import { daysFrom, studioToday } from "@/lib/timetable";

// The page is built ahead of time and refreshed at most once a minute. A booking refreshes it at once.
export const revalidate = 60;

const QUESTIONS = [
  { q: "What should I wear?", a: "Anything you can stretch in. Reformer classes need grip socks, and you can buy a pair at the desk." },
  { q: "What if I need to cancel?", a: "It’s free up to 12 hours before. After that the class is charged." },
  { q: "What if I’m running late?", a: "Doors close 5 minutes after the start, so the room stays quiet." },
  { q: "What if the class is full?", a: "Join the waitlist. We email you if a spot opens." },
  { q: "Can I come if I’m pregnant or injured?", a: "Tell us before you book. An instructor will contact you." },
  { q: "Who answers my messages?", a: "AI answers simple questions from our schedule and price list. A person answers everything else, and an instructor always answers questions about your health." },
];

export default async function Home() {
  const slots = await getSchedule();
  const days = daysFrom(studioToday(), 7);
  const free = (slots ?? []).filter((s) => s.kind === "first" && s.left > 0 && s.bookable).slice(0, 3);
  const firstDay = slots?.[0]?.date;
  return (
    <>
      <Hero />
      <FreeClass slots={free} />
      <Section tone="sage" id="find"><FindMyClass slots={slots ?? []} look="home" /></Section>

      <Section>
        <SectionTitle>Where would you like to start?</SectionTitle>
        <StartingPoints
          points={[
            { title: "I’m new to this", text: "Come to a free first class. You need no experience.", action: "Pick a time", href: "#first" },
            { title: "I’ve done this before", text: "Go straight to this week’s classes and book a spot.", action: "See this week", href: "#week" },
            { title: "I have an injury", text: "Tell us about it first. An instructor will write back before you book.", action: "Message an instructor" },
          ]}
        />
      </Section>

      <Section>
        <SectionTitle aside={<ButtonLink href="/classes" look="text">Compare all classes</ButtonLink>}>Four classes, two ways to move</SectionTitle>
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-6 tablet:mt-12 tablet:gap-x-6 tablet:gap-y-12 desktop:grid-cols-4">
          {CLASSES.map((c) => (
            <li key={c.id}>
              <Link href={`/classes/${c.id}`} className="group grid gap-4">
                <div className="relative aspect-4/6 overflow-hidden rounded-28 bg-sage tablet:aspect-4/5 desktop:aspect-[4/5.4]">
                  <Image src={CLASS_PICTURES[c.id].src} alt={CLASS_PICTURES[c.id].alt} fill sizes="(width >= 62.5625rem) 24vw, 48vw" className="object-cover transition-transform duration-1000 group-hover:scale-104 dark:brightness-[.86]" />
                  <div className="absolute inset-x-0 bottom-0 bg-linear-to-b from-transparent to-[#1c2820]/88 to-60% px-4 pt-16 pb-4 text-on-deep tablet:px-6 tablet:pt-24 tablet:pb-6">
                    <h3 className="text-24 wide:text-28">{c.name}</h3>
                    <p className="text-small">{c.minutes} min, up to {c.places} people</p>
                  </div>
                </div>
                <p className="hidden text-muted tablet:block">{c.short}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="tint" id="week">
        {slots ? <ClassBrowser title="This week" slots={slots} days={days} startDay={firstDay} /> : <ScheduleDown />}
        <ButtonLink href="/schedule" look="text" className="mt-6">Open the full schedule</ButtonLink>
      </Section>

      <Section>
        <SectionTitle aside={<ButtonLink href="/instructors" look="text">All instructors</ButtonLink>}>Who you’ll meet</SectionTitle>
        <ul className="mt-8 grid grid-cols-1 gap-5 tablet:mt-12 tablet:grid-cols-3 tablet:gap-6">
          {(Object.keys(INSTRUCTORS) as InstructorId[]).map((id) => (
            <li key={id} className="grid grid-cols-[7.25rem_minmax(0,1fr)] items-center gap-5 tablet:block">
              <Image src={PORTRAITS[id]} alt="" sizes="(width >= 37.5625rem) 32vw, 14rem" className="aspect-4/5 rounded-16 object-cover object-[50%_20%] tablet:mb-5 tablet:rounded-28 dark:brightness-[.86]" />
              <div>
                <h3 className="text-24 tablet:text-28">{INSTRUCTORS[id].name}</h3>
                <p>{INSTRUCTORS[id].teaches}</p>
                <p className="text-muted">{INSTRUCTORS[id].note}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="sage"><PlanPicker title="Stay longer, pay less per class" /></Section>

      <Section className="grid grid-cols-1 gap-8 desktop:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] desktop:items-start desktop:gap-16">
        <SectionTitle>Questions</SectionTitle>
        <Questions items={QUESTIONS} />
      </Section>

      <BalsaStory />

      {/* The footer's card starts where this block ends, so there is no gap between them. */}
      <Section tone="sage" className="-mb-20 pb-16">
        <SectionTitle>Come and see the room</SectionTitle>
        <div className="mt-8 grid grid-cols-1 gap-8 tablet:gap-12 desktop:mt-12 desktop:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] desktop:items-center wide:gap-16">
          <StudioMap className="h-[19rem] w-full rounded-28 tablet:h-[27rem] tablet:rounded-36" />
          <div>
            <dl className="grid grid-cols-1 gap-5 tablet:grid-cols-2 desktop:grid-cols-1">
              {[
                ["12 Balsa Lane, Portland, Oregon", "Street parking is free after 18:00. Covered bike parking at the door."],
                ["Open every day, 07:00 to 21:00", "Come 10 minutes early the first time."],
                ["Showers, lockers, water and mats", "All free to use."],
              ].map(([name, text]) => (
                <div key={name}><dt className="font-display text-24 font-medium">{name}</dt><dd className="text-muted">{text}</dd></div>
              ))}
            </dl>
            <ButtonAnchor href={CONTACT.directions} look="text" className="mt-5">Get directions</ButtonAnchor>
          </div>
        </div>
      </Section>
    </>
  );
}
