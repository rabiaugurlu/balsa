import Image from "next/image";
import darkTall from "@/images/letters-dark-tall.jpg";
import dark from "@/images/letters-dark.jpg";
import lightTall from "@/images/letters-tall.jpg";
import light from "@/images/letters.jpg";
import { BalsaLetters } from "./balsa-letters";

const ALT = "Maya in a side stretch on a mat, inside an arch of light on a dark green wall";
const TALL = "w-full mask-[linear-gradient(#000_84%,transparent)] desktop:hidden";
const WIDE = "absolute inset-0 hidden size-full object-cover object-[100%_60%]";

export function BalsaStory() {
  return (
    <section className="relative mx-3 mt-20 overflow-hidden rounded-28 bg-wall text-on-deep tablet:mx-6 tablet:rounded-36 desktop:mx-8 desktop:flex desktop:min-h-[40rem] desktop:items-center">
      <Image src={lightTall} alt={ALT} sizes="100vw" className={`${TALL} dark:hidden`} />
      <Image src={darkTall} alt={ALT} sizes="100vw" className={`${TALL} hidden dark:block desktop:dark:hidden`} />
      <Image src={light} alt={ALT} sizes="100vw" className={`${WIDE} desktop:block dark:hidden`} />
      <Image src={dark} alt={ALT} sizes="100vw" className={`${WIDE} desktop:dark:block`} />
      <div aria-hidden="true" className="absolute inset-0 hidden bg-linear-to-r from-wall from-0% via-wall/88 via-34% to-transparent to-56% desktop:block" />
      <div className="relative px-5 pt-2 pb-8 tablet:px-8 tablet:pb-12 desktop:w-[54%] desktop:py-12 wide:pl-16">
        <h2 className="text-40 tablet:text-48 wide:text-56">Light, steady, still</h2>
        <BalsaLetters />
      </div>
    </section>
  );
}
