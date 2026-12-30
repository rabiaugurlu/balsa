import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { PlanKind } from "@/data/plans";
import type { Slot } from "@/data/timetable";
import { newLocalPostgres } from "@/lib/db/local";
import { planAction } from "@/lib/plans";

/* The real SQL files on a real Postgres. No account and no internet needed. */

let pg: PGlite;
let visit: string;
const start = newLocalPostgres();

beforeEach(async () => {
  pg = await start;
  await pg.exec("reset role; delete from visits; truncate turns; set role service_role;");
  visit = await newVisit();
});
afterAll(() => pg.close());

const newVisit = async () => (await pg.query<{ id: string }>("select * from use_visit(null)")).rows[0].id;
const rows = async <T>(sql: string, values: unknown[] = []) => (await pg.query<T>(sql, values)).rows;
const open = async (days = 14, member: string | null = null) => rows<Slot>("select * from open_classes($1, $2, $3)", [days, visit, member]);
const find = async (test: (s: Slot) => boolean) => (await open()).find((s) => s.bookable && test(s))!;
async function ask(plan: string, email: string, kind: PlanKind = "reformer") {
  const [{ id }] = await rows<{ id: string }>("select * from request_plan($1, 'Zoe Hart', $2, false, 'I would like it', 'Thanks', $3)", [visit, email, planAction(plan, kind, "Zoe Hart")]);
  return id;
}
async function book(slot: Slot, email: string, { waitlist = false, note = "", member = null as string | null } = {}) {
  return (await rows<{ status: string; place: number | null }>("select * from book_class($1, $2, $3, 'Ana', $4, $5, $6, $7)", [visit, slot.id, slot.date, email, note, waitlist, member]))[0];
}

it("setup.sql, the file people paste into Supabase, is up to date and works", async () => {
  const file = readFileSync("supabase/setup.sql", "utf8");
  for (const name of readdirSync("supabase/migrations")) expect(file, name).toContain(readFileSync(`supabase/migrations/${name}`, "utf8"));
  expect(file).toContain(readFileSync("supabase/seed.sql", "utf8"));
  const fresh = new PGlite();
  await fresh.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  await fresh.exec(file);
  expect((await fresh.query("select count(*)::int as n from weekly_classes")).rows).toEqual([{ n: 34 }]);
  await fresh.close();
});

describe("booking", () => {
  it("takes one place and shows one place less", async () => {
    const slot = await find((s) => s.left > 1);
    expect(await book(slot, "ana@example.com")).toEqual({ status: "booked", place: null });
    expect((await open()).find((s) => s.id === slot.id && s.date === slot.date)!.left).toBe(slot.left - 1);
  });

  it("only takes the place on that date, not in the same class next week", async () => {
    const slot = await find((s) => s.left > 1);
    await book(slot, "ana@example.com");
    const other = (await open()).find((s) => s.id === slot.id && s.date !== slot.date);
    if (other) expect(other.left).toBe(slot.left);
  });

  it("never gives out more places than there are, then offers the waitlist in order", async () => {
    const slot = await find((s) => s.left === 2 && s.kind !== "first");
    const answers = [];
    for (let i = 0; i < 4; i++) answers.push((await book(slot, `p${i}@example.com`)).status);
    expect(answers).toEqual(["booked", "booked", "full", "full"]);
    expect(await book(slot, "p2@example.com", { waitlist: true })).toEqual({ status: "waitlist", place: 1 });
    expect(await book(slot, "p3@example.com", { waitlist: true })).toEqual({ status: "waitlist", place: 2 });
  });

  it("knows the same person, also with capitals and spaces", async () => {
    const slot = await find((s) => s.left > 1);
    await book(slot, "ana@example.com");
    expect((await book(slot, "  Ana@Example.com ")).status).toBe("already");
  });

  it("gives one free class per person, ever", async () => {
    const [one, two] = (await open()).filter((s) => s.kind === "first" && s.bookable);
    expect((await book(one, "ana@example.com")).status).toBe("booked");
    expect((await book(two, "ana@example.com")).status).toBe("free_used");
    expect((await book(two, "sam@example.com")).status).toBe("booked");
  });

  it.each([
    ["a class that does not exist", (s: Slot) => ({ ...s, id: 9999 })],
    ["a date when this class is not on", (s: Slot) => ({ ...s, date: new Date(Date.parse(s.date) + 86_400_000).toISOString().slice(0, 10) })],
    ["a date in the past", (s: Slot) => ({ ...s, date: new Date(Date.parse(s.date) - 7 * 86_400_000 * 4).toISOString().slice(0, 10) })],
    ["a date more than a week away", (s: Slot) => ({ ...s, date: new Date(Date.parse(s.date) + 14 * 86_400_000).toISOString().slice(0, 10) })],
  ])("refuses %s", async (_name, change) => {
    const slot = await find((s) => s.left > 0);
    expect((await book(change(slot), "ana@example.com")).status).toBe("closed");
  });

  it("stores a dangerous name as plain text", async () => {
    const slot = await find((s) => s.left > 0);
    await rows("select * from book_class($1, $2, $3, $4, 'x@example.com', '', false)", [visit, slot.id, slot.date, "'); drop table bookings; --"]);
    expect(await rows("select name from bookings")).toEqual([{ name: "'); drop table bookings; --" }]);
  });
});

