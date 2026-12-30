import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageIntro } from "@/components/ui/section";
import { PORTRAITS } from "@/data/pictures";
import { INSTRUCTORS, type InstructorId } from "@/data/studio";
import { getSchedule } from "@/lib/schedule";
import { bookingLink, leftText, shortDay, slotName } from "@/lib/timetable";

export const metadata: Metadata = { title: "Instructors", description: "Maya, Jonah and Lena teach every class at Balsa." };

export const revalidate = 60;

export default async function InstructorsPage() {
  const slots = (await getSchedule()) ?? [];
  return (
    <>
      <PageIntro title="The people who teach you">We are three instructors, so you will know us by name after a week. We learn yours too.</PageIntro>
      <div className="grid gap-16 px-edge pt-12 tablet:gap-20 tablet:pt-16">
        {(Object.keys(INSTRUCTORS) as InstructorId[]).map((id, i) => {
          const person = INSTRUCTORS[id];
          return (
            <article key={id} className="grid grid-cols-1 gap-6 desktop:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] desktop:items-center desktop:gap-20">
              <Image src={PORTRAITS[id]} alt={person.name} priority={i === 0} sizes="(width >= 62.5625rem) 45vw, 100vw" className={`aspect-4/5 w-full rounded-28 object-cover object-[50%_20%] tablet:aspect-square tablet:rounded-36 desktop:aspect-4/5 dark:brightness-[.86] ${i % 2 ? "desktop:order-2" : ""}`} />
              <div className="grid gap-4">
                <h2 className="text-40 tablet:text-48 wide:text-56">{person.name}</h2>
                <p className="text-lead font-[550]">{person.role}</p>
                <p className="max-w-[32em]">{person.about}</p>
                <p className="max-w-[32em] text-muted">{person.match}</p>
                {slots.length > 0 && <h3 className="mt-3 text-24 tablet:text-28">Next classes</h3>}
                <ul className="grid grid-cols-1 gap-3 tablet:grid-cols-3">
                  {slots.filter((s) => s.instructor === id && s.bookable).slice(0, 3).map((s) => (
                    <li key={bookingLink(s)} className="grid">
                      <Link href={bookingLink(s)} className="grid content-start rounded-16 border border-transparent bg-card px-4 py-4 leading-snug hover:border-moss">
                        <span className="font-display text-24">{shortDay(s.date)} {s.time}</span>
                        <span className="text-small">{slotName(s)}</span>
                        <span className="text-small text-muted">{leftText(s)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
