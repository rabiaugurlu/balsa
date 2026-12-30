import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { StartingPoints } from "@/components/starting-points";
import { ButtonLink } from "@/components/ui/button";
import { Facts } from "@/components/ui/facts";
import { PageIntro, Section, SectionTitle } from "@/components/ui/section";
import { CLASS_PICTURES } from "@/data/pictures";
import { CLASSES, INSTRUCTORS } from "@/data/studio";
import { usd } from "@/lib/money";

export const metadata: Metadata = { title: "Classes", description: "Reformer Pilates, Mat Pilates, Slow Flow Yoga and Restorative Yoga in small groups." };

export default function ClassesPage() {
  return (
    <>
      <PageIntro title="Four classes, two ways to move">
        Pilates builds strength around your centre. Yoga gives you room to breathe. Most people start with one and end up doing both.
      </PageIntro>
      <p className="flex flex-wrap items-center gap-x-6 gap-y-3 px-edge pt-6"><ButtonLink href="/schedule?show=first">See free class times</ButtonLink><span className="text-muted">Your first class is free, thirty minutes for beginners.</span></p>
      <div className="grid gap-16 px-edge pt-12 tablet:gap-20 tablet:pt-16">
        {CLASSES.map((c, i) => (
          <article key={c.id} className="group/row grid grid-cols-1 gap-6 desktop:grid-cols-2 desktop:items-center desktop:gap-16">
            {/* The title below is the link that is read out. This one is for people who tap the picture. */}
            <Link href={`/classes/${c.id}`} tabIndex={-1} aria-hidden="true" className={`relative block h-[20rem] overflow-hidden rounded-28 tablet:h-[31rem] tablet:rounded-36 desktop:h-[28rem] ${i % 2 ? "desktop:order-2" : ""}`}>
              <Image src={CLASS_PICTURES[c.id].src} alt="" fill priority={i === 0} sizes="(width >= 62.5625rem) 50vw, 100vw" className="object-cover object-[50%_60%] dark:brightness-[.82]" />
            </Link>
            <div className="grid gap-4">
              <h2 className="text-40 tablet:text-48 wide:text-56">{c.name}</h2>
              <p className="text-lead font-[550]">{c.short}</p>
              <p>{c.about}</p>
              <p className="text-muted">{c.goodFor}</p>
              <Facts items={[["Length", `${c.minutes} min`], ["Group", `Up to ${c.places} people`], ["One class", usd(c.priceUsd)], ["With", INSTRUCTORS[c.instructor].name]]} />
              <div className="mt-2 flex flex-wrap gap-3">
                <ButtonLink href={`/classes/${c.id}`} size="small" aria-label={`See the class: ${c.name}`}>See the class</ButtonLink>
                <ButtonLink href="/schedule" look="quiet" aria-label={`See this week’s times: ${c.name}`}>See this week’s times</ButtonLink>
              </div>
            </div>
          </article>
        ))}
      </div>
      <Section>
        <SectionTitle>Not sure which one?</SectionTitle>
        <StartingPoints
          points={[
            { title: "I want to feel stronger", text: "Start with Mat Pilates. Move to the reformer when you like.", action: "Mat Pilates", href: "/classes/mat" },
            { title: "I want to slow down", text: "Restorative Yoga. Long, supported poses and no rush.", action: "Restorative Yoga", href: "/classes/restorative" },
            { title: "Something hurts", text: "Tell us first. An instructor writes back before you book.", action: "Message an instructor" },
          ]}
        />
      </Section>
    </>
  );
}
