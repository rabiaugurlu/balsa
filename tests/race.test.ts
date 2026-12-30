import { readdirSync, readFileSync } from "node:fs";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/*
  Many people press "Reserve" in the same moment. The in-memory database has one connection
  and can't show this, so it needs a real server. GitHub starts one for this test.
  On your own computer it is skipped.
*/
const url = process.env.TEST_DATABASE_URL;

describe.skipIf(!url)("two people, one last spot", () => {
  let visit: string;
  const pool = new Pool({ connectionString: url, max: 40 });

  beforeAll(async () => {
    await pool.query("drop schema public cascade; create schema public;");
    for (const role of ["anon", "authenticated", "service_role"]) {
      await pool.query(`do $$ begin create role ${role}; exception when duplicate_object then null; end $$`);
    }
    for (const file of readdirSync("supabase/migrations").sort()) await pool.query(readFileSync(`supabase/migrations/${file}`, "utf8"));
    await pool.query(readFileSync("supabase/seed.sql", "utf8"));
    visit = (await pool.query("select * from use_visit(null)")).rows[0].id;
  });
  afterAll(() => pool.end());

  const book = async (slot: { id: number; date: string }, email: string, waitlist = false) =>
    (await pool.query("select * from book_class($1, $2, $3, 'A', $4, '', $5)", [visit, slot.id, slot.date, email, waitlist])).rows[0].status as string;
  const slots = async (where: string) => (await pool.query(`select * from open_classes(8, $1) where bookable and ${where}`, [visit])).rows;
  const count = (all: string[], one: string) => all.filter((s) => s === one).length;

  it("one class left on a plan, two bookings in the same moment: the plan pays for one", async () => {
    const email = "last@example.com";
    await pool.query("insert into plans (visit_id, email, plan, class_type, total, starts_on, ends_on) values ($1, $2, '5-classes', 'reformer', 1, current_date - 5, current_date + 30)", [visit, email]);
    const [a, b] = await slots("kind <> 'first' and \"left\" > 0");
    const [one, two] = [await pool.connect(), await pool.connect()];
    const book = (client: typeof one, s: typeof a) => client.query("select * from book_class($1, $2, $3, 'A', $4, '', false, $4)", [visit, s.id, s.date, email]);
    // The first one has booked but is not finished yet when the second one starts.
    await one.query("begin");
    await book(one, a);
    const second = book(two, b);
    await new Promise((done) => setTimeout(done, 200));
    await one.query("commit");
    await second;
    one.release();
    two.release();
    expect((await pool.query("select 1 from bookings where email = $1", [email])).rowCount).toBe(2);
    expect((await pool.query("select 1 from plan_uses u join plans p on p.id = u.plan_id where p.email = $1", [email])).rowCount).toBe(1);
    await pool.query("delete from bookings where email = $1", [email]);
  });

  it("40 people at once: exactly as many bookings as places", async () => {
    for (const slot of (await slots("kind <> 'first' and \"left\" between 1 and 5")).slice(0, 8)) {
      const answers = await Promise.all(Array.from({ length: 40 }, (_, i) => book(slot, `p${i}@example.com`)));
      expect(count(answers, "booked")).toBe(slot.left);
      expect(count(answers, "full")).toBe(40 - slot.left);
    }
  });

  it("one person pressing the button 20 times gets one place", async () => {
    const [slot] = await slots("kind <> 'first' and \"left\" > 5");
    const answers = await Promise.all(Array.from({ length: 20 }, () => book(slot, "ana@example.com")));
    expect(count(answers, "booked")).toBe(1);
    expect(count(answers, "already")).toBe(19);
  });

  it("one person asking for every free class at once gets one", async () => {
    const free = await slots("kind = 'first'");
    expect(free.length).toBeGreaterThan(1);
    const answers = await Promise.all(free.flatMap((s) => [book(s, "free@example.com"), book(s, "free@example.com")]));
    expect(count(answers, "booked")).toBe(1);
  });

  it("two people answering one message at once: one reply goes out", async () => {
    await pool.query("select * from fill_visit($1)", [visit]);
    const { id } = (await pool.query("select id from messages where from_name = 'Lee W.'")).rows[0];
    const send = (who: string) => pool.query("select * from answer_message($1, $2, 'Hi Lee', $3)", [visit, id, who]);
    const answers = await Promise.all(Array.from({ length: 10 }, (_, i) => send(`Person ${i}`)));
    expect(count(answers.map((a) => a.rows[0].status), "sent")).toBe(1);
    expect((await pool.query("select 1 from plan_uses u join plans p on p.id = u.plan_id where p.email = 'lee@example.com'")).rowCount).toBe(5); // one class returned, not ten
  });

  it("cancelling and booking at the same time never lock each other out", async () => {
    const [slot] = await slots("kind = 'mat' and \"left\" > 3");
    await Promise.all(["a", "b", "c"].map((p) => book(slot, `${p}-x@example.com`)));
    const mine = (await pool.query("select id, email from bookings where email like '%-x@example.com'")).rows;
    const work = [
      ...mine.map((b) => pool.query("select * from cancel_booking($1, $2, $3)", [visit, b.id, b.email])),
      ...Array.from({ length: 10 }, (_, i) => book(slot, `y${i}@example.com`, true)),
    ];
    await expect(Promise.all(work)).resolves.toHaveLength(13);
    const { rows } = await pool.query("select count(*)::int as n from bookings where weekly_class_id = $1 and class_date = $2 and status = 'booked' and visit_id = $3", [slot.id, slot.date, visit]);
    expect(rows[0].n).toBeLessThanOrEqual(slot.left);
  });
});
