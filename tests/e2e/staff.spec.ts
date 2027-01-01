import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import type { Role } from "@/lib/db/calls";
import { ACTIONS_FOR, EMAILS, PAGES_FOR } from "../access";
import { logIn } from "./log-in";

const ROLES = Object.keys(EMAILS) as Role[];
const doIt = (page: Page, action: string, data: object = {}) => page.request.post(`/api/do/${action}`, { data });

test.describe("who may do what", () => {
  for (const role of ROLES) {
    test(`${role}: only their own pages open`, async ({ page }) => {
      await logIn(page, role);
      for (const [path, roles] of Object.entries(PAGES_FOR)) {
        expect((await page.request.get(path)).status(), path).toBe(roles.includes(role) ? 200 : 404);
      }
    });

    test(`${role}: only their own actions work`, async ({ page }) => {
      await logIn(page, role);
      for (const [action, roles] of Object.entries(ACTIONS_FOR)) {
        // Broken input on purpose: a 400 or 409 proves the role was allowed in, and nothing is changed.
        const status = (await doIt(page, action, { nothing: "here", id: 1, on: "x", instructions: 5 })).status();
        if (roles.includes(role)) expect(status, action).not.toBe(403);
        else expect(status, action).toBe(403);
      }
    });
  }

  test("without a login: every page leads to the login, every action says no", async ({ page, request }) => {
    for (const path of Object.keys(PAGES_FOR)) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/login$/);
    }
    for (const action of Object.keys(ACTIONS_FOR)) expect((await request.post(`/api/do/${action}`, { data: {} })).status(), action).toBe(401);
    expect((await request.post("/api/do/constructor", { data: {} })).status()).toBe(404);
  });

  test("a made-up cookie opens nothing, and a logged-out one stops at once", async ({ page, context }) => {
    await logIn(page, "owner");
    const cookie = (await context.cookies()).find((c) => c.name === "balsa_session")!;
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });
    await page.request.post("/api/logout", { data: {} });
    await context.addCookies([{ ...cookie }]); // someone kept a copy
    await page.goto("/desk");
    await expect(page).toHaveURL(/\/login$/);
    await context.addCookies([{ name: "balsa_who", value: "owner.X", url: "http://localhost:3000" }]);
    expect((await doIt(page, "set-ai", { on: false })).status()).toBe(401);
  });

  test("a login that ended on the server is not shown as logged in", async ({ page, context }) => {
    // The cookie of the header is still here, but nothing is behind it. This is what a restart or an old cookie looks like.
    await context.addCookies([{ name: "balsa_who", value: "member.h", url: "http://localhost:3000" }]);
    await page.goto("/");
    await expect(page.getByRole("banner").getByRole("link", { name: "Log in" })).toBeVisible();
    await expect.poll(async () => (await context.cookies()).some((c) => c.name === "balsa_who")).toBe(false);
    await expect(page.getByRole("banner").getByRole("link", { name: "Log in" })).toBeVisible(); // and it stays that way
  });

  test("one person's message can't be reached from someone else's copy", async ({ browser }) => {
    const [a, b] = [await browser.newPage(), await browser.newPage()];
    await logIn(a, "owner");
    await logIn(b, "owner");
    await a.goto("/desk");
    const link = await a.getByRole("link", { name: /Lee W\./ }).getAttribute("href");
    const id = new URLSearchParams(link!.split("?")[1]).get("m");
    expect((await doIt(b, "answer-message", { id, reply: "Not mine" })).status()).toBe(409);
    await a.reload();
    await expect(a.getByRole("link", { name: /Lee W\./ })).toContainText("Needs you");
  });
});

