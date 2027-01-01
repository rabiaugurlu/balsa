import { expect, test } from "@playwright/test";

test("the home page shows what Find my class does before you write a word", async ({ page }) => {
  await page.goto("/");
  const find = page.locator("#find");
  await expect(find.getByText("For example: “Something gentle after work, with my sister”")).toBeVisible();
  await expect(find.getByRole("button", { name: /^Take away/ })).toHaveCount(3);
  await expect(find.getByRole("link", { name: /^Book .*Yoga/ }).first()).toBeVisible();
});

test("a part that was understood wrong goes away, and the classes follow", async ({ page }) => {
  await page.goto("/");
  const find = page.locator("#find");
  await find.getByLabel("What are you looking for?").fill("yoga after work, three of us");
  await find.getByRole("button", { name: "Find", exact: true }).click();
  await expect(find.getByText("Each of you books with your own name.")).toBeVisible();
  await find.getByRole("button", { name: "Take away: 3 places" }).click();
  await expect(find.getByRole("button", { name: "Take away: 3 places" })).toHaveCount(0);
  await expect(find.getByText("Each of you books with your own name.")).toHaveCount(0);
  await find.getByRole("button", { name: "Take away: Yoga" }).click();
  await expect(find.getByRole("link", { name: /^Book .*Pilates/ }).first()).toBeVisible();
  for (const time of await find.getByRole("link", { name: /^Book / }).evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")!.slice(-5)))) expect(time >= "17:00", time).toBe(true);
});

test("when nothing fits, it says what it understood and how to go on", async ({ page }) => {
  await page.goto("/schedule");
  await page.getByLabel("What are you looking for?").fill("reformer on tuesday at lunch"); // there is none in the timetable
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await expect(page.getByText("Take one part away to see more.")).toBeVisible();
  await page.getByRole("button", { name: "Take away: 12:00 to 14:00" }).click();
  await expect(page.getByRole("link", { name: /^Book Reformer Pilates, Tue/ }).first()).toBeVisible();
});

test("a studio owner finds the page, and every example there can be tried", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Do you run a studio/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "What AI does for this studio" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Do you run a studio/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Send this message" }).click();
  const panel = page.getByRole("dialog", { name: "Message the studio" });
  await expect(panel.getByLabel("Your message")).toHaveValue(/My knee hurts/);
  await panel.getByRole("button", { name: "Send", exact: true }).click();
  await expect(panel.getByText("Please check with your doctor or physio first.")).toBeVisible();
  await expect(panel.getByText(/\$32/)).toBeVisible();
  await panel.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "See it as Maya" }).click();
  await page.getByRole("link", { name: /My knee hurts since Monday/ }).click();
  await expect(page.getByRole("button", { name: "Send reply" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ask AI for a draft" })).toHaveCount(0);

  await page.goto("/behind-the-desk");
  await page.getByRole("button", { name: "Record a note as Maya" }).click();
  await expect(page.getByRole("button", { name: "Start talking" })).toBeVisible();
  await page.goto("/behind-the-desk");
  await page.getByRole("link", { name: "Find a class" }).click();
  await expect(page).toHaveURL("/#find");
});

test("the example note plays once, can be played again, and stands still for someone who asked for less motion", async ({ page }) => {
  await page.goto("/behind-the-desk");
  const example = page.locator("[data-step]");
  await example.scrollIntoViewIfNeeded();
  await expect(example).toHaveAttribute("data-step", "playing");
  await expect(example).toHaveAttribute("data-step", "done", { timeout: 15_000 });
  await page.getByRole("button", { name: "Play it again" }).click();
  await expect(example).toHaveAttribute("data-step", "playing");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await example.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await expect(example).toHaveAttribute("data-step", "done");
});