describe("the schedule", () => {
  it("shows no class that has already started, and is in order", async () => {
    const slots = await open();
    const [{ now }] = await rows<{ now: string }>("select to_char(studio_now(), 'YYYY-MM-DD HH24:MI') as now");
    const starts = slots.map((s) => `${s.date} ${s.time}`);
    for (const s of starts) expect(s > now).toBe(true);
    expect(starts).toEqual([...starts].sort());
  });

  it("opens a class one week ahead", async () => {
    const slots = await open();
    const lastOpen = slots.filter((s) => s.bookable).at(-1)!.date;
    for (const s of slots) expect(s.bookable).toBe(s.date <= lastOpen);
    expect(slots.some((s) => !s.bookable)).toBe(true);
  });
});

describe("every visitor has a private copy of the studio", () => {
  it("nobody sees or uses up what someone else did", async () => {
    const slot = await find((s) => s.left === 1);
    expect((await book(slot, "ana@example.com")).status).toBe("booked");
    visit = await newVisit();
    expect((await open()).find((s) => s.id === slot.id && s.date === slot.date)!.left).toBe(1);
    expect((await book(slot, "ana@example.com")).status).toBe("booked");
  });

  it("the invented people never take a place that a visitor saw as free", async () => {
    const before = (await open()).map((s) => [s.id, s.date, s.left]);
    await rows("select * from fill_visit($1)", [visit]);
    expect((await open()).map((s) => [s.id, s.date, s.left])).toEqual(before);
    expect((await rows("select 1 from bookings where not sample"))).toEqual([]);
  });

  it("deleting a copy leaves nothing behind, in any table", async () => {
    await rows("select * from fill_visit($1)", [visit]);
    await ask("4-weeks", "a@example.com");
    await rows("select * from create_account($1, 'A', 'a@example.com', 'x')", [visit]);
    await rows("select * from start_session('token', 'ana', $1)", [visit]);
    const slot = await find((s) => s.left > 1);
    await rows("select * from hold_class($1, $2, $3)", [visit, slot.id, slot.date]);
    const mine = await rows<{ t: string }>("select table_name as t from information_schema.columns where column_name = 'visit_id' and table_schema = 'public'");
    expect(mine.length).toBeGreaterThan(8);
    await rows("select * from delete_visit($1)", [visit]);
    for (const { t } of mine) expect(await rows(`select 1 from ${t} where visit_id = $1`, [visit]), t).toEqual([]);
    expect(await rows("select 1 from events")).toEqual([]);
  });

  it("copies older than a week are deleted when a new one starts", async () => {
    await rows("update visits set created_at = now() - interval '8 days' where id = $1", [visit]);
    await newVisit();
    expect(await rows("select 1 from visits where id = $1", [visit])).toEqual([]);
  });
});

