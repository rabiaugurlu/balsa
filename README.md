# Balsa: AI prepares, a person decides

A website and a staff desk for a small yoga and pilates studio. AI writes the notes after class, sorts the messages and understands what a visitor is looking for. It never has the last word.

**[Open the site](https://balsa-studio.vercel.app)** or go straight to **[what AI does for the studio](https://balsa-studio.vercel.app/behind-the-desk)**. Every example on that page can be tried, without an account.

![An instructor talks for a few seconds, the words appear, and then the note to the student](docs/images/spoken-note.gif)

Concept project by Rabia Uğurlu. The studio, its people and its prices are fictional. The code is real.

## What it does

| | For the studio | Try it |
| --- | --- | --- |
| **Notes after class** | The instructor says how it went. The student gets a short note, and the next instructor knows where to start. Nothing is sent before a person has read it | Log in as Maya, open After class, press the microphone |
| **Messages** | Prices and class times are answered at once, from the studio's own lists. Everything else waits for a person, with a draft if they ask for one | Write "My knee hurts, can I join, and how much is it?" under Message us. The price is answered, the knee is not |
| **Find my class** | "Something gentle after work, with my sister" becomes real classes that still have two places. It shows what it understood, and one click takes a wrong part away | On the home page |

![A sentence, what was understood from it, and two classes that fit](docs/images/find-my-class.jpg)

## Why this is not a chatbot

| When | A chatbot that answers everything | Balsa |
| --- | --- | --- |
| Someone asks a price | Writes an answer, and can get it wrong | Reads it from the price list |
| Someone mentions pain | May still give advice | Hands it to an instructor. The database refuses an AI draft |
| Someone tries to trick it | May promise a free month | Gives a fixed reply. No message can change a price or a rule |
| AI is down | Goes silent | Booking works as always, and a person reads the messages |

![The Front Desk: a message, the rule, a prepared change and a draft that waits for a yes](docs/images/front-desk.jpg)

Around it stands a whole studio: free first class, schedule, waitlist, plans, accounts, and a desk for the owner, the instructors and support.

![The home page of the studio](docs/images/home.jpg)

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

## What changed after using it

The first version passed all its tests and was still wrong in places. Using it as a visitor, a member and the owner found the rest. Six that taught the most:

| What was wrong | What it is now |
| --- | --- |
| With the real model, a draft for "a weekday evening, yoga" offered pilates at noon | Our code picks the classes that fit, and the model only writes about those |
| "She needs stretching again" became "You did great with stretching today" | The instruction no longer asks for something good to say, and our code takes out praise that the instructor did not give |
| While an instructor talked, nothing clearly showed that it recorded, and a word heard wrong was hidden behind a link | A clock and bars that move with the voice. The words can be corrected, and the note is written again |
| A plan request was saved, but nobody at the desk could see it | It waits in the Front Desk with one button: "Paid, start it" |
| "Five classes" led to the schedule, where one class was paid at the full price | A pack is asked for, paid at the desk, and then pays for five classes |
| The account came after the booking, as an extra step | One form does both |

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

## Where to look in the code

| File | Why it matters |
| --- | --- |
| [`src/lib/lead/policy.ts`](src/lib/lead/policy.ts) | Our code decides what happens to a message. The AI only suggests |
| [`supabase/migrations/0001_schedule.sql`](supabase/migrations/0001_schedule.sql) | Two people can't get the last place, and a plan can't be spent twice |
| [`src/app/api/do/[action]/route.ts`](src/app/api/do/%5Baction%5D/route.ts) | One guarded door for everything a logged-in person can do |
| [`src/lib/ai/ask.ts`](src/lib/ai/ask.ts) | Every way the model can fail ends the same way: a person does the work |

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
