import Link from "next/link";
import { AccountLink } from "./account-link";
import { Logo } from "./logo";
import { MenuLinks } from "./menu-links";
import { MessageTrigger } from "./message-drawer";
import { PhoneMenu } from "./phone-menu";
import { ThemeToggle } from "./theme-toggle";
import { ButtonLink } from "./ui/button";

const ITEM = "inline-flex min-h-control items-center whitespace-nowrap hover:underline";

/** Phone: menu button. Tablet: menu on a second line. Desktop: one line. */
export function Header() {
  return (
    <header className="border-b border-deep-line bg-deep text-on-deep">
      <div className="flex min-h-16 items-center justify-between gap-x-4 pr-3 pl-5 tablet:flex-wrap tablet:px-edge tablet:pt-3 desktop:min-h-24 desktop:flex-nowrap desktop:px-4 desktop:py-0 wide:px-12">
        <Link href="/" aria-label="Balsa Yoga & Pilates, home" className="flex min-h-control items-center gap-3">
          <Logo className="h-[1.75rem] desktop:h-[2rem]" />
          <span className="hidden self-end pb-2 font-display text-small leading-none whitespace-nowrap text-on-deep-muted min-[27rem]:inline desktop:hidden wide:inline">Yoga &amp; Pilates</span>
        </Link>
        <div className="flex items-center tablet:gap-1 desktop:order-last">
          <ThemeToggle />
          <AccountLink className={ITEM} />
          <ButtonLink href="/schedule" size="small" className="ml-2 whitespace-nowrap max-tablet:hidden desktop:max-wide:px-4">Book a class</ButtonLink>
          <PhoneMenu />
        </div>
        <nav aria-label="Main" className="mt-3 hidden w-full justify-between border-t border-deep-line text-small tablet:flex desktop:mt-0 desktop:w-auto desktop:gap-3 desktop:border-0 wide:gap-6">
          <MenuLinks className={ITEM} />
          <MessageTrigger className={ITEM}>Message us</MessageTrigger>
        </nav>
      </div>
    </header>
  );
}
