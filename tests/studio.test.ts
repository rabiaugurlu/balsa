import { describe, expect, it } from "vitest";
import { PLAN_KINDS, PLANS } from "@/data/plans";
import { CLASSES, INSTRUCTORS } from "@/data/studio";
import { ANYTHING, classesFor, findClass, peopleIn, pickClasses, readWish, suggestDays, understood, without } from "@/lib/find-class";
import { usd } from "@/lib/money";
import { planAction, planPrices, plansLeft, singles } from "@/lib/plans";
import { studioTime } from "@/lib/calendar";
import { addDays, cancelText, daysFrom, filterSlots, studioToday } from "@/lib/timetable";
import { sampleWeek } from "./sample-week";

const TIMETABLE = await sampleWeek();

describe("the studio's own data", () => {
  it.each(CLASSES)("$name: the parts add up to the length", (c) => {
    expect(c.parts.reduce((sum, p) => sum + p.minutes, 0)).toBe(c.minutes);
  });

  it("no class has more free places than the room holds", () => {
    for (const slot of TIMETABLE) {
      const places = slot.kind === "first" ? 8 : CLASSES.find((c) => c.id === slot.kind)!.places;
      expect(slot.places).toBe(places); // the database and the class pages must say the same
      expect(slot.left).toBeLessThanOrEqual(places);
      expect(INSTRUCTORS[slot.instructor]).toBeDefined();
    }
  });

  it("nobody teaches two classes at once", () => {
    const keys = TIMETABLE.map((s) => `${s.day} ${s.time} ${s.instructor}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("prices", () => {
  it("are written the way people read them", () => {
    expect([32, 25.5, 1152].map(usd)).toEqual(["$32", "$25.50", "$1,152"]);
  });

  it("work out the totals the design shows", () => {
    expect(planPrices("4-weeks", "reformer")).toEqual({ perClass: "$27", pay: "$216 in total", saves: "$40" });
    expect(planPrices("one-year", "mat-and-yoga")).toEqual({ perClass: "$13.50", pay: "$108 a month", saves: "$816" });
    expect(singles("reformer").map((s) => s.price)).toEqual(["$32", "$144"]);
  });

  it("the desk gets its numbers from the price list", () => {
    expect(planAction("one-year", "reformer", "Zoe Hart")).toMatchObject({ total: 8, monthly: true, daysAhead: 30, due: "$160 for the first month", title: "Start One year, Reformer for Zoe" });
    expect(planAction("5-classes", "reformer", "Zoe")).toMatchObject({ total: 5, monthly: false, lasts: "3 months", due: "$144", detail: "5 classes, $144 in total. Say yes when the payment is in." });
  });

  it("says what is left on all plans together", () => {
    const plan = (total: number, used: number, classType = "reformer") => ({ total, used, classType });
    expect(plansLeft([])).toBeNull();
    expect(plansLeft([plan(5, 5)])).toBeNull();
    expect(plansLeft([plan(5, 4)])).toBe("You have 1 class left on your plan. Pick a class, there is nothing more to pay.");
    expect(plansLeft([plan(8, 3), plan(5, 0)])).toContain("10 classes left on your plan.");
    expect(plansLeft([plan(8, 0, "mat-and-yoga")])).toContain("on your plan for mat and yoga.");
  });

  it.each(PLAN_KINDS)("$label: a longer plan is always cheaper per class, and cheaper than one class", (kind) => {
    const costs = PLANS.map((p) => p.perClassUsd[kind.id]);
    expect(costs).toEqual([...costs].sort((a, b) => b - a));
    expect(costs[0]).toBeLessThan(kind.singleUsd);
  });
});

describe("dates", () => {
  it("uses the studio's day, not the server's", () => {
    // 05:00 on Thursday in London is still Wednesday evening in Portland.
    expect(studioToday(new Date("2026-12-31T05:00:00Z"))).toBe("2026-12-30");
  });

  it("counts over the end of a month and over the change of the clock", () => {
    expect(daysFrom("2026-12-30", 4)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(addDays("2027-03-13", 2)).toBe("2027-03-15"); // the clock changes on the 14th
  });

  it("puts a class in the calendar at the right moment, in winter and in summer", () => {
    expect(studioTime("2027-01-04", "18:00").toISOString()).toBe("2027-01-05T02:00:00.000Z");
    expect(studioTime("2027-07-05", "18:00").toISOString()).toBe("2027-07-06T01:00:00.000Z");
  });

  it("says until when cancelling is free", () => {
    const at = (time: string) => cancelText({ ...TIMETABLE[0], time });
    expect(at("18:00")).toBe("Cancel for free until 06:00 that day.");
    expect(at("08:30")).toBe("Cancel for free until 20:30 the day before.");
    expect(at("12:15")).toBe("Cancel for free until 00:15 that day.");
  });

  it("keeps classes for all levels when a level is chosen", () => {
    const monday = TIMETABLE.filter((s) => s.day === 0);
    expect(filterSlots(monday, "Yoga", "Advanced").map((s) => s.time)).toEqual(["19:30"]);
    expect(filterSlots(monday, "Pilates", "Beginner").map((s) => s.time)).toEqual(["09:00", "10:00"]);
  });
});

describe("find my class", () => {
  const names = (text: string) => {
    const result = findClass(text, TIMETABLE);
    return result.type === "found" ? result.classes.map((c) => c.slot) : result.type;
  };

  it("after work, something slow", () => {
    const slots = names("After work, something slow");
    expect(slots).not.toBeTypeOf("string");
    for (const s of slots as Exclude<typeof slots, string>) {
      expect(["slow-flow", "restorative"]).toContain(s.kind);
      expect(s.time >= "17:00").toBe(true);
    }
  });

  it("offers the free class first to someone new", () => {
    expect(names("First time, in the morning")).toMatchObject([{ kind: "first" }, {}, {}]);
  });

  it("only looks at the weekend when asked", () => {
    const slots = names("Stronger, at the weekend");
    for (const s of slots as Exclude<typeof slots, string>) expect(s.day).toBeGreaterThanOrEqual(5);
  });

  it("knows a day from its first three letters", () => {
    for (const [short, long] of [["Mon", "monday"], ["tues", "tuesday"], ["WED", "wednesday"], ["thu", "thursday"], ["fri evening", "friday evening"], ["sat", "saturday"], ["Sundays", "sunday"]]) {
      expect(names(short), short).toEqual(names(long));
    }
    expect(names("mo")).toBe("unclear");
  });

  it("offers to finish a day while you type", () => {
    expect(suggestDays("Fri")).toEqual(["Friday", "Friday morning", "Friday after work"]);
    expect(suggestDays("t")).toEqual([]);
    expect(suggestDays("tu")).toEqual(["Tuesday", "Tuesday morning", "Tuesday after work"]);
    expect(suggestDays("something slow on sa")).toEqual(["something slow on saturday"]);
    expect(suggestDays("morning")).toEqual([]);
  });

  it("a greeting or part of a word is not a wish", () => {
    for (const text of ["Good evening, do you have parking?", "It is nearly my turn", "The lights are bright"]) expect(readWish(text), text).toBeNull();
    expect(readWish("Good morning, is there yoga in the evening?")).toMatchObject({ from: 17, to: 24 });
  });

  it("says what it understood, in short words", () => {
    const labels = (text: string) => understood(readWish(text)!).map((p) => p.label);
    expect(labels("Something gentle after work, with my sister")).toEqual(["After 17:00", "Something gentle", "Two places"]);
    expect(labels("first time, saturday morning")).toEqual(["Sat", "Before 12:00", "First time"]);
    expect(labels("yoga on a weekday afternoon")).toEqual(["Weekdays", "12:00 to 18:00", "Yoga"]);
    expect(labels("strong, tuesday or thursday at lunch, three of us")).toEqual(["Tue, Thu", "12:00 to 14:00", "Something strong", "3 places"]);
    expect(labels("weekend pilates")).toEqual(["Weekend", "Pilates"]);
  });

  it("knows how many places are needed, and does not guess", () => {
    for (const text of ["with my sister", "my husband and I", "for two", "both of us", "can I bring a friend"]) expect(peopleIn(text), text).toBe(2);
    for (const text of ["my sister told me about you", "I have done yoga for two years", "with my instructor", "me"]) expect(peopleIn(text), text).toBe(1);
    const almostFull = TIMETABLE.map((s) => ({ ...s, left: 1 }));
    expect(findClass("yoga with my sister", almostFull).type).toBe("none");
    expect(findClass("yoga", almostFull).type).toBe("found");
    expect(readWish("can I come with a friend?")).toBeNull(); // no day, time or kind: a person should answer that
  });

  it("taking a part away gives at least as many classes, and the last one leaves every class", () => {
    const wish = readWish("first time, strong, tuesday morning, with my friend")!;
    let left = wish;
    for (const { part } of understood(wish)) {
      const before = classesFor(TIMETABLE, left).length;
      left = without(left, part);
      if (part !== "isNew") expect(classesFor(TIMETABLE, left).length, part).toBeGreaterThanOrEqual(before);
    }
    expect(left).toEqual(ANYTHING);
    expect(pickClasses(TIMETABLE, left).type).toBe("found");
  });

  it("never offers a class that is not open for booking yet", () => {
    const closed = TIMETABLE.map((s) => ({ ...s, bookable: false }));
    expect(findClass("monday morning", closed)).toMatchObject({ type: "none", wish: { days: [0], to: 12 } });
  });

  // Every day, time and kind together. Random sentences almost never land on a full class, so this asks for each one.
  it("never offers a full class", () => {
    const days = ["", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
    const times = ["", "morning", "lunch", "afternoon", "evening"];
    const kinds = ["", "reformer", "mat", "yoga", "slow", "strong", "first time"];
    expect(TIMETABLE.some((s) => s.left === 0)).toBe(true);
    for (const day of days) for (const time of times) for (const kind of kinds) {
      const text = `${day} ${time} ${kind}`;
      const result = findClass(text, TIMETABLE);
      if (result.type === "found") expect(result.classes.filter((c) => c.slot.left === 0), text).toEqual([]);
    }
  });

  it.each(["my back hurts, something slow", "I'm pregnant, saturday morning"])("sends a health question to an instructor: %s", (text) => {
    expect(names(text)).toBe("health");
  });

  it.each(["hello", "", "???"])("says so when it can't tell: %j", (text) => {
    expect(names(text)).toBe("unclear");
  });
});
