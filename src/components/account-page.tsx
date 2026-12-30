import Image from "next/image";
import type { ReactNode } from "react";
import picture from "@/images/login.jpg";

/** A photo on one side and a form on the other. Log in and Create an account share it. */
export function AccountPage({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    // The footer's card is pulled up against the picture.
    <div className="-mb-20 grid grid-cols-1 desktop:grid-cols-2">
      <Image src={picture} alt="Lena sits on a mat and looks out of a tall window" priority sizes="(width >= 62.5625rem) 50vw, 100vw" className="h-[19rem] w-full object-cover object-[50%_30%] tablet:h-[28rem] desktop:h-full dark:brightness-[.82]" />
      <div className="grid content-center gap-8 px-edge py-12 tablet:py-20">
        <div className="grid gap-3">
          <h1 className="text-48 tablet:text-64">{title}</h1>
          <p className="text-muted">{text}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
