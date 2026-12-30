"use client";

import { useRef } from "react";
import { MenuLinks } from "./menu-links";
import { MessageTrigger } from "./message-drawer";
import { ButtonLink } from "./ui/button";
import { CloseIcon, MenuIcon } from "./ui/icons";
import { useWho } from "./use-who";

const ITEM = "flex min-h-action items-center font-display text-32";

/** A native <dialog>: the browser traps the focus and closes it with Escape. */
export function PhoneMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const account = useWho();
  const close = () => dialog.current?.close();

  return (
    <div className="tablet:hidden">
      <button type="button" onClick={() => dialog.current?.showModal()} aria-label="Open menu" aria-haspopup="dialog" className="grid size-control place-items-center">
        <MenuIcon />
      </button>
      <dialog ref={dialog} aria-label="Menu" className="m-0 h-dvh max-h-none w-full max-w-none bg-deep text-on-deep">
        <div className="flex min-h-full flex-col px-5 py-2">
          <button type="button" onClick={close} aria-label="Close menu" className="grid size-control place-items-center self-end">
            <CloseIcon />
          </button>
          <nav aria-label="Phone menu" className="grid flex-1 content-start py-4">
            <MenuLinks className={ITEM} onPick={close} />
            <div onClick={close}><MessageTrigger className={ITEM}>Message us</MessageTrigger></div>
          </nav>
          <div className="grid gap-3 pb-6">
            <ButtonLink href="/schedule" onClick={close}>Book a class</ButtonLink>
            <ButtonLink href={account.href} look="quiet" size="big" onClick={close} className="border-deep-line">{account.label}</ButtonLink>
          </div>
        </div>
      </dialog>
    </div>
  );
}
