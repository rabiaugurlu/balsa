import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { PAGES } from "./pages";

for (const path of PAGES) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path} in ${colorScheme} has no accessibility errors`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    });
  }

  test(`${path} fits every screen from 320 to 1920 px`, async ({ page }) => {
    await page.goto(path);
    for (const width of [320, 360, 390, 600, 768, 1001, 1194, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const cut = await page.evaluate(() => {
        const wide = [...document.querySelectorAll("main *, header *, footer *")].find((e) => {
          const box = e.getBoundingClientRect();
          return box.width > 0 && box.right > innerWidth + 1 && !e.closest("svg");
        });
        return wide ? wide.outerHTML.slice(0, 120) : null;
      });
      expect(cut, `${width} px`).toBeNull();
    }
  });

  test(`${path} has no text on top of other text`, async ({ page }) => {
    await page.goto(path);
    for (const width of [320, 390, 834, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const clash = await page.evaluate(() => {
        // Where the letters are, which can be wider than the box they belong to.
        const letters = (e: Element) => {
          if (e instanceof HTMLDetailsElement) return e.getBoundingClientRect(); // its answer is folded away
          const range = document.createRange();
          range.selectNodeContents(e);
          return range.getBoundingClientRect();
        };
        const skip = (e: Element) => {
          const { display, position } = getComputedStyle(e);
          return !e.checkVisibility() || display === "inline" || position === "absolute" || position === "fixed";
        };
        for (const parent of document.querySelectorAll("main *, header *, footer *")) {
          const children = [...parent.children].filter((c) => c.textContent?.trim() && !skip(c) && !c.closest("svg, [aria-hidden=true]"));
          for (let i = 1; i < children.length; i++) {
            const [a, b] = [letters(children[i - 1]), letters(children[i])];
            const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (wide > 2 && high > 8) return `${children[i - 1].textContent} / ${children[i].textContent}`.slice(0, 120);
          }
        }
        return null;
      });
      expect(clash, `${width} px`).toBeNull();
    }
  });

  test(`${path} loads without errors, with one main title`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && !m.text().includes("404") && errors.push(m.text()));
    page.on("response", (r) => r.status() >= 400 && !r.url().endsWith(path) && errors.push(`${r.status()} ${r.url()}`));
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(/Balsa/);
    expect(errors).toEqual([]);
  });
}

test("no link on the site leads nowhere", async ({ page, request }) => {
  const links = new Map<string, string>();
  for (const path of PAGES) {
    await page.goto(path);
    for (const href of await page.locator("a[href]").evaluateAll((all) => all.map((a) => a.getAttribute("href")!))) {
      if (!href.startsWith("http") && !href.startsWith("mailto:") && !href.startsWith("tel:")) links.set(new URL(href, page.url()).pathname + new URL(href, page.url()).hash, path);
    }
  }
  for (const [link, from] of links) {
    const [path, id] = link.split("#");
    if (path === "/not-a-page") continue;
    const response = await request.get(path);
    expect(response.status(), `${link} on ${from}`).toBe(200);
    if (id) expect(await response.text(), `${link} on ${from}`).toContain(`id="${id}"`);
  }
  expect(links.size).toBeGreaterThan(15);
});
