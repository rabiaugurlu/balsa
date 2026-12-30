import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { Section, SectionTitle } from "@/components/ui/section";
import { CLASS_PICTURES, GROUP, PORTRAITS } from "@/data/pictures";
import { getClass, INSTRUCTORS, VALUES, type InstructorId } from "@/data/studio";

export const metadata: Metadata = { title: "About", description: "Why a small studio in Portland is named after one of the lightest woods there is." };

const PICTURE = "aspect-4/3 w-full rounded-28 object-cover dark:brightness-[.85]";

function Reason({ number, title, text, picture, children }: { number: number; title: string; text: string; picture: React.ReactNode; children?: React.ReactNode }) {
  return (
    <li className="grid content-start gap-4 tablet:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] tablet:items-center tablet:gap-8 desktop:grid-cols-1 desktop:gap-5">
      {picture}
      <div className="grid justify-items-start gap-3">
        <div className="flex items-center gap-4">
          <span className="font-display text-92 leading-none font-[290] text-moss wide:text-112">{number}</span>
          <h3 className="max-w-[9em] text-24 wide:text-28">{title}</h3>
        </div>
        <p className="text-muted">{text}</p>
        {children}
      </div>
    </li>
  );
}

export default function AboutPage() {
  return (
    <>
      <div className="grid grid-cols-1 gap-8 px-edge pt-12 tablet:pt-16 desktop:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] desktop:items-center desktop:gap-16">
        <div className="grid gap-5">
          <h1 className="text-48 tablet:text-64 wide:text-72">Why we are called Balsa</h1>
          <p className="max-w-[33em] text-lead leading-normal text-muted">Balsa is one of the lightest woods there is. It is also strong for its weight, which is why people build wings and boats with it.</p>
          <p className="max-w-[33em]">We liked that idea for a body: light on its feet, and stronger than it looks. So we built a small studio around it, with wooden reformers, green walls and big windows.</p>
        </div>
        <Image src={GROUP.src} alt={GROUP.alt} priority sizes="(width >= 62.5625rem) 50vw, 100vw" className="w-full rounded-28 tablet:rounded-36 dark:brightness-[.86]" />
      </div>

      <Section tone="sage">
        <SectionTitle>Small on purpose</SectionTitle>
        <ul className="mt-8 grid grid-cols-1 gap-12 desktop:mt-12 desktop:grid-cols-3 desktop:gap-8">
          <Reason number={getClass("reformer")!.places} title="people at most in a reformer class" text="Your instructor can see you the whole time, and help before something feels wrong." picture={<Image src={CLASS_PICTURES.reformer.src} alt="" sizes="(width >= 62.5625rem) 32vw, 90vw" className={PICTURE} />} />
          <Reason
            number={Object.keys(INSTRUCTORS).length}
            title="instructors teach every class"
            text="Maya, Jonah and Lena. They know your name, and what you worked on last time."
            picture={<div className="grid grid-cols-3 gap-2">{(Object.keys(PORTRAITS) as InstructorId[]).map((id) => <Image key={id} src={PORTRAITS[id]} alt={INSTRUCTORS[id].name} sizes="(width >= 62.5625rem) 11vw, 30vw" className="aspect-[4/9.4] h-full rounded-16 object-cover object-[50%_20%] tablet:rounded-28 dark:brightness-[.85]" />)}</div>}
          >
            <ButtonLink href="/instructors" look="text">Meet them</ButtonLink>
          </Reason>
          <Reason number={1} title="easier option for every move" text="You hear it before you need it, so nobody is singled out." picture={<Image src={CLASS_PICTURES["slow-flow"].src} alt="" sizes="(width >= 62.5625rem) 32vw, 90vw" className={PICTURE} />} />
        </ul>
      </Section>

      <Section className="grid grid-cols-1 gap-8 desktop:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] desktop:items-center desktop:gap-16">
        <div className="grid gap-4">
          <h2 className="text-40 tablet:text-48 wide:text-56">What the five letters stand for</h2>
          <p className="text-lead text-muted">The same five things, in every class.</p>
        </div>
        <ol className="border-t border-line">
          {VALUES.map(({ name, line }) => (
            <li key={name} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-5 border-b border-line py-3 tablet:grid-cols-[6rem_minmax(0,3fr)_minmax(0,5fr)]">
              <span aria-hidden="true" className="row-span-2 font-display text-64 leading-none font-light text-moss tablet:row-span-1 tablet:text-92">{name[0]}</span>
              <h3 className="self-end text-28 font-normal tablet:self-center tablet:text-32">{name}</h3>
              <p className="text-muted">{line}</p>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
