"use client";

import { createContext, useContext, useEffect, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import type { ChatMessage } from "@/lib/db/calls";
import { post } from "@/lib/post";
import { MessageEmail } from "./message-email";
import { Button } from "./ui/button";
import { LongField } from "./ui/field";
import { CloseIcon } from "./ui/icons";

const OpenMessage = createContext<(words?: string) => void>(() => {});

const EXAMPLES = ["How much is a reformer class?", "Which class suits a beginner?", "I have a knee injury. Can I join?"];

/** Holds the one message panel of the site. Any MessageButton below it can open it. */
export function MessageProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [thread, setThread] = useState<ChatMessage[]>([]);

  // The newest message is at the bottom, so that is what you see first.
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [thread]);

  /** With words, they already stand in the box. Nothing is sent before someone presses Send. */
  function open(words?: string) {
    if (words) setText(words);
    dialog.current?.showModal();
    // Everything so far, with what the studio answered since. If this fails, the panel keeps what it had.
    fetch("/api/message").then((r) => r.json()).then((data) => setThread(data.messages), () => {});
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    const body = text.trim();
    if (!body) return setError("Write your question first.");
    setSending(true);
    setError("");
    const answer = await post<{ reply: string; waiting: boolean; id?: string }>("/api/message", { message: body });
    setSending(false);
    // After an error the text stays in the box, so nobody has to write it twice.
    if (!answer.ok) return setError(answer.error);
    const { reply, waiting, id } = answer.data;
    setThread([...thread, { id: id ?? `${thread.length}`, body, autoReply: reply, reply: null, waiting, needsEmail: Boolean(id) }]);
    setText("");
  }

  const askEmail = thread.findLast((m) => m.needsEmail);
  return (
    <OpenMessage value={open}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="message-title"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="my-0 mr-0 ml-auto h-dvh max-h-none w-full max-w-[30rem] bg-page text-ink"
      >
        <div className="flex h-full flex-col gap-5 p-6 tablet:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 id="message-title" className="text-32 tablet:text-40">Message the studio</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="grid size-control flex-none place-items-center rounded-full border border-line hover:border-ink">
              <CloseIcon />
            </button>
          </div>
          {thread.length === 0 && <p className="text-muted">Simple questions about prices and class times get an answer right away. A person answers the rest, right here.</p>}

          {/* Only the conversation scrolls. The close button and the message box always stay in reach. */}
          <div role="log" aria-label="Conversation" tabIndex={0} className="-mx-2 grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-2">
            {thread.map((m) => (
              <div key={m.id} className="grid gap-3">
                <p className="ml-8 justify-self-end rounded-16 bg-selected px-4 py-3 wrap-anywhere text-on-selected">{m.body}</p>
                <p className="mr-8 justify-self-start rounded-16 bg-sage px-4 py-3 wrap-anywhere">{m.autoReply}</p>
                {m.reply && <div className="mr-8 grid gap-1 justify-self-start rounded-16 border border-moss px-4 py-3"><p className="text-small font-[550]">The studio wrote back</p><p className="wrap-anywhere">{m.reply}</p></div>}
                {m.waiting && m !== askEmail && <p className="text-small text-muted">Waiting for a person to answer</p>}
                {/* Asked once. After that every message knows where to write. */}
                {m === askEmail && <MessageEmail id={m.id} />}
              </div>
            ))}
            {thread.length === 0 && (
              <>
                <h3 className="text-24">People often ask</h3>
                <ul>
                  {EXAMPLES.map((q) => (
                    <li key={q}>
                      <button type="button" onClick={() => setText(q)} className="min-h-action w-full border-b border-line py-3 text-left font-medium hover:underline">{q}</button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div ref={end} />
          </div>

          <form onSubmit={send} noValidate className="grid gap-4">
            <LongField
              label="Your message"
              name="message"
              rows={2}
              maxLength={1000}
              value={text}
              onChange={(e) => setText(e.target.value)}
              error={error}
              hint="This is a concept project. Please don't share real personal or health details."
            />
            <Button type="submit" disabled={sending}>{sending ? "Sending" : "Send"}</Button>
          </form>
        </div>
      </dialog>
    </OpenMessage>
  );
}

/** Opens the message panel from anywhere on the site. */
export function MessageButton({ words, ...props }: ComponentProps<typeof Button> & { words?: string }) {
  const open = useContext(OpenMessage);
  return <Button look="text" aria-haspopup="dialog" {...props} onClick={() => open(words)} />;
}

/** The same action without the button look, for menus and cards. */
export function MessageTrigger({ className, children }: { className?: string; children: ReactNode }) {
  const open = useContext(OpenMessage);
  return <button type="button" aria-haspopup="dialog" onClick={() => open()} className={className}>{children}</button>;
}