test.describe("login", () => {
  test("a wrong password and an unknown email sound the same", async ({ request }) => {
    const say = async (email: string) => {
      const answer = await request.post("/api/login", { data: { email, password: "wrong" } });
      return [answer.status(), await answer.text()];
    };
    expect(await say(EMAILS.owner)).toEqual(await say("nobody@example.com"));
  });

  test("the form logs in, the header shows it, and logging out works", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email", { exact: true }).first().fill(EMAILS.member);
    await page.getByLabel("Password").fill("balsa-demo");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("heading", { name: "Hello, Ana" })).toBeVisible();
    await page.goto("/");
    await expect(page.getByRole("banner").getByRole("button", { name: "Ana, your account" })).toBeVisible();
    await page.getByRole("button", { name: "Ana, your account" }).click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Log out" })).toHaveCount(0);
    await page.getByRole("button", { name: "Ana, your account" }).click();
    expect((await new AxeBuilder({ page }).include("header").analyze()).violations.map((v) => v.id)).toEqual([]);
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page.getByRole("banner").getByRole("link", { name: "Log in" })).toBeVisible();
  });
});

test.describe("every page with a login", () => {
  for (const [path, [role]] of Object.entries(PAGES_FOR)) {
    for (const [width, colorScheme] of [[1440, "light"], [390, "dark"]] as const) {
      test(`${path} at ${width}, ${colorScheme}: accessible, nothing cut off, no errors, strict scripts`, async ({ page }) => {
        const errors: string[] = [];
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        page.on("pageerror", (e) => errors.push(e.message));
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await logIn(page, role);
        const response = await page.goto(path, { waitUntil: "networkidle" });
        const policy = response!.headers()["content-security-policy"];
        expect(policy).toMatch(/script-src 'self' 'nonce-/);
        expect(policy.split("script-src")[1].split(";")[0]).not.toContain("unsafe-inline");
        expect(response!.headers()["cache-control"]).toContain("no-store");
        await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme); // our own small script was allowed
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
        const cut = await page.evaluate(() => [...document.querySelectorAll("main *")].find((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest("svg"))?.outerHTML.slice(0, 160));
        expect(cut).toBeUndefined();
        expect(errors).toEqual([]);
      });
    }
  }
});

test.describe("a day at the desk", () => {
  test("a visitor asks, the instructor answers, the visitor reads it", async ({ page }) => {
    await page.request.post("/api/message", { data: { message: "My knee hurts since Monday, what now?" } });
    await logIn(page, "instructor");
    await page.goto("/desk");
    const link = page.getByRole("link", { name: /My knee hurts since Monday/ });
    await link.click();
    await expect(page.getByText("Sorted as health, so AI writes no draft")).toBeVisible();
    await expect(page.getByRole("button", { name: "Ask AI for a draft" })).toHaveCount(0);
    await page.getByRole("button", { name: "Send reply" }).click();
    await expect(page.getByText("Write the reply first.")).toBeVisible();
    await page.getByLabel("Your reply").fill("Thank you for telling me. Please see your physio first, then we plan it together.");
    await page.getByRole("button", { name: "Send reply" }).click();
    await expect(page.getByText("Lena wrote and sent the reply")).toBeVisible();

    await page.goto("/");
    await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Message us" }).click();
    await expect(page.getByText("Please see your physio first")).toBeVisible();
  });

  test("AI drafts, a person changes it, and the log says so", async ({ page }) => {
    await page.request.post("/api/message", { data: { message: "Do you sell gift cards for my sister?" } });
    await logIn(page, "owner");
    await page.goto("/desk");
    await page.getByRole("link", { name: /gift cards/ }).click();
    await page.getByRole("button", { name: "Ask AI for a draft" }).click();
    const reply = page.getByLabel("Reply, written by AI. Please check it");
    await expect(reply).toHaveValue(/thanks for writing/);
    await reply.fill("Hi, yes we do. Come by the desk.");
    await page.getByRole("button", { name: "Send reply" }).click();
    await expect(page.getByText("Maya changed the AI draft and sent it")).toBeVisible();
    await page.goto("/desk/ai-check");
    await expect(page.getByRole("heading", { name: "Reply to Visitor" })).toBeVisible();
  });

  test("a prepared change happens with the reply", async ({ page }) => {
    await logIn(page, "owner");
    await page.goto("/desk");
    await page.getByRole("link", { name: /Sam K\./ }).click();
    await expect(page.getByText("Needs your yes")).toBeVisible();
    await page.getByRole("button", { name: "Move and send" }).click();
    await expect(page.getByText("Maya moved the class and approved the AI draft and sent it")).toBeVisible();
  });

  test("with AI off, our own lists still answer plain questions, and a person reads the rest", async ({ page }) => {
    await logIn(page, "owner");
    const ask = async (message: string) => (await (await page.request.post("/api/message", { data: { message } })).json());
    await page.goto("/desk/settings");
    await page.getByRole("button", { name: "Turn AI off" }).click();
    await expect(page.getByRole("heading", { name: "AI is off" })).toBeVisible();
    expect(await ask("How much is a mat class?")).toMatchObject({ reply: "A single Mat Pilates class is $22.", waiting: false });
    expect(await ask("Do you rent the room for a birthday?")).toMatchObject({ waiting: true });
    await page.goto("/desk");
    await page.getByRole("link", { name: /rent the room/ }).first().click();
    await expect(page.getByRole("button", { name: "Ask AI for a draft" })).toHaveCount(0);
  });

  test("a note after class: health is refused, a person approves, the member sees it", async ({ page }) => {
    await logIn(page, "owner");
    await page.goto("/desk/after-class");
    await page.getByRole("button", { name: "Write it instead" }).click();
    const words = page.getByLabel("What happened in class?");
    await words.fill("Ana was strong but her knee hurts.");
    await page.getByRole("button", { name: "Make a note of it" }).click();
    await expect(page.getByText("That mentions someone’s health.")).toBeVisible();
    await words.fill("Her balance is much better. Next time one more spring.");
    await page.getByRole("button", { name: "Make a note of it" }).click();
    const note = page.getByLabel("Your note to Ana");
    await expect(note).toHaveValue(/balance/);
    await expect(page.getByText("The recording is already gone")).toHaveCount(0); // typed, so there never was one
    await note.fill("Your balance is much better. See you soon.");
    await page.getByRole("button", { name: "Send to Ana" }).click();
    await expect(page.getByRole("heading", { name: "Sent to Ana" })).toBeVisible();
    await logIn(page, "member");
    await page.goto("/my-classes");
    await expect(page.getByText("Your balance is much better. See you soon.")).toBeVisible();
    await expect(page.getByText("Written with AI, approved by Maya")).toBeVisible();
  });

  test("support tests a fix, publishes it and takes it back", async ({ page }) => {
    test.setTimeout(90_000);
    await logIn(page, "support");
    await page.goto("/support");
    await page.getByRole("button", { name: "Run the 30 checks" }).click();
    const fix = page.getByLabel("Fix: one instruction for AI");
    await fix.waitFor({ timeout: 40_000 });
    await fix.fill("Ask which class suits the person before anything moves.");
    await page.getByRole("button", { name: "Run the 30 checks" }).click();
    await page.getByRole("button", { name: "Publish" }).click({ timeout: 40_000 });
    await expect(page.getByText("This fix is live.")).toBeVisible();
    await page.goto("/support/history");
    await expect(page.getByText("Can you move me to next week?")).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await page.getByRole("button", { name: "Yes" }).click();
    await expect(page.getByText("Undone")).toBeVisible();
  });

  test("nobody can publish without a finished run", async ({ page }) => {
    await logIn(page, "support");
    const { id } = await (await doIt(page, "start-run", { instructions: "x" })).json();
    expect((await doIt(page, "publish", { run: id, issue: null, title: "x" })).status()).toBe(409);
  });
});

test.describe("members", () => {
  test("book with a plan, cancel, pause", async ({ page }) => {
    await logIn(page, "member");
    await page.goto("/my-classes");
    const left = page.getByText(/\d+ of 8 classes left/);
    await expect(left).toContainText("5");
    await page.goto("/schedule");
    for (const day of (await page.getByRole("group", { name: "Day" }).getByRole("button").all()).reverse()) {
      await day.click();
      const book = page.getByRole("link", { name: /^Book: Mat/ });
      if (await book.count()) { await book.first().click(); break; }
    }
    await expect(page.getByText("1 of your 5 classes")).toBeVisible();
    await expect(page.getByText("Booking as Ana Costa")).toBeVisible();
    await expect(page.getByLabel("Your name")).toHaveCount(0);
    await page.getByRole("button", { name: "Reserve my spot" }).click();
    await expect(page.getByRole("heading", { name: /^See you/ })).toBeVisible();
    await page.goto("/my-classes");
    await expect(left).toContainText("4");
    await page.getByRole("button", { name: /^Cancel Mat Pilates/ }).click();
    await page.getByRole("button", { name: "Yes" }).click();
    await expect(left).toContainText("5");
    await page.getByRole("button", { name: "Pause for two weeks" }).click();
    await page.getByRole("button", { name: "Yes" }).click();
    await expect(page.getByText(/^Paused until/)).toBeVisible();
  });

  test("the whole story: free class with an account, five classes, the desk says yes, and the plan pays", async ({ page }) => {
    const email = `zoe${Date.now()}@example.com`;
    await page.goto("/classes");
    await page.getByRole("link", { name: "See free class times" }).first().click();
    await expect(page.getByRole("heading", { name: "Your free first class" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Find my class" })).toHaveCount(0);
    await page.getByRole("link", { name: /^Book free/ }).first().click();
    await page.getByLabel("Your name").fill("Zoe Hart");
    await page.getByRole("textbox", { name: "Email" }).fill(email);
    const password = page.getByLabel("Choose a password");
    await page.getByRole("button", { name: "Create account and book" }).click();
    await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
    await password.fill("quiet-green-room");
    await page.getByRole("button", { name: "Create account and book" }).click();
    await expect(page.getByRole("heading", { name: /^See you/ })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("button", { name: "Zoe, your account" })).toBeVisible();
    await page.getByRole("link", { name: "See my classes" }).click();
    await expect(page.getByRole("heading", { name: "Hello, Zoe" })).toBeVisible();
    await expect(page.getByText("Free first class")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your next class" })).toBeVisible(); // the free class card is gone

    await page.goto("/memberships");
    await page.getByRole("button", { name: "Choose Five classes" }).click();
    await page.getByRole("button", { name: "Start with five classes" }).click();
    await expect(page.getByLabel("Your name")).toHaveCount(0);
    await page.getByRole("button", { name: "Send my request" }).click();
    await page.getByRole("link", { name: "See the next step" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: "Pay $144 at the studio" })).toHaveAttribute("aria-current", "step");
    await page.goto("/schedule");
    await expect(page.getByText("Your plan starts when you have paid at the studio.")).toBeVisible();

    await logIn(page, "owner");
    await page.goto("/desk");
    await page.getByRole("link", { name: /Zoe Hart/ }).click();
    await expect(page.getByText("Start Five classes, Reformer for Zoe")).toBeVisible();
    await page.getByRole("button", { name: "Paid, start it" }).click();
    await expect(page.getByText("Maya started the plan and wrote and sent the reply")).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await page.waitForURL("/");

    await page.goto("/login");
    await page.getByLabel("Email", { exact: true }).first().fill(email);
    await page.getByLabel("Password").fill("quiet-green-room");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText(/^5 of 5 classes left/)).toBeVisible();
    await expect(page.getByText(/^Paid at the desk, \d/)).toBeVisible();
    await page.getByRole("link", { name: "Book with your plan" }).click();
    await expect(page.getByText("You have 5 classes left on your plan. Pick a class, there is nothing more to pay.")).toBeVisible();
    for (const day of (await page.getByRole("group", { name: "Day" }).getByRole("button").all()).reverse()) {
      await day.click();
      const book = page.getByRole("link", { name: /^Book: Mat/ });
      if (await book.count()) { await book.first().click(); break; }
    }
    await expect(page.getByText("1 of your 5 classes")).toBeVisible();
    await page.getByRole("button", { name: "Reserve my spot" }).click();
    await expect(page.getByText("Paid with your plan. 4 left.")).toBeVisible();
    await page.getByRole("link", { name: "See my classes" }).click();
    await expect(page.getByText(/^4 of 5 classes left/)).toBeVisible();
  });

  test("a member changes their name and password; the shared demo person can't", async ({ page, browser }) => {
    const data = { name: "Zoe Hart", email: "zoe@example.com", password: "quiet-green-room" };
    await page.request.post("/api/account", { data });
    await page.goto("/account");
    await page.getByLabel("Name", { exact: true }).fill("Zoë Hill");
    await page.getByRole("button", { name: "Save my name" }).click();
    await expect(page.getByRole("banner").getByRole("button", { name: "Zoë, your account" })).toBeVisible();
    await page.getByLabel("Password now").fill("wrong");
    await page.getByLabel("New password").fill("another-green-room");
    await page.getByRole("button", { name: "Save my password" }).click();
    await expect(page.getByText("That is not your password now.")).toBeVisible();
    await page.getByLabel("Password now").fill(data.password);
    await page.getByRole("button", { name: "Save my password" }).click();
    await expect(page.locator("form").filter({ has: page.getByLabel("New password") }).getByRole("status")).toHaveText("Saved");
    expect((await page.request.post("/api/login", { data })).status()).toBe(401);
    expect((await page.request.post("/api/login", { data: { ...data, password: "another-green-room" } })).status()).toBe(200);

    const ana = await browser.newPage();
    await logIn(ana, "member");
    await ana.goto("/account");
    await expect(ana.getByRole("button", { name: "Save my name" })).toBeDisabled();
    expect((await doIt(ana, "change-name", { name: "Hacked" })).status()).toBe(409);
    expect((await doIt(ana, "change-password", { current: "balsa-demo", next: "hacked-hacked" })).status()).toBe(409);
    await ana.close();
  });

  test("an account stays in its own copy, and one email makes one account", async ({ page, browser }) => {
    const data = { name: "Zoe", email: "zoe@example.com", password: "quiet-green-room" };
    expect((await page.request.post("/api/account", { data })).status()).toBe(200);
    expect((await page.request.post("/api/account", { data })).status()).toBe(409);
    expect((await page.request.post("/api/account", { data: { ...data, email: EMAILS.owner } })).status()).toBe(409);
    expect((await page.request.post("/api/account", { data: { ...data, email: "x@example.com", role: "owner" } })).status()).toBe(200);
    expect((await page.request.get("/desk")).status()).toBe(404); // asking for a role changes nothing
    const other = await browser.newContext();
    expect((await other.request.post("/api/login", { data })).status()).toBe(401);
    await other.close();
  });

  test("a member can't book in someone else's name", async ({ page }) => {
    await logIn(page, "member");
    await page.goto("/schedule");
    await page.getByRole("group", { name: "Day" }).getByRole("button").nth(3).click(); // today can be over already
    const link = await page.getByRole("link", { name: /^Book: / }).first().getAttribute("href");
    const query = new URLSearchParams(link!.split("?")[1]);
    await page.request.post("/api/book", { data: { classId: Number(query.get("class")), date: query.get("date"), name: "Sam", email: "sam@example.com" } });
    const again = await page.request.post("/api/book", { data: { classId: Number(query.get("class")), date: query.get("date"), name: "Ana", email: EMAILS.member } });
    expect(await again.json()).toMatchObject({ status: "already" }); // the first one was saved as Ana
  });

  test("Delete everything I sent really deletes it", async ({ page, context }) => {
    await page.request.post("/api/message", { data: { message: "Do you sell gift cards?" } });
    await logIn(page, "owner");
    await page.goto("/privacy");
    await page.getByRole("button", { name: "Delete everything I sent" }).click();
    await page.getByRole("button", { name: "Yes" }).click();
    await page.waitForURL("/");
    expect((await context.cookies()).filter((c) => c.name.startsWith("balsa"))).toEqual([]);
    await logIn(page, "owner");
    await page.goto("/desk");
    await expect(page.getByText("gift cards")).toHaveCount(0);
  });
});

test.describe("an assistant", () => {
  test("holds a spot, and only the person books it", async ({ page }) => {
    await page.goto("/schedule");
    await page.getByRole("button", { name: "Watch an example" }).click();
    await expect(page.getByText("Your spot is held. You decide.")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/^Held for [45]:\d\d/)).toBeVisible();
    await page.getByRole("button", { name: "Confirm" }).click();
    await page.getByLabel("Your name").fill("Zoe Hart");
    await page.getByRole("textbox", { name: "Email" }).fill("zoe@example.com");
    await page.getByLabel("Choose a password").fill("quiet-green-room");
    await page.getByRole("button", { name: "Create account and book" }).click();
    await expect(page.getByRole("heading", { name: /^See you/ })).toBeVisible();
    await expect(page.getByText("Your spot is held.")).toHaveCount(0);
  });

  test("gets two tools from the browser, and neither can book", async ({ page }) => {
    // Chrome's own interface is still a trial, so this stands in for it.
    await page.addInitScript(() => {
      const tools: Record<string, { execute: (input: object) => Promise<{ content: { text: string }[] }> }> = {};
      Object.assign(window, { tools });
      Object.defineProperty(document, "modelContext", { value: { registerTool: (t: { name: string; execute: never }) => { tools[t.name] = t; } } });
    });
    await page.goto("/schedule", { waitUntil: "networkidle" });
    const use = (name: string, input: object) => page.evaluate(async ([n, i]) => (await (window as never as { tools: Record<string, { execute: (x: object) => Promise<{ content: { text: string }[] }> }> }).tools[n as string].execute(i as object)).content[0].text, [name, input] as const);
    expect(await page.evaluate(() => Object.keys((window as never as { tools: object }).tools).sort())).toEqual(["hold_spot", "search_classes"]);
    expect(await use("search_classes", { wish: "my back hurts" })).toContain("belongs to an instructor");
    const found = await use("search_classes", { wish: "pilates in the morning" });
    const [, id, date] = found.match(/class (\d+), date ([\d-]+)/)!;
    expect(await use("hold_spot", { class: 9999, date })).toContain("can't be held");
    expect(await use("hold_spot", { class: Number(id), date })).toContain("Nothing is booked yet");
    await expect(page.getByText("Your spot is held. You decide.")).toBeVisible();
    await page.getByRole("button", { name: "Let it go" }).click();
    await expect(page.getByRole("button", { name: "Watch an example" })).toBeVisible();
  });
});

test("Find my class asks AI only for a sentence the rules can't read, and says who read it", async ({ page }) => {
  let asked = 0;
  page.on("request", (r) => { if (r.url().endsWith("/api/find")) asked++; });
  await page.goto("/schedule");
  const box = page.getByLabel("What are you looking for?");
  await box.fill("something slow in the evening");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.getByText("Our own rules read this one")).toBeVisible();
  expect(asked).toBe(0);
  await box.fill("I want to unwind");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.getByRole("link", { name: /^Book Restorative/ }).first()).toBeVisible();
  await expect(page.getByText("AI read this sentence.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Take away: Restorative Yoga" })).toBeVisible();
  expect(asked).toBe(1);
});
