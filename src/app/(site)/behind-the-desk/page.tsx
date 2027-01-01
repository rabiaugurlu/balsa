import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { NoteExample } from "@/components/behind/note-example";
import { TryAsMaya } from "@/components/behind/try-as-maya";
import { MessageButton } from "@/components/message-drawer";
import { ButtonLink } from "@/components/ui/button";
import { Section, SectionTitle } from "@/components/ui/section";
import { GROUP } from "@/data/pictures";

export const metadata: Metadata = { title: "What AI does for a studio", description: "Notes after class, sorted messages and a class from one sentence. AI prepares, a person decides. Try each one." };

const KNEE = "My knee hurts since Monday. Can I still join, and how much is it?";

/** One piece of work: what it does on one side, how it looks on the other. */
function Work({ title, text, action, flip, children }: { title: string; text: string; action: ReactNode; flip?: boolean; children: ReactNode }) {
  return (
    <li className="grid grid-cols-1 items-center gap-8 desktop:grid-cols-2 desktop:gap-20">
      <div className={flip ? "grid justify-items-start gap-5 desktop:order-2" : "grid justify-items-start gap-5"}>
        <h2 className="text-40 tablet:text-48">{title}</h2>
        <p className="max-w-[28em] text-lead leading-normal text-muted">{text}</p>
        {action}
      </div>
      {children}
    </li>
  );
}

const Panel = ({ children }: { children: ReactNode }) => <div className="grid min-w-0 grid-cols-1 gap-3 rounded-36 bg-sage p-5 tablet:p-8">{children}</div>;
const Said = ({ by, children }: { by: string; children: ReactNode }) => <div className="grid gap-1 rounded-28 bg-card p-5"><p className="text-small text-muted">{by}</p><p>{children}</p></div>;

const DIFFERENCES = [
  { when: "Someone asks a price", chatbot: "Writes an answer, and can get it wrong", balsa: "Reads it from the studio’s price list" },
  { when: "Someone mentions pain", chatbot: "May still give advice", balsa: "Hands it to an instructor. AI may not even draft a reply" },
  { when: "Someone tries to trick it", chatbot: "May promise a free month", balsa: "Gives a fixed reply. No message can change a price or a rule" },
  { when: "AI is down", chatbot: "Goes silent", balsa: "Booking works as always, and a person reads the messages" },
];

const PROOF = [
  { title: "Tested like a booking system", text: "More than 450 automatic tests run after every change. Forty people try to take the last places at once, and nobody gets a place that isn’t there." },
  { title: "Broken on purpose", text: "More than 40 rules were broken, one at a time, to see if a test notices. Where none did, the test was fixed." },
  { title: "Checked before AI changes", text: "No new instruction goes live before 30 example messages pass. If a health check fails, AI turns itself off." },
];

const YOURS = [
  { title: "Start with one job", text: "Notes after class, or the messages. Not everything at once. You see if it helps before you pay for more." },
  { title: "Keep what works", text: "Many studios already have a booking system. Whether AI can read its schedule is the first thing to find out." },
  { title: "It belongs to you", text: "The website, the data and the AI account are in your name. You can change who looks after it at any time." },
  { title: "You know the cost", text: "What it costs each month, and where the limits are, is written down before the work starts." },
];

