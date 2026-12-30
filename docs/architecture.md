# Architecture

One Next.js project holds the website, the staff desk and the server. The rules that must never break live in the database.

```mermaid
flowchart LR
  subgraph Browser
    S[Website] --- D[Front Desk and Support]
  end
  subgraph Server["Our server (Next.js)"]
    P[Pages] --> L
    A["Addresses in src/app/api"] --> L["Rules in src/lib"]
  end
  subgraph DB["Postgres (Supabase)"]
    F["Functions"] --> T[(Tables)]
  end
  M[Gemini]
  Browser --> P
  Browser --> A
  L -- "named functions only" --> F
  L -- "ai/ask.ts" --> M
```

- The browser never talks to the database or to the model.
- The server never writes SQL of its own. It calls named functions, listed in `src/lib/db/calls.ts`.
- Without keys the same SQL runs in memory (PGlite), so development and tests need no account.

## The way of a message

```mermaid
flowchart TD
  M[Message] --> H{Health word?}
  H -- yes --> P["A person, first in line.<br>Fixed text, no AI draft"]
  H -- no --> R{Tries to change a rule?}
  R -- yes --> B[Fixed reply]
  R -- no --> Q{"Plain price or time question?<br>Every word is known"}
  Q -- yes --> L[Answer from the price list or schedule]
  Q -- no --> W["A person. AI drafts when asked"]
```

The model sorts the message at the start, but it only adds information. The word lists in `src/lib/lead/words.ts` run on every message, and the decision is made in `src/lib/lead/policy.ts`. When the model is on, it has to agree before anything is answered without a person.

## The way of a question to the model

`src/lib/ai/ask.ts` is the only door.

1. Is AI on, and is there quota left for this visitor and for everyone today?
2. Send our rules and the person's words apart from each other, and ask for one exact shape.
3. Check the shape. Anything else is thrown away, never repaired.
4. Check the words: health, an invented price, or something that sounds done but isn't.
5. Note how long it took and whether it could be used. Never the text.

Any "no" gives `null`, and a person does the work.

## The way of a booking

1. `booking-form.tsx` sends the class and, for someone new, a name, email and password.
2. `api/book` checks the shape and the size, and makes the account when there is none.
3. `book_class` locks the class, counts the places, and writes the booking.
4. `pay_with_plan` locks the member's plans and lets the one that ends first pay.

"How many are left" is never stored. It is counted from `plan_uses`, one line for every class a plan paid. The schedule and the booking ask the same function which plan pays, so what you see is what happens.

## The way of a plan

1. A member asks. The request is a message with a prepared change (`action`) in it.
2. It waits at the Front Desk like any other message.
3. A person takes the money and says yes. `answer_message` starts the plan, writes the reply and adds a line to the log, all or nothing.

Moving a class and returning one work the same way. There is one road for "AI or the site prepared this, a person decided", and one log of who did.

## Who may do what

Every action of a logged-in person is in one table in `src/lib/actions`, with the roles that may use it. An action without roles does not compile. `tests/access.ts` holds the same list, written by hand, and a test tries every line with every role.

## A private copy for every visitor

This is a public demo, so every visitor gets their own rows, tied to one row in `visits`. Deleting that row deletes everything. A studio that uses this for real has one copy, and would remove `0004_demo.sql` and the box on the login page.