describe("members", () => {
  const ana = "ana@example.com";
  const used = async (email = ana) => (await rows<{ used: number }>("select count(*)::int as used from plan_uses u join plans p on p.id = u.plan_id where p.visit_id = $1 and p.email = $2", [visit, email]))[0].used;
  beforeEach(() => rows("select * from fill_visit($1)", [visit]));

  it("a plan pays only for the person who is logged in", async () => {
    const slot = await find((s) => s.left > 1 && s.kind === "mat");
    const before = await used();
    await book(slot, ana); // someone typed Ana's email
    expect(await used()).toBe(before);
    const other = await find((s) => s.left > 1 && s.kind === "slow-flow");
    await book(other, ana, { member: ana });
    expect(await used()).toBe(before + 1);
  });

  it("cancelling in time gives the class back, cancelling late does not", async () => {
    const slot = (await open()).filter((s) => s.bookable && s.left > 1 && s.kind === "mat").at(-1)!;
    await book(slot, ana, { member: ana });
    const before = await used();
    const [{ id }] = await rows<{ id: string }>("select id from bookings where email = $1 and class_date = $2 and weekly_class_id = $3", [ana, slot.date, slot.id]);
    expect(await rows("select * from cancel_booking($1, $2, 'thief@example.com')", [visit, id])).toEqual([{ status: "not_found" }]);
    expect(await rows("select * from cancel_booking($1, $2, $3)", [visit, id, ana])).toEqual([{ status: "cancelled" }]);
    expect(await used()).toBe(before - 1);

    // A class that starts within twelve hours
    const [{ day, time }] = await rows<{ day: string; time: string }>("select (studio_now() + interval '3 hours')::date::text as day, to_char(studio_now() + interval '3 hours', 'HH24:MI') as time");
    const [soon] = await rows<{ id: number }>("insert into weekly_classes (weekday, start_time, kind, instructor, level, places) values (extract(isodow from $1::date) - 1, $2::time, 'mat', 'lena', 'Beginner', 5) returning id", [day, time]);
    expect(await rows("select status from book_class($1, $2, $3, 'Ana', $4, '', false, $4)", [visit, soon.id, day, ana])).toEqual([{ status: "booked" }]);
    const late = await used();
    const [{ id: lateId }] = await rows<{ id: string }>("select id from bookings where weekly_class_id = $1", [soon.id]);
    expect(await rows("select * from cancel_booking($1, $2, $3)", [visit, lateId, ana])).toEqual([{ status: "charged" }]);
    expect(await used()).toBe(late);
    await rows("delete from weekly_classes where id = $1", [soon.id]);
  });

  it("the first person on the waitlist gets the free place", async () => {
    const slot = await find((s) => s.left === 1 && s.kind !== "first");
    await book(slot, "one@example.com");
    await book(slot, "two@example.com", { waitlist: true });
    await book(slot, "three@example.com", { waitlist: true });
    const [{ id }] = await rows<{ id: string }>("select id from bookings where email = 'one@example.com'");
    await rows("select * from cancel_booking($1, $2, 'one@example.com')", [visit, id]);
    expect(await rows("select email, status from bookings where email in ('two@example.com', 'three@example.com') order by email desc")).toEqual([
      { email: "two@example.com", status: "booked" }, { email: "three@example.com", status: "waitlist" },
    ]);
  });

  it("a plan pauses once, and its end moves by the same two weeks", async () => {
    const end = async () => (await rows<{ d: string }>("select ends_on::text as d from plans where email = $1", [ana]))[0].d;
    const before = await end();
    const [{ id }] = await rows<{ id: string }>("select id from plans where email = $1", [ana]);
    expect(await rows("select * from pause_plan($1, 'thief@example.com', $2)", [visit, id])).toHaveLength(0);
    expect(await rows("select * from pause_plan($1, $2, $3)", [visit, ana, id])).toHaveLength(1);
    expect(Date.parse(await end()) - Date.parse(before)).toBe(14 * 86_400_000);
    expect(await rows("select * from pause_plan($1, $2, $3)", [visit, ana, id])).toHaveLength(0);
  });
});

