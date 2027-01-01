import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const phone = { width: 390, height: 844 };

async function openMessage(page: Page) {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Message us" }).click();
  return page.getByRole("dialog", { name: "Message the studio" });
}

test("the theme choice is remembered", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch between light and dark" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("the phone menu opens, closes with Escape and leads to a page", async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu.getByRole("link", { name: "Classes" })).toBeVisible();
  expect((await new AxeBuilder({ page }).include("dialog[open]").analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  await menu.getByRole("link", { name: "Classes" }).click();
  await expect(page).toHaveURL("/classes");
  await expect(menu).toBeHidden();
});

test("a keyboard is enough to send a message", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  const open = page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Message us" });
  await open.focus();
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: "Message the studio" });
  await panel.getByLabel("Your message").focus();
  await page.keyboard.type("How much is a mat class?");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(panel.getByText("A single Mat Pilates class is $22.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(open).toBeFocused();
});

test("a health message gets the approved text", async ({ page }) => {
  const panel = await openMessage(page);
  await panel.getByRole("button", { name: "I have a knee injury. Can I join?" }).click();
  await panel.getByRole("button", { name: "Send" }).click();
  await expect(panel.getByText("Please check with your doctor or physio first.")).toBeVisible();
});

test("an empty message is explained, and a lost connection keeps the text", async ({ page }) => {
  const panel = await openMessage(page);
  await panel.getByRole("button", { name: "Send" }).click();
  await expect(panel.getByRole("alert")).toHaveText("Write your question first.");
  await page.route("**/api/message", (route) => route.abort());
  await panel.getByLabel("Your message").fill("Do you sell gift cards?");
  await panel.getByRole("button", { name: "Send" }).click();
  await expect(panel.getByRole("alert")).toContainText("did not go through");
  await expect(panel.getByLabel("Your message")).toHaveValue("Do you sell gift cards?");
});

test("what someone writes is shown as text and never run as code", async ({ page }) => {
  const panel = await openMessage(page);
  await panel.getByLabel("Your message").fill('<img src=x onerror="window.hacked=1">');
  await panel.getByRole("button", { name: "Send" }).click();
  await expect(panel.getByText('<img src=x onerror="window.hacked=1">')).toBeVisible();
  expect(await page.evaluate(() => "hacked" in window)).toBe(false);
});

test("the week can be filtered, and an empty day points to the next class", async ({ page }) => {
  await page.goto("/");
  const week = page.locator("#week");
  await week.getByRole("button", { name: /^Tue/ }).click(); // the studio has no free first class on Tuesdays
  await week.getByRole("button", { name: "First class" }).click();
  await expect(week.getByText("Nothing like this on Tuesday.")).toBeVisible();
  await week.getByRole("button", { name: /^Go to/ }).click();
  await expect(week.getByRole("listitem")).toHaveCount(1);
});

test("find my class answers, and sends pain to an instructor", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "After work, something slow" }).click();
  await expect(page.getByText("For example:")).toHaveCount(0); // the answer takes the place of the example
  await expect(page.getByRole("button", { name: "Take away: After 17:00" })).toBeVisible();
  await page.getByLabel("What are you looking for?").fill("my back hurts");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.getByText("That sounds like a question for an instructor.")).toBeVisible();
});

test("a health message asks for an email, so an instructor can write back", async ({ page }) => {
  const panel = await openMessage(page);
  await panel.getByLabel("Your message").fill("I have a problem with my leg, which class do you suggest?");
  await panel.getByRole("button", { name: "Send" }).click();
  const email = panel.getByLabel("Where can we write back?");
  await email.fill("ana@");
  await panel.getByRole("button", { name: "Save my email" }).click();
  await expect(panel.getByText("Write a full email address")).toBeVisible();
  await email.fill("ana@example.com");
  await panel.getByRole("button", { name: "Save my email" }).click();
  await expect(panel.getByText("The answer comes here, and in a real studio also to ana@example.com.")).toBeVisible();

  // The next question doesn't ask again, and the conversation is still there after a reload.
  await panel.getByLabel("Your message").fill("Do you sell gift cards?");
  await panel.getByRole("button", { name: "Send" }).click();
  await expect(panel.getByText("Waiting for a person to answer").first()).toBeVisible();
  await expect(panel.getByLabel("Where can we write back?")).toHaveCount(0);
  await openMessage(page);
  await expect(panel.getByText("Do you sell gift cards?")).toBeVisible();
  await expect(panel.getByText("I have a problem with my leg")).toBeVisible();
});

