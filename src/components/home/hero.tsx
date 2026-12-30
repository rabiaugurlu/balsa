import { ButtonLink } from "@/components/ui/button";
import dayTall from "@/images/hero-tall.jpg";
import day from "@/images/hero.jpg";
import nightTall from "@/images/night-tall.jpg";
import night from "@/images/night.jpg";
import { HeroPicture } from "./hero-picture";
import { HeroVideo } from "./hero-video";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-deep text-on-deep desktop:h-[41rem] wide:h-[47.5rem]">
      <div className="relative z-10 grid max-w-[44rem] justify-items-start gap-5 px-edge pt-8 tablet:gap-6 tablet:pt-12 desktop:max-w-none desktop:pt-20 wide:pt-24">
        <h1 className="max-w-[9.5em] text-56 leading-none font-[320] tablet:text-72 desktop:text-56 wide:text-72">A calm room to get strong in</h1>
        <p className="max-w-[21em] tablet:text-lead desktop:max-w-[17em] wide:max-w-[21em]">Reformer pilates and yoga in small groups, in the middle of Portland.</p>
        <ButtonLink href="/schedule?show=first">Book your free first class</ButtonLink>
      </div>
      {/* On a phone and a tablet the picture stands under the words and fades in at the top. */}
      <div className="relative -mt-8 h-[30rem] mask-[linear-gradient(transparent,#000_24%)] tablet:h-[54rem] desktop:absolute desktop:inset-0 desktop:mt-0 desktop:h-auto desktop:mask-none">
        <HeroPicture wide={day} tall={dayTall} first className="absolute inset-0 dark:hidden" />
        <HeroPicture wide={night} tall={nightTall} first={false} className="absolute inset-0 hidden dark:block" />
        <HeroVideo />
        {/* On a small desktop the words reach the bright window, so the picture starts darker there. */}
        <div className="absolute inset-0 hidden bg-linear-to-r from-deep to-transparent to-50% desktop:max-wide:block" />
      </div>
    </section>
  );
}
