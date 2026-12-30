import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/** Every test uses its own person, because the database remembers. */
const person = () => `p${Date.now()}${Math.floor(Math.random() * 1e6)}@example.com`;

/** Our own error text. Next.js keeps an empty alert on the page too, for page changes. */
const problem = (page: Page) => page.locator("form [role=alert]");

async function fill(page: Page, email: string) {
  await page.getByLabel("Your name").fill("Ana Costa");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByLabel("Choose a password").fill("quiet-green-room");
}
const BOOK = "Create account and book";

/** Opens the panel of the first class that fits, and gives back how many places were left. */
async function pick(page: Page, name: RegExp, text: RegExp) {
  await page.goto("/schedule");
  for (const day of await page.getByRole("group", { name: "Day" }).getByRole("button").all()) {
    await day.click();
    const row = page.getByRole("listitem").filter({ hasText: text }).filter({ has: page.getByRole("link", { name }) }).first();
    if (await row.count()) {
      const left = Number((await row.innerText()).match(/(\d+) left/)?.[1] ?? 0);
      await row.getByRole("link", { name }).click();
      return left;
    }
  }
  throw new Error("No such class this week");
}

test("a visitor books a class, and the list shows one place less", async ({ page }) => {
  const left = await pick(page, /^Book: Mat/, /[3-9] left/);
  await fill(page, person());
  await page.getByRole("button", { name: BOOK }).click();
  await expect(page.getByRole("heading", { name: /^See you/ })).toBeFocused();
  await expect(page.getByRole("listitem").filter({ hasText: `${left - 1} left` }).first()).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Add to calendar" }).click();
  expect(readFileSync(await (await download).path(), "utf8")).toContain("SUMMARY:Mat Pilates at Balsa");
});

test("the form says what is missing, next to the right box", async ({ page }) => {
  await pick(page, /^Book: Mat/, /left/);
  await page.getByRole("button", { name: BOOK }).click();
  await expect(page.getByText("Write your name.")).toBeVisible();
  await fill(page, "ana@");
  await page.getByRole("button", { name: BOOK }).click();
  await expect(page.getByRole("textbox", { name: "Email" })).toHaveAttribute("aria-invalid", "true");
});

test("someone takes the last spot while you type: you are told, and offered the waitlist", async ({ page }) => {
  const left = await pick(page, /^Book: (Reformer|Restorative)/, /[1-4] left/);
  const url = await page.evaluate(() => document.querySelector("li.bg-sage a")!.getAttribute("href")!);
  const query = new URLSearchParams(url.split("?")[1]);
  for (let i = 0; i < left; i++) {
    await page.request.post("/api/book", { data: { classId: Number(query.get("class")), date: query.get("date"), name: "Someone else", email: person(), password: "quiet-green-room" } });
    await page.request.post("/api/logout", { data: {} });
  }
  await fill(page, person());
  await page.getByRole("button", { name: BOOK }).click();
  await expect(problem(page)).toHaveText("Someone just took the last spot. You are not booked.");
  // The account was made, so the second try only needs one click.
  await page.getByRole("button", { name: "Join the waitlist" }).click();
  await expect(page.getByText("You are number 1 in line.")).toBeVisible();
});

test("the free class is free once", async ({ page }) => {
  await pick(page, /^Book free/, /left/);
  await fill(page, person());
  await page.getByRole("button", { name: BOOK }).click();
  await expect(page.getByRole("heading", { name: /^See you/ })).toBeVisible();
  // The last free class of the week is a different one than the first.
  await page.goto("/schedule?show=first");
  for (const day of (await page.getByRole("group", { name: "Day" }).getByRole("button").all()).reverse()) {
    await day.click();
    const free = page.getByRole("link", { name: /^Book free/ });
    if (await free.count()) { await free.click(); break; }
  }
  await page.getByRole("button", { name: "Reserve my spot" }).click(); // logged in now, so nothing is asked again
  await expect(problem(page)).toHaveText("This email already has its free class. Pick any other class instead.");
});

test("an email that has an account: log in, and you are back at the same class", async ({ page }) => {
  await pick(page, /^Book: Mat/, /left/);
  await fill(page, "ana@example.com");
  await page.getByRole("button", { name: BOOK }).click();
  await expect(page.getByText("This email already has an account. Log in to use it.")).toBeVisible();
  await page.getByRole("dialog").getByRole("link", { name: "Log in" }).click();
  await page.waitForURL(/\/login\?next=/);
  await page.getByLabel("Email", { exact: true }).first().fill("ana@example.com");
  await page.getByLabel("Password").fill("balsa-demo");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Booking as Ana Costa")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mat Pilates", level: 2 })).toBeVisible();
});

test("the way back after a login never leaves the site", async ({ page }) => {
  for (const next of ["https://evil.example", "//evil.example", "/schedule/../../evil", "/desk"]) {
    await page.goto(`/login?next=${encodeURIComponent(next)}`);
    await page.getByRole("button", { name: /^Ana, a member/ }).click();
    await expect(page).toHaveURL("/my-classes");
    await page.request.post("/api/logout", { data: {} });
  }
});

test("on a phone the panel covers the screen, passes the accessibility check and closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await pick(page, /^Book: Mat/, /left/);
  const panel = page.getByRole("dialog");
  await expect(panel).toBeVisible();
  expect((await panel.boundingBox())!.width).toBe(390);
  expect((await new AxeBuilder({ page }).include("dialog[open]").analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});

test("a Book button on another page opens that class", async ({ page }) => {
  await page.goto("/classes/slow-flow");
  await page.getByRole("link", { name: "Book this class" }).click();
  await expect(page.getByRole("heading", { name: "Slow Flow Yoga", level: 2 })).toBeVisible();
});

test("picking a class keeps your filters, and Find my class jumps to the right day", async ({ page }) => {
  await page.goto("/schedule");
  await page.getByRole("button", { name: "Yoga", exact: true }).click();
  const days = page.getByRole("group", { name: "Day" }).getByRole("button");
  await days.nth(3).click();
  await page.getByRole("link", { name: /^Book: / }).first().click();
  await expect(page.getByRole("button", { name: "Yoga", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(days.nth(3)).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Stronger, at the weekend" }).click();
  await page.getByRole("link", { name: /^Book (Reformer|Mat)/ }).first().click();
  await expect(page.locator("[aria-pressed=true]").filter({ hasText: /^(Sat|Sun)/ })).toHaveCount(1);
});

test("a class more than a week away says when it opens", async ({ page }) => {
  await page.goto("/schedule");
  await page.getByRole("button", { name: "Later week" }).click();
  await page.getByRole("group", { name: "Day" }).getByRole("button").last().click();
  await expect(page.getByText(/^Opens /).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /^Book/ }).filter({ hasText: /^Book( free)?$/ })).toHaveCount(0);
});

test("a lost connection keeps what you typed", async ({ page }) => {
  await pick(page, /^Book: Mat/, /left/);
  await fill(page, "ana@example.com");
  await page.route("**/api/book", (route) => route.abort());
  await page.getByRole("button", { name: BOOK }).click();
  await expect(problem(page)).toContainText("did not go through");
  await expect(page.getByLabel("Your name")).toHaveValue("Ana Costa");
});
