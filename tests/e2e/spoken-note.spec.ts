import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { logIn } from "./log-in";

/** A test has no microphone, so a tone takes its place. Loudness 0 is a muted microphone. */
async function startTalking(page: Page, loudness: number) {
  await page.addInitScript((gain) => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const tone = context.createOscillator();
      const volume = context.createGain();
      const out = context.createMediaStreamDestination();
      volume.gain.value = gain;
      tone.connect(volume).connect(out);
      tone.start();
      return out.stream;
    };
  }, loudness);
  await logIn(page, "owner");
  await page.goto("/desk/after-class");
  await page.getByRole("button", { name: "Start talking" }).click();
}

const tallestBar = (page: Page) =>
  page.getByTestId("sound").locator("span").evaluateAll((bars) => Math.max(...bars.map((bar) => bar.getBoundingClientRect().height)));

test("while you talk, the page shows that it records and that it hears you", async ({ page }) => {
  await startTalking(page, 0.3);
  await expect(page.getByText("Recording. Press to stop")).toBeVisible();
  await expect(page.getByText("0:01 / 1:00")).toBeVisible();
  await expect.poll(() => tallestBar(page)).toBeGreaterThan(30);
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("a word we heard wrong is corrected without talking again", async ({ page }) => {
  await startTalking(page, 0.3);
  await expect(page.getByText("0:01 / 1:00")).toBeVisible();
  await page.getByRole("button", { name: "Stop and write the note" }).click();

  const said = page.getByLabel("What you said");
  await expect(said).toHaveValue("Her balance is much better. Next time one more spring.");
  await expect(page.getByText("The recording is already gone")).toBeVisible();
  const again = page.getByRole("button", { name: "Write the note again" });
  await expect(again).toHaveCount(0); // nothing to write again yet

  await said.fill("Her knee hurts. Next time one more spring.");
  await again.click();
  await expect(page.getByText("That mentions someone’s health.")).toBeVisible();

  await said.fill("Her posture is much better. Next time one more spring.");
  await again.click();
  await expect(page.getByLabel("Your note to Ana")).toHaveValue(/posture/);
  await expect(again).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("a muted microphone is noticed, and AI is not asked to write from silence", async ({ page }) => {
  let asked = 0;
  page.on("request", (request) => { if (request.url().endsWith("/write-note")) asked++; });
  await startTalking(page, 0);
  await expect(page.getByText("We can’t hear you yet.")).toBeVisible();
  await page.getByRole("button", { name: "Stop and write the note" }).click();
  await expect(page.getByText("We heard nothing, so there is no note.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start talking" })).toBeVisible();
  expect(asked).toBe(0);
});