describe("a plan, from asking to the last class", () => {
  const zoe = "zoe@example.com";
  const yes = (id: string) => rows<{ status: string }>("select * from answer_message($1, $2, 'It has started', 'Maya')", [visit, id]);
  const plans = () => rows<{ id: string; total: number; ends: string }>("select id, total::int, (ends_on - starts_on)::int as days from plans where email = $1 order by ends_on", [zoe]);
  const mats = async () => (await open(14, zoe)).filter((s) => s.bookable && s.left > 0 && s.kind === "mat");
  const member = { member: zoe };

  it("nothing starts before a person says yes, and then only once", async () => {
    const id = await ask("8-weeks", zoe);
    expect(await ask("8-weeks", zoe)).toBe(id); // pressing twice is one request
    expect(await plans()).toEqual([]);
    expect((await mats())[0].fromPlan).toBeNull();
    expect(await yes(id)).toEqual([{ status: "sent" }]);
    expect(await yes(id)).toEqual([{ status: "already" }]);
    expect(await plans()).toMatchObject([{ total: 16, days: 56 }]);
    expect((await mats())[0].fromPlan).toBe(16);
    expect(await rows("select what from events where message_id = $1 order by id", [id])).toEqual([{ what: "Plan asked for, waiting for the payment" }, { what: "Maya started the plan and wrote and sent the reply" }]);
  });

  it("five classes pay for five, and the sixth has a price again", async () => {
    await yes(await ask("5-classes", zoe));
    const all = (await open(14, zoe)).filter((s) => s.bookable && s.left > 0 && s.kind !== "first");
    for (let i = 0; i < 5; i++) {
      expect((await open(14, zoe)).find((s) => s.id === all[i].id && s.date === all[i].date)!.fromPlan).toBe(5 - i);
      await book(all[i], zoe, member);
    }
    expect((await open(14, zoe)).every((s) => s.fromPlan === null)).toBe(true);
    expect((await book(all[5], zoe, member)).status).toBe("booked");
    expect(await rows("select 1 from plan_uses")).toHaveLength(5);
  });

  it("the plan that ends first is used first, and a mat plan never pays for a reformer class", async () => {
    await yes(await ask("12-weeks", zoe, "mat-and-yoga"));
    await yes(await ask("4-weeks", zoe, "mat-and-yoga"));
    const [slot] = await mats();
    expect(slot.fromPlan).toBe(8);
    expect((await open(14, zoe)).filter((s) => s.kind === "reformer" || s.kind === "first").every((s) => s.fromPlan === null)).toBe(true);
  });

  it("a monthly plan gives new classes every month and does not add up the old ones", async () => {
    await yes(await ask("one-year", zoe));
    const [{ id }] = await plans();
    await rows("update plans set starts_on = '2027-01-31', ends_on = '2028-01-31' where id = $1", [id]);
    for (const day of ["2027-02-01", "2027-02-02", "2027-02-27", "2027-03-31"]) await rows("insert into plan_uses (plan_id, class_date) values ($1, $2)", [id, day]);
    const usedOn = async (day: string) => (await rows<{ n: number }>("select plan_used($1, $2) as n", [id, day]))[0].n;
    expect([await usedOn("2027-01-31"), await usedOn("2027-02-27"), await usedOn("2027-03-30"), await usedOn("2027-04-01"), await usedOn("2027-06-10")]).toEqual([3, 3, 0, 1, 0]);
  });

  it("the plan also pays when a place opens on the waitlist", async () => {
    await yes(await ask("5-classes", zoe));
    const slot = await find((s) => s.left === 1 && s.kind !== "first");
    await book(slot, "one@example.com");
    await book(slot, zoe, { waitlist: true, ...member });
    expect(await rows("select 1 from plan_uses")).toEqual([]);
    const [{ id }] = await rows<{ id: string }>("select id from bookings where email = 'one@example.com'");
    await rows("select * from cancel_booking($1, $2, 'one@example.com')", [visit, id]);
    expect(await rows("select 1 from plan_uses")).toHaveLength(1);
  });
});

