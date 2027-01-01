# How it is tested

A test is a question with a known answer. Each kind asks a different one.

| Kind | The question | Where |
| --- | --- | --- |
| Unit | Is this one calculation right? | `tests/studio.test.ts`, `tests/rules.test.ts` |
| Examples (evals) | Does this message go to the right place, even with a bad AI? | `tests/messages.test.ts` |
| Property | Does this promise hold for anything a computer can make up? | `tests/properties.test.ts` |
| Model | What happens when the model fails, lies or is slow? | `tests/ai.test.ts` |
| Database | Do the real SQL rules hold on a real Postgres? | `tests/database.test.ts` |
| Race | What if everyone presses at the same moment? | `tests/race.test.ts` |
| Contract | Do we send Supabase what it expects? | `tests/supabase.test.ts` |
| Access | Can a role reach what isn't theirs? | `tests/e2e/staff.spec.ts` |
| Every page | Can everyone read it, at every size, in light and dark? | `tests/e2e/every-page.spec.ts` |
| Journeys | Can a person do this from start to end? | `tests/e2e/` |
| Safety and speed | What if the request is hostile, and is the page still light? | `tests/e2e/safety-and-speed.spec.ts` |
| Live checks | Is the real model still good enough? | In the app, under Support |

## Testing the tests

A green test proves nothing until it has been red. So more than 40 rules were broken on purpose, one at a time: a lock removed, a role check skipped, a price allowed. A test had to notice each one.

Some did not, and those were the useful ones:

- **The permission test was green for the wrong reason.** The test database was stricter than Supabase, so it said "no" even without our rules. It now starts from the same open state as Supabase.
- **The property tests did not wait for their result.** They ended before they had checked anything. With the missing `await` they found a real mistake at once: the draft check took an invented $12 for a real price.
- **The race test was lucky.** Ten bookings "at once" did not really overlap, so removing the lock changed nothing. It now holds one booking open while the second one starts.

## Mistakes the tests found

| Mistake | Found by |
| --- | --- |
| Two people got the same place in the waitlist when they joined in the same millisecond | Running the same test three times |
| The "Yes" button of a question was read out as "Cancel Mat Pilates" | A journey that looks for buttons by the name a screen reader says |
| The invented people of the demo took the last spot a visitor had just picked | The journey of the assistant, after sign-up moved into the booking form |
| The message panel broke in the newest Chrome, where scrolling returns a promise | Every journey that opens the panel |
| "Yoga in the afternoon" looked only between 12:00 and 14:00, because the word "afternoon" has "noon" in it | Writing a test for what Find my class says it understood |
| The top bar jumped while the fonts loaded | The page shift limit |
| The title of the home page had three lines until our font arrived, then two, and everything under it jumped | GitHub, whose computer loads fonts at another moment. The test now makes the fonts late on purpose |

## What tests can't say

They can't say whether a page is clear, or whether anyone wants it. The README lists what was found by simply using the site while every test was green.

Three mistakes needed the real services, because a stand-in accepts whatever it is given:

- **Google refused the first real request.** Its guide says `application/json`, the service wants `APPLICATION_JSON`. A test now holds the right word.
- **The first real draft offered the wrong classes.** The model had the whole week to choose from. Now our code picks, and a test reads the list the model gets.
- **A note praised what the instructor wanted to improve.** Our own instruction asked for "what went well", also when nothing was. Found by speaking one short sentence.

And one test was wrong only on some days of the week. It counted the invented people of the demo as real bookings, and passed or failed with the class it happened to pick. It was then run for all seven days.

A spoken note was tried by hand with a real voice on the published site. The browser tests use a tone in place of a microphone.

Not tested yet: Safari.