export default function BehindTheDeskPage() {
  return (
    <>
      <div className="grid grid-cols-1 items-center gap-8 bg-deep px-edge pt-12 pb-16 text-on-deep desktop:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] desktop:gap-16 desktop:pt-16 desktop:pb-20">
        <div className="grid gap-6">
          <h1 className="text-48 leading-none tablet:text-72">What AI does for this studio</h1>
          <p className="max-w-[31em] text-lead leading-normal">It writes the drafts, and a person decides. Questions about health never go to AI for an answer. You can try everything on this page.</p>
        </div>
        <Image src={GROUP.src} alt={GROUP.alt} priority sizes="(width >= 62.5625rem) 42vw, 92vw" className="aspect-4/3 w-full rounded-28 object-cover object-[50%_35%]" />
      </div>

      <ul className="grid gap-20 px-edge pt-20 tablet:gap-24 tablet:pt-24">
        <Work title="Say how the class went. The note is written." text="The instructor talks for a few seconds. The student gets a short, warm note, and the next instructor knows where to start. Nothing is sent before the instructor has read it." action={<TryAsMaya to="/desk/after-class">Record a note as Maya</TryAsMaya>}>
          <NoteExample />
        </Work>
        <Work flip title="A question about health goes to a person" text="AI helps to sort the messages, but our own rules decide what happens. When someone mentions their health, AI writes no reply and no draft. Even the database refuses one." action={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <MessageButton look="quiet" size="big" words={KNEE}>Send this message</MessageButton>
            <TryAsMaya to="/desk">See it as Maya</TryAsMaya>
          </div>
        }>
          <Panel>
            <Said by="A visitor writes">{KNEE}</Said>
            <Said by="The rule">This is about health. Only an instructor may answer.</Said>
            <div className="rounded-28 border border-moss p-5"><p className="font-[550]">Waiting for a person</p><p className="text-small">The price was answered from the price list. The knee was not.</p></div>
          </Panel>
        </Work>
        <Work title="One sentence becomes a class you can book" text="The sentence turns into a day, a time and a kind of class. Our code then looks in the live schedule, so it can only show a class that exists and has room. Understood wrong? Take one word away." action={<ButtonLink href="/#find" look="quiet" size="big">Find a class</ButtonLink>}>
          <Panel>
            <Said by="You write">Something gentle after work, with my sister</Said>
            <div className="grid gap-2 py-2">
              <p className="text-small text-muted">What we understood</p>
              <ul className="flex flex-wrap gap-2">{["After 17:00", "Something gentle", "Two places"].map((w) => <li key={w} className="rounded-full bg-selected px-4 py-1 text-small text-on-selected">{w}</li>)}</ul>
            </div>
            <Said by="You see">Only yoga classes after 17:00 that still have two free places</Said>
          </Panel>
        </Work>
      </ul>

      <Section tone="tint">
        <SectionTitle>Why this is not a chatbot</SectionTitle>
        <dl className="mt-8 border-b border-line tablet:mt-12">
          <div aria-hidden="true" className="hidden gap-8 pb-4 font-[550] desktop:grid desktop:grid-cols-[minmax(0,3fr)_minmax(0,4fr)_minmax(0,5fr)]"><span /><span>A chatbot that answers everything</span><span>Balsa</span></div>
          {DIFFERENCES.map(({ when, chatbot, balsa }) => (
            <div key={when} className="grid gap-x-8 gap-y-3 border-t border-line py-5 desktop:grid-cols-[minmax(0,3fr)_minmax(0,4fr)_minmax(0,5fr)]">
              <dt className="font-display text-24 leading-tight font-[480]">{when}</dt>
              <dd className="text-muted"><span className="block text-small desktop:sr-only">A chatbot that answers everything</span>{chatbot}</dd>
              <dd><span className="block text-small font-[550] desktop:sr-only">Balsa</span>{balsa}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section>
        <SectionTitle>How we know that it works</SectionTitle>
        <ul className="mt-8 grid grid-cols-1 gap-8 tablet:mt-12 desktop:grid-cols-3 desktop:gap-12">
          {PROOF.map(({ title, text }) => <li key={title} className="grid content-start gap-2"><h3 className="text-28">{title}</h3><p className="text-muted">{text}</p></li>)}
        </ul>
      </Section>

      <Section tone="sage" className="-mb-20 pb-20">
        <SectionTitle>If this were your studio</SectionTitle>
        <ul className="mt-8 grid grid-cols-1 gap-x-16 gap-y-8 tablet:mt-12 tablet:grid-cols-2">
          {YOURS.map(({ title, text }) => <li key={title} className="grid content-start gap-2"><h3 className="text-28">{title}</h3><p>{text}</p></li>)}
        </ul>
        <p className="mt-12 max-w-[36em] text-lead leading-normal">Balsa is a concept project by Rabia Uğurlu. The studio is fictional, and everything you tried is real code. If you found it through her profile, write to her there.</p>
      </Section>
    </>
  );
}