describe("accounts", () => {
  const make = (email: string, where = visit) => rows<{ id: string }>("select * from create_account($1, 'Zoe', $2, 'salt.hash')", [where, email]);
  const login = (email: string, where: string | null = visit) => rows("select id from find_login($1, $2)", [email, where]);

  it("one email, one account, and it only exists in its own copy of the studio", async () => {
    expect(await make("Zoe@Example.com ")).toHaveLength(1);
    expect(await make("zoe@example.com")).toEqual([]);
    expect(await login("zoe@example.com")).toHaveLength(1);
    const other = await newVisit();
    expect(await login("zoe@example.com", other)).toEqual([]);
    expect(await login("zoe@example.com", null)).toEqual([]);
    expect(await make("zoe@example.com", other)).toHaveLength(1);
  });

  it("name and password change only for your own account, and other browsers are logged out", async () => {
    const [{ id }] = await make("zoe@example.com");
    for (const t of ["here", "there"]) await rows("select * from start_session($1, $2, $3)", [t, id, visit]);
    const name = async (who: string, where = visit) => (await rows<{ changed: boolean }>("select * from change_name($1, $2, 'Zoe Hill')", [where, who]))[0].changed;
    const password = async (who: string) => (await rows<{ changed: boolean }>("select * from change_password($1, $2, 'new.hash', 'here')", [visit, who]))[0].changed;
    expect(await name(id, await newVisit())).toBe(false);
    expect([await name("ana"), await password("ana")]).toEqual([false, false]); // Ana is shared by everyone
    expect([await name(id), await password(id)]).toEqual([true, true]);
    expect(await rows("select name, own from read_session('here')")).toEqual([{ name: "Zoe Hill", own: true }]);
    expect(await rows("select 1 from read_session('there')")).toEqual([]);
  });

  it("nobody can take over the email of the studio's own people, or sign up as staff", async () => {
    expect(await make("maya@balsa.example")).toEqual([]);
    const [{ id }] = await make("zoe@example.com");
    await expect(rows("update people set role = 'owner' where id = $1", [id])).rejects.toThrow(/check constraint/);
  });
});

describe("the message panel", () => {
  const send = async (who: string | null, body: string) => (await rows<{ id: string; email: string | null }>("select * from save_message($1, $2, 'other', 'high', 'waiting', '{}', 'Thanks', $3, $4)", [visit, body, who && "Zoe", who]))[0];
  const read = async (who: string | null) => (await rows<{ body: string; needsEmail: boolean }>("select * from my_messages($1, $2)", [visit, who]));

  it("asks for an email once, and the next messages carry it", async () => {
    const first = await send(null, "One");
    expect(first.email).toBeNull();
    await rows("select * from add_message_email($1, $2, 'v@example.com')", [visit, first.id]);
    expect((await send(null, "Two")).email).toBe("v@example.com");
    expect((await read(null)).map((m) => [m.body, m.needsEmail])).toEqual([["One", false], ["Two", false]]);
  });

  it("what a member wrote is gone from the screen after logging out", async () => {
    await send(null, "Before");
    await send("zoe@example.com", "Private");
    expect((await read("zoe@example.com")).map((m) => m.body)).toEqual(["Before", "Private"]);
    expect((await read("someone@example.com")).map((m) => m.body)).toEqual(["Before"]);
    expect((await read(null)).map((m) => m.body)).toEqual(["Before"]);
  });

  it("never shows the invented messages of the demo", async () => {
    await rows("select * from fill_visit($1)", [visit]);
    expect(await read(null)).toEqual([]);
  });
});

