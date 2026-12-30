import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClassRow } from "@/components/class-row";
import { MessageButton } from "@/components/message-drawer";
import { ScheduleDown } from "@/components/schedule-down";
import { ButtonLink } from "@/components/ui/button";
import { CheckList } from "@/components/ui/check-list";
import { Facts } from "@/components/ui/facts";
import { Minutes } from "@/components/ui/minutes";
import { Section, SectionTitle } from "@/components/ui/section";
import { CLASS_PICTURES, PORTRAITS } from "@/data/pictures";
import { CLASSES, getClass, INSTRUCTORS, TELL_US_FIRST } from "@/data/studio";
import { cx } from "@/lib/cx";
import { usd } from "@/lib/money";
import { getSchedule } from "@/lib/schedule";
import { bookingLink } from "@/lib/timetable";

type Props = { params: Promise<{ id: string }> };

// The four pages are built ahead of time. Any other address is "not found".
export const revalidate = 60;
export const dynamicParams = false;
export const generateStaticParams = () => CLASSES.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getClass((await params).id);
  return { title: c?.name, description: c?.short };
}

export default async function ClassPage({ params }: Props) {
  const c = getClass((await params).id);
  if (!c) notFound();
  const instructor = INSTRUCTORS[c.instructor];
  const picture = CLASS_PICTURES[c.id];
  const slots = await getSchedule();
  const next = slots?.filter((s) => s.kind === c.id && s.bookable).slice(0, 4);
  const open = next?.find((s) => s.left > 0);

  return (
    <>
      <div className="grid grid-cols-1 gap-8 px-edge pt-8 tablet:pt-12 desktop:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] desktop:items-center desktop:gap-16">
        <div className="relative h-[20rem] overflow-hidden rounded-28 tablet:h-[31rem] tablet:rounded-36 desktop:h-[40rem]">
          <Image src={picture.src} alt={picture.alt} fill priority sizes="(width >= 62.5625rem) 45vw, 100vw" className="object-cover object-[50%_60%] dark:brightness-[.82]" />
        </div>
        <div className="grid gap-5">
          <nav aria-label="Other classes" className="flex flex-wrap gap-2">
            {CLASSES.map((other) => (
              <Link key={other.id} href={`/classes/${other.id}`} aria-current={other.id === c.id ? "page" : undefined} className={cx("inline-flex min-h-tap items-center rounded-full px-4 text-small font-medium", other.id === c.id ? "bg-selected text-on-selected" : "bg-sage hover:bg-line")}>{other.name}</Link>
            ))}
          </nav>
          <h1 className="text-48 tablet:text-64 wide:text-72">{c.name}</h1>
          <p className="text-lead text-muted">{c.short}</p>
          <p>{c.about}</p>
          <Facts className="grid grid-cols-2 gap-x-6 gap-y-4" items={[["Length", `${c.minutes} min`], ["Group", `Up to ${c.places} people`], ["One class", usd(c.priceUsd)], ["You use", c.uses]]} />
          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-3">
            <ButtonLink href={open ? bookingLink(open) : "/schedule"}>Book this class</ButtonLink>
            <ButtonLink href="/memberships" look="text">Pay less with a plan</ButtonLink>
          </div>
        </div>
      </div>

      <Section>
        <SectionTitle>How the class goes</SectionTitle>
        <div className="mt-8"><Minutes parts={c.parts} /></div>
      </Section>

      <Section className="grid grid-cols-1 gap-8 desktop:grid-cols-3 desktop:gap-12">
        <div className="grid content-start gap-3"><h2 className="text-28 font-[480]">It suits you if</h2><CheckList items={c.suits} /></div>
        <div className="grid content-start justify-items-start gap-3">
          <h2 className="text-28 font-[480]">Tell us first if</h2>
          <CheckList mark="note" items={TELL_US_FIRST} />
          <MessageButton>Message an instructor</MessageButton>
        </div>
        <div className="grid content-start gap-3"><h2 className="text-28 font-[480]">Bring</h2><p>{c.bring}</p></div>
      </Section>

      <Section>
        <SectionTitle aside={<ButtonLink href="/schedule" look="text">Open the full schedule</ButtonLink>}>This week’s classes</SectionTitle>
        <div className="mt-6">{next ? <ul>{next.map((s) => <ClassRow key={bookingLink(s)} slot={s} showDay />)}</ul> : <ScheduleDown />}</div>
      </Section>

      <Section className="grid grid-cols-1 gap-6 tablet:grid-cols-[18rem_minmax(0,1fr)] tablet:items-center tablet:gap-12 desktop:gap-16">
        <Image src={PORTRAITS[c.instructor]} alt="" sizes="20rem" className="aspect-4/5 w-full rounded-28 object-cover object-[50%_20%] dark:brightness-[.86]" />
        <div className="grid justify-items-start gap-4">
          <h2 className="text-40 tablet:text-48 wide:text-56">{instructor.name} teaches this class</h2>
          <p className="max-w-[32em]">{instructor.about}</p>
          <ButtonLink href="/instructors" look="text">Meet all three instructors</ButtonLink>
        </div>
      </Section>
    </>
  );
}
