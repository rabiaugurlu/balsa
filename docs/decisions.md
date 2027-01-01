# Decisions

| No | Decision | Why |
| --- | --- | --- |
| 1 | Prices are read from one table, never written by the AI | A model can invent a number or be tricked into one |
| 2 | A health word sends the message to a person, whatever the AI says | A false alarm costs a minute, a missed injury can hurt someone |
| 3 | Health replies use one fixed, approved text | The studio can't judge an injury over chat |
| 4 | The AI's answer is checked against a schema, and rejected if it doesn't fit | Model output is untrusted input |
| 5 | If the AI is down, the message still reaches a person | The visitor shouldn't pay for our outage |
| 6 | Sorting is a fixed flow, not an agent | The steps never change, so a predictable path is easier to test |
| 7 | Tailwind's own colours, sizes and spaces are switched off, only Balsa's tokens exist | A size that is not on the scale can't slip in |
| 8 | Fonts are served from our own site | No request to Google, so no visitor address is shared and the page opens faster |
| 9 | Browser tests run on GitHub, not on the laptop | They are heavy, and every change gets the same check |
| 10 | A message closes without a person only if every word is an ordinary price-question word | No list of illnesses is ever complete. We look for the ordinary, not for every danger |
| 11 | An unsure message is "high", never "low" | "We don't know what this is" is not the same as "this is not important" |
| 12 | Desk job, posture, stress and age go to a person, but don't get the medical reply | They need advice, not a doctor |
| 13 | Pages are built ahead of time, and pages with class times are refreshed every minute and after a booking | They open fast and cost nothing. A number of free places can be a minute old, but the booking itself always checks |
| 14 | The map is a drawing with a link, not a map service | No key, no cost, no tracking |
| 15 | The message panel and phone menu use the browser's own `<dialog>` | Keyboard, focus and Escape work without a library |
| 16 | The video loads after the page, and never for someone who asked for less motion or saves data | The picture under it already does the job |
| 17 | Prices live in one file, class times in the database | Change either once, and every page and reply follows |
| 18 | Supabase is the database | It is plain Postgres with login included, free for a demo, and the SQL can move to any other Postgres |
| 19 | The rules for booking are in the database, not in the website | Only the database sees two people pressing the button in the same second |
| 20 | The browser never talks to the database | One door, on our server, is easier to guard than four tables |
| 21 | Development and tests use a Postgres in memory, built from the same SQL files | No account, no internet, no shared data to break |
| 22 | The schedule starts today, not on Monday | On a Friday, a week that starts on Monday is mostly over |
| 23 | A class opens one week ahead. Plans open it earlier | That is what the plans promise |
| 24 | An email is asked for after a message, only when a person will answer | A price question should not cost anyone an address |
| 25 | On a computer, phone and email links copy the text | There they often open nothing, or ask which app to use |
| 26 | Every visitor gets a private copy of the studio | A public demo with one shared desk would show everyone what everyone typed |
| 27 | Login is a small file of our own, not a service | The demo sends no email, and this can be tested without an account. A studio that sends email would use Supabase Auth, and only `src/lib/session.ts` would change |
| 28 | The demo password is on the login page | A client should be inside in one click. Each copy is private, so there is nothing to protect with it |
| 29 | Everything a logged-in person can do is in one table with its roles | One door to guard, and a test can try all of it. An action without roles does not compile |
| 30 | "Find my class" uses plain rules first, and AI only for a sentence they can't read | Most answers are instant and free. The AI gives a filter, never a class |
| 31 | A draft is written when a person asks for it, not for every message | It saves the free quota, and people read more carefully what they asked for |
| 32 | The recording and the instructor's words are never stored | What we don't keep can't leak |
| 33 | Two script rules: strict with a login, looser on public pages | A secret per visit needs a page made per visit. The public pages stay ready-made and fast |
| 34 | The waitlist follows a counter, not the clock | Two people can have the same moment |
| 35 | The model is called with a plain request, no toolkit | One file to change for another company, and nothing hidden |
| 36 | A first booking makes the account in the same form | We send no email, so without an account nobody could see or cancel their class. One form with a password is shorter than two steps |
| 37 | A plan is a number of classes with an end date, with no weekly limit | People miss a week. A strict limit would only make them ask for exceptions |
| 38 | A plan starts with a person's yes at the desk | Nothing is paid online, so only a person knows that the money is there |
| 39 | What a plan has left is counted from its uses, never stored | A stored number can drift away from the truth |
| 40 | The schedule and the booking ask the same database function which plan pays | What you see is always what happens |
| 41 | "Home" is in the menu, and not a link on the home page itself | Nielsen Norman Group: not everyone knows that a logo is a link, and a link to the same page does nothing |
| 42 | Without AI, plain price and time questions are still answered | The word check knows every word, and the answer comes from a list |
| 43 | The invented people are counted as regulars | They arrive with the first login. A spot that someone just saw as free must not disappear |
| 44 | No profile photo and no shop | Nobody else sees a photo, and a shop brings stock, shipping and returns |
| 45 | The header asks the server once per page load if the login still exists, and only for someone who looks logged in | A cookie alone can be old. Asking on every public page would slow down every visitor |
| 46 | Passwords use scrypt from Node.js, with one of the settings OWASP lists | It needs no package. It runs beside other work, so one login never makes other visitors wait |
| 47 | For a draft, our code picks the classes and the model writes about them | A small model with the whole week in front of it picked wrong ones. The same split already worked in "Find my class" |
| 48 | The site stays out of search engines | Someone looking for a real studio should not find an invented one. People come here through a link |
| 49 | A timer asks for the schedule three times a day | The free database is paused after a quiet week. This makes a pause unlikely, and the mail Supabase sends before one is the backstop |
| 50 | The words of a spoken note appear after it, not while talking | Live text pulls the eye away, and many browsers send the sound to their own service for it. Bars show that we hear, and the words can be corrected afterwards |
| 51 | A silent recording is not sent | From silence, a model can invent a note |
| 52 | "Find my class" shows what it understood, and each part can be taken away | A wrong guess is then one click to fix. It also shows that the answer came from the sentence |
| 53 | It says who read the sentence: our rules or AI | Most sentences need no AI. Saying otherwise would be untrue, and somebody would notice |
| 54 | "With a friend" asks for two places, but is not a wish by itself | "Can I come with a friend?" is a question for a person, not a search |
| 55 | What AI does for a studio has its own page, and members are not sent there | A member wants a class. A studio owner wants to know how it works |
| 56 | The site does not say "AI" on every button | In a study with more than 1,000 people in the US, products described with the words "artificial intelligence" were less popular. Saying what it does works better |
| 57 | Our code takes invented praise out of a note | The instruction alone is not enough: a model likes to be kind. A student who reads "great" will not work on it |

Health words follow the groups of the PAR-Q+, the screening form used before exercise, plus pregnancy and the spine.

Known limits: the words are English only. Missed words still reach a person as "high", but without the medical reply. How well the real AI does is measured inside the app, under Support.