test("a price question is closed, so it asks for nothing", async ({ page }) => {
  const reply = await page.request.post("/api/message", { data: { message: "How much is a mat class?" } });
  expect(await reply.json()).toMatchObject({ reply: expect.stringContaining("$22") });
});

test("a plan shows its own price", async ({ page }) => {
  await page.goto("/memberships");
  await page.getByRole("button", { name: "Mat and yoga" }).click();
  await page.getByRole("button", { name: /^One year/ }).click();
  await expect(page.getByText("$108 a month, for 12 months")).toBeVisible();
  await page.getByRole("button", { name: "Start with one year" }).click();
  await page.getByRole("button", { name: "Create account and ask" }).click();
  await expect(page.getByText("Write your name.")).toBeVisible();
  await page.getByLabel("Your name").fill("Ana Costa");
  await page.getByRole("textbox", { name: "Email" }).fill("zoe@example.com");
  await page.getByLabel("Choose a password").fill("quiet-green-room");
  await page.getByRole("button", { name: "Create account and ask" }).click();
  await expect(page.getByText("We have your request")).toBeVisible();
  await expect(page.getByRole("banner").getByRole("button", { name: "Ana, your account" })).toBeVisible(); // logged in, without a new page
  // Another choice starts from the beginning. The old form never stays open under a new plan.
  await page.getByRole("button", { name: /^4 weeks/ }).click();
  await expect(page.getByText("We have your request")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Start with 4 weeks" })).toBeVisible();
});

test("the menu shows where you are, and Home is a link only on other pages", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("navigation", { name: "Main" });
  await expect(menu.locator("[aria-current=page]")).toHaveText("Home");
  await expect(menu.getByRole("link", { name: "Home" })).toHaveCount(0);
  await page.goto("/about");
  await expect(menu.locator("[aria-current=page]")).toHaveText("About");
  await menu.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL("/");
});

test("a member sees their own page in every menu, and the menu fits its line at the smallest desktop", async ({ page }) => {
  await page.request.post("/api/login", { data: { email: "ana@example.com", password: "balsa-demo" } });
  await page.setViewportSize({ width: 1001, height: 700 });
  await page.goto("/");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "My classes" })).toBeVisible();
  const button = (await page.getByRole("banner").getByRole("link", { name: "Book a class" }).boundingBox())!;
  expect(button.x + button.width).toBeLessThanOrEqual(1001 - 12);
  expect(button.height).toBeLessThan(50);
  await page.setViewportSize(phone);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "My classes" })).toBeVisible();
});

test("in a long conversation the close button and the message box stay in reach", async ({ page }) => {
  for (let i = 0; i < 6; i++) await page.request.post("/api/message", { data: { message: `Do you sell gift cards? ${i}` } });
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Quick actions" }).getByRole("button", { name: "Message" }).click();
  const panel = page.getByRole("dialog", { name: "Message the studio" });
  await expect(panel.getByText("Do you sell gift cards? 5")).toBeVisible();
  await expect(panel.getByRole("button", { name: "Close" })).toBeInViewport();
  await expect(panel.getByRole("button", { name: "Send" })).toBeInViewport({ ratio: 1 });
  expect((await new AxeBuilder({ page }).include("dialog[open]").analyze()).violations.map((v) => v.id)).toEqual([]);
});

test("three letters of a day are enough, and the rest is offered", async ({ page }) => {
  await page.goto("/schedule");
  await page.getByLabel("What are you looking for?").fill("Fri");
  await expect(page.getByRole("group", { name: "Did you mean" }).getByRole("button")).toHaveText(["Friday", "Friday morning", "Friday after work"]);
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.getByRole("link", { name: /^Book .*, Fri / }).first()).toBeVisible();
});

test("the plan chosen on the home page is still chosen on the next one", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^One year/ }).click();
  await page.getByRole("link", { name: "Choose one year" }).click();
  await expect(page.getByRole("button", { name: "Start with one year" })).toBeVisible();
});

test("on a computer a phone number is copied, on a phone it is a call link", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/visit");
  const call = page.getByRole("link", { name: "Call (503) 555-0142" });
  await expect(call).toHaveAttribute("href", "tel:+15035550142");
  await call.click();
  await expect(page.getByText("Number copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("(503) 555-0142");
});

test("the video plays, can be paused, and stays still for less motion", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Pause the video" }).click();
  await expect(page.getByRole("button", { name: "Play the video" })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const videos: string[] = [];
  page.on("request", (r) => r.url().endsWith(".mp4") && videos.push(r.url()));
  await page.reload();
  // The theme button only works once the page's code is running, so after this the video had its chance to load.
  await page.getByRole("button", { name: "Switch between light and dark" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(videos).toEqual([]);
});