describe("a spot held by an assistant", () => {
  it("counts as taken, is let go after five minutes, and becomes the booking", async () => {
    const slot = await find((s) => s.left === 1 && s.kind !== "first");
    const left = async () => (await open()).find((s) => s.id === slot.id && s.date === slot.date)!.left;
    const hold = () => rows<{ status: string }>("select status from hold_class($1, $2, $3)", [visit, slot.id, slot.date]);
    expect(await hold()).toEqual([{ status: "held" }]);
    expect(await left()).toBe(0);
    await rows("update holds set expires_at = now() - interval '1 second'");
    expect(await left()).toBe(1);
    await hold();
    expect((await book(slot, "ana@example.com")).status).toBe("booked");
    expect(await rows("select 1 from holds")).toEqual([]);
  });
});

describe("the desk", () => {
  type Message = { data: { id: string; from_name: string; category: string; status: string; ai_draft: string | null; action: { class: number; date: string } | null; events: { what: string }[] } };
  const messages = async () => (await rows<Message>("select * from desk_messages($1)", [visit])).map((r) => r.data);
  const from = async (name: string) => (await messages()).find((m) => m.from_name === name)!;
  const answer = async (id: string, text: string) => (await rows<{ status: string }>("select * from answer_message($1, $2, $3, 'Maya')", [visit, id, text]))[0].status;
  beforeEach(() => rows("select * from fill_visit($1)", [visit]));

  it("puts health first, then whoever waits longest", async () => {
    expect((await messages()).slice(0, 3).map((m) => m.from_name)).toEqual(["Priya N.", "Lee W.", "Sam K."]);
  });

  it("does the prepared change only together with a person's yes, and only once", async () => {
    const sam = await from("Sam K.");
    const where = () => rows("select weekly_class_id as class, class_date::text as date from bookings where email = 'sam@example.com'");
    const before = await where();
    expect(before).not.toEqual([{ class: sam.action!.class, date: sam.action!.date }]);
    expect(await answer(sam.id, sam.ai_draft!)).toBe("sent");
    expect(await where()).toEqual([{ class: sam.action!.class, date: sam.action!.date }]);
    expect(await answer(sam.id, "Again")).toBe("already");
    expect((await from("Sam K.")).events.at(-1)!.what).toBe("Maya moved the class and approved the AI draft and sent it");
  });

  it("sends nothing when the class filled up in the meantime", async () => {
    const sam = await from("Sam K.");
    const target = (await open()).find((s) => s.id === sam.action!.class && s.date === sam.action!.date)!;
    for (let i = 0; i < target.left; i++) await book(target, `p${i}@example.com`);
    expect(await answer(sam.id, sam.ai_draft!)).toBe("full");
    expect((await from("Sam K.")).status).toBe("waiting");
  });

  it("the log says who changed an AI draft", async () => {
    const lee = await from("Lee W.");
    await answer(lee.id, "Hi Lee, my own words.");
    expect((await from("Lee W.")).events.at(-1)!.what).toBe("Maya returned one class and changed the AI draft and sent it");
  });

  it("can never hold an AI draft for a health message", async () => {
    const priya = await from("Priya N.");
    expect(await rows("select * from save_draft($1, $2, 'You can join!')", [visit, priya.id])).toEqual([{ saved: false }]);
    await expect(rows("update messages set ai_draft = 'You can join!' where id = $1", [priya.id])).rejects.toThrow(/check constraint/);
  });

  it("an email is added once, by the same visitor, and never changed", async () => {
    const [{ id }] = await rows<{ id: string }>("select * from save_message($1, 'My knee hurts', 'health_safety', 'urgent', 'waiting', '{}', 'Thanks')", [visit]);
    const add = async (who: string, email: string) => (await rows<{ saved: boolean }>("select * from add_message_email($1, $2, $3)", [who, id, email]))[0].saved;
    expect(await add(await newVisit(), "thief@example.com")).toBe(false);
    expect(await add(visit, "ana@example.com")).toBe(true);
    expect(await add(visit, "thief@example.com")).toBe(false);
  });

  it("shows private notes of a class only to its own instructor", async () => {
    const today = async (who: string | null) => (await rows<{ data: { instructor: string; people: unknown[] } }>("select * from desk_today($1, $2)", [visit, who])).map((r) => r.data);
    for (const who of ["maya", "jonah", "lena", null]) {
      for (const c of await today(who)) if (c.instructor !== who) expect(c.people).toEqual([]);
    }
    expect((await today("maya")).concat(await today("jonah"), await today("lena")).some((c) => c.people.length > 0)).toBe(true);
  });

  it("an instructor can't send a note for a colleague's student", async () => {
    const [mine] = await rows<{ id: string }>("select id from desk_notes($1, 'maya')", [visit]);
    const send = (who: string) => rows("select * from send_note($1, $2, $3, null, 'Well done', '', null, null)", [visit, mine.id, who]);
    expect(await send("lena")).toEqual([{ sent: false }]);
    expect(await send("maya")).toEqual([{ sent: true }]);
    expect(await send("maya")).toEqual([{ sent: false }]);
  });
});

