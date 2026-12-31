# Balsa Yoga & Pilates

A studio website and staff desk where AI prepares and a person decides.
Concept project by Rabia Uğurlu. The studio, its people and its prices are fictional.

**See it live: [balsa-studio.vercel.app](https://balsa-studio.vercel.app)**

![The home page of the studio](docs/images/home.jpg)

## The problem

A small studio gets the same questions all day, and some of them are not harmless. "I have a herniated disc. Can I join, and how much is it?" holds a price question and a health question. The price should be answered at once. The health part must reach a person, every time, even when the AI gets it wrong.

## Look at it in five minutes

1. Book a free class. The same form makes your account.
2. Ask for five classes on the Memberships page, and see what to do next.
3. Log in as Maya, the owner, and start the plan.
4. Log in as yourself again and book with it.
5. Write "My knee hurts, can I join?" under Message us, and see where it goes.

Every visitor gets a private copy of the studio, deleted after a week. Nobody sees what you type.

Then, in the code, these four files show how it thinks:

| File | Why it matters |
| --- | --- |
| [`src/lib/lead/policy.ts`](src/lib/lead/policy.ts) | Our code decides what happens to a message. The AI only suggests |
| [`supabase/migrations/0001_schedule.sql`](supabase/migrations/0001_schedule.sql) | Two people can't get the last place, and a plan can't be spent twice |
| [`src/app/api/do/[action]/route.ts`](src/app/api/do/%5Baction%5D/route.ts) | One guarded door for everything a logged-in person can do |
| [`src/lib/ai/ask.ts`](src/lib/ai/ask.ts) | Every way the model can fail ends the same way: a person does the work |

## Where AI helps, and where it may not

| Work | Who decides |
| --- | --- |
| Sorting a message | AI suggests, our code decides |
| Prices and class times | Read from the price list and the schedule. AI never writes them |
| Other replies | AI drafts when asked, a person sends |
| Notes after class | AI drafts from the instructor's words, the instructor sends |
| Health | Only a person. AI writes no reply and no draft, and the database refuses one |
| Attempts to change a rule | A fixed reply |

If the AI is off, wrong or out of free quota, booking works as always. Plain price and time questions are answered from the studio's own lists, and a person reads the rest.

![The Front Desk: a message, the rule, a prepared change and a draft that waits for a yes](docs/images/front-desk.jpg)

## What changed after using it

The first version passed all its tests and was still wrong in places. Using it as a visitor, a member and the owner found these:

| What was wrong | What it is now |
| --- | --- |
| "Five classes" led to the schedule, where one class was paid at the full price | A pack is asked for, paid at the desk, and then pays for five classes |
| A plan request was saved, but nobody at the desk could see it | It waits in the Front Desk with one button: "Paid, start it" |
| After asking for a plan, the page said "Nothing booked yet" | Three steps show where you are and what to do next |
| The account came after the booking, as an extra step | One form does both. No email is sent, so without an account nobody could see or cancel a class |
| The card of a paid plan led back to the price list | It leads to the schedule, which says there is nothing more to pay |
| "Mon" found nothing, only "Monday" did | Three letters are enough, and the rest is offered |
| The header showed a name after the login had ended | It asks the server, and says "Log in" again |
| With the real model, a draft for "a weekday evening, yoga" offered pilates at noon | Our code picks the classes that fit, and the model only writes about those |

![After asking for a plan: what is done, what comes next, and what it costs](docs/images/next-step.jpg)

## How it is tested

Every change runs all of this on GitHub. [How it is tested](docs/testing.md) explains each kind, and the mistakes it found.

| Kind of test | What it proves |
| --- | --- |
| Example messages | 36 real-looking messages each go to the right place, with three AIs that can't be trusted |
| Property tests | Thousands of made-up messages and AI answers. A health word always reaches a person, and no invented price gets through |
| Model tests | Every way the model can fail, from a lost connection to a wrong shape, ends in a person doing the work |
| Database tests | The real SQL on a real Postgres: places, waitlist, plans, private notes, and that the public key opens nothing |
| Race tests | 40 people book at once, and exactly as many get in as there are places |
| Access tests | Every role tries every page and every action |
| Every page | No accessibility errors in light and dark, nothing cut off, no text on other text, no dead links |
| Journeys | From a free class to a paid plan, losing the last spot, answering a message, publishing a fix, deleting your data |
| Safety and speed | Broken, huge and foreign requests, strict script rules, a size limit per page |

More than 40 rules were broken on purpose, one at a time, to see whether a test notices. Where none did, the test was missing or weak, and was fixed.

Inside the app, Support runs 30 more checks with the real model before any change to the AI goes live. A failed health or rule check turns the AI off by itself.

## Read more

| Document | What is in it |
| --- | --- |
| [Architecture](docs/architecture.md) | The parts, and the way of a message, a booking and a plan |
| [Decisions](docs/decisions.md) | Why things are the way they are, and what was not chosen |
| [What can go wrong](docs/threats.md) | Each risk, and what stops it |
| [How it is tested](docs/testing.md) | Every kind of test, and what it found |

## Run it

Needs Node.js 22 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. It works without any key: the database then runs in memory, starts empty again every time, and AI is off.

### With a real database and real AI

1. Make a free project on supabase.com. In its SQL Editor, paste all of `supabase/setup.sql` and press Run.
2. Copy `.env.example` to `.env.local`.
3. Add the project's address and its secret key, and a Gemini key from Google AI Studio.

### Publish it

1. Import the repository on vercel.com and add the five values from `.env.local` as environment variables.
2. Every push to `main` goes live after that. A push to another branch gets its own test address.

`vercel.json` calls `/api/awake` three times a day, because a free Supabase project is paused after a quiet week.

| Command | What it does |
| --- | --- |
| `npm run check` | Types, code rules and tests. Light, run it before every commit |
| `npm run secrets` | Looks for keys left in the code |
| `npm run test:browser` | Real browser tests. GitHub runs these |
| `npm run db:file` | Writes `supabase/setup.sql` again after a change to the database files |

## Built with

| Tool | For |
| --- | --- |
| TypeScript, React, Next.js | The pages and the server, in one project |
| SQL on Postgres (Supabase) | The data and the rules that must never break |
| Tailwind CSS | The look, from one list of colours, sizes and spaces |
| Zod | Checks everything that comes in: forms, and the answers of the model |
| Gemini | Sorting, drafts, spoken notes. Called with a plain request, no toolkit |
| Vitest, fast-check, PGlite, Playwright, axe | The tests |

## Known limits

- Emails are not sent. Replies stay inside the demo.
- Accounts are not confirmed by email. That is fine in a private copy, and not in a real studio.
- Health words are English only. A missed word still reaches a person, but without the medical reply.
- The assistant tools use WebMCP, which is a trial in Chrome and not in other browsers yet.