describe("limits, sessions and versions", () => {
  it("counts tries and says stop", async () => {
    const turn = async () => (await rows<{ allowed: boolean }>("select * from take_turn('login:x', 3, 600)"))[0].allowed;
    expect([await turn(), await turn(), await turn(), await turn()]).toEqual([true, true, true, false]);
  });

  it("a session ends after a day, and at once after logging out", async () => {
    await rows("select * from start_session('a', 'ana', $1)", [visit]);
    const read = () => rows("select id from read_session('a')");
    expect(await read()).toEqual([{ id: "ana" }]);
    await rows("update sessions set expires_at = now() - interval '1 second'");
    expect(await read()).toEqual([]);
    await rows("update sessions set expires_at = now() + interval '1 hour'");
    await rows("select * from end_session('a')");
    expect(await read()).toEqual([]);
  });

  it("undo goes back one version at a time", async () => {
    const publish = (text: string) => rows("select * from publish_version($1, null, 't', 'm', $2, 30, 'Rabia')", [visit, text]);
    const now = async () => (await rows<{ instructions: string }>("select instructions from current_version($1)", [visit]))[0]?.instructions;
    await publish("one");
    await publish("two");
    expect(await now()).toBe("two");
    await rows("select * from undo_version($1)", [visit]);
    expect(await now()).toBe("one");
    await rows("select * from undo_version($1)", [visit]);
    expect(await now()).toBeUndefined();
  });
});

describe("who may touch the data", () => {
  // Read from the database itself, so a new table or function is tested without anyone thinking of it.
  const names = async (sql: string) => (await rows<{ name: string }>(sql)).map((r) => r.name);

  // These two roles are what someone gets with the public key, from any browser.
  describe.each(["anon", "authenticated"])("%s", (role) => {
    it("cannot read or change any table", async () => {
      const tables = await names("select tablename as name from pg_tables where schemaname = 'public'");
      expect(tables.length).toBeGreaterThan(14);
      await pg.exec(`reset role; set role ${role}`);
      for (const table of tables) {
        await expect(pg.query(`select * from ${table}`), table).rejects.toThrow(/permission denied for table/);
        await expect(pg.query(`delete from ${table}`), table).rejects.toThrow(/permission denied for table/);
      }
    });
    it("cannot run any function", async () => {
      const allowed = await names(`select p.oid::regprocedure::text as name from pg_proc p where p.pronamespace = 'public'::regnamespace and has_function_privilege('${role}', p.oid, 'execute')`);
      expect(allowed).toEqual([]);
      await pg.exec(`reset role; set role ${role}`);
      await expect(pg.query("select * from open_classes(7)")).rejects.toThrow(/permission denied for function/);
    });
  });

  it("every table has row level security on", async () => {
    expect(await names("select relname as name from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")).toEqual([]);
  });
});
