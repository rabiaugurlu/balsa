import { expect, test } from "@playwright/test";

test.describe("every address that takes data can be called by anyone, so it must be strict", () => {
  const post = "/api/message";

  test("no answer of ours is kept by a browser or a cache", async ({ request }) => {
    for (const path of ["/api/message", "/api/who"]) expect((await request.get(path)).headers()["cache-control"], path).toBe("private, no-store");
  });

  test("it never says how we sort messages", async ({ request }) => {
    const body = await (await request.post(post, { data: { message: "I have scoliosis" } })).json();
    expect(Object.keys(body).sort()).toEqual(["id", "reply", "waiting"]);
  });

  for (const path of ["/api/message", "/api/message/email", "/api/book", "/api/plan", "/api/login", "/api/account", "/api/find", "/api/hold"]) {
    test(`${path} refuses broken, empty, huge and foreign input`, async ({ request }) => {
      const json = { "Content-Type": "application/json" };
      expect((await request.post(path, { headers: json, data: "{not json" })).status()).toBe(400);
      expect((await request.post(path, { headers: json, data: "null" })).status()).toBe(400);
      expect((await request.post(path, { data: {} })).status()).toBe(400);
      expect((await request.post(path, { data: { message: "a".repeat(50_000) } })).status()).toBe(413);
      // What a form on another website could send.
      expect((await request.post(path, { headers: { "Content-Type": "text/plain" }, data: "{}" })).status()).toBe(415);
      if (path !== "/api/message") expect((await request.get(path)).status()).toBe(405);
    });
  }

  test("a message must have words, and not too many", async ({ request }) => {
    for (const message of ["   ", ["a"], "a".repeat(1001)]) expect((await request.post(post, { data: { message } })).status()).toBe(400);
  });

  test("nobody can add an email to someone else's message", async ({ request }) => {
    const { id } = await (await request.post(post, { data: { message: "My knee hurts" } })).json();
    const add = (email: string) => request.post("/api/message/email", { data: { id, email } });
    expect((await add("ana@example.com")).status()).toBe(200);
    expect((await add("thief@example.com")).status()).toBe(409);
    expect((await request.post("/api/message/email", { data: { id: "1", email: "ana@example.com" } })).status()).toBe(400);
  });
});

test("the daily wake-up call reads the database, and shows only a number", async ({ request }) => {
  const answer = await request.get("/api/awake");
  expect(answer.status()).toBe(200);
  expect(await answer.json()).toEqual({ classes: expect.any(Number) });
});

test("pages carry the security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("a visit talks to our own site and nobody else", async ({ page }) => {
  const others: string[] = [];
  page.on("request", (r) => !r.url().startsWith("http://localhost:3000") && !r.url().startsWith("data:") && others.push(r.url()));
  await page.goto("/", { waitUntil: "networkidle" });
  expect(others).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
});

// A budget: the page may not grow past these numbers without somebody deciding it.
for (const [path, scriptKb, totalKb] of [["/", 220, 1100], ["/classes", 200, 900], ["/schedule", 220, 600], ["/privacy", 200, 450]] as const) {
  test(`${path} stays light on a phone and doesn't jump while loading`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    // Our fonts come late on purpose. On a fast computer they are there at once, and a jump stays hidden.
    await page.route(/\.woff2/, async (route) => { await new Promise((done) => setTimeout(done, 500)); await route.continue(); });
    await page.addInitScript(() => {
      const w = window as unknown as { shift: number };
      w.shift = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.shift += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(path, { waitUntil: "networkidle" });
    const size = await page.evaluate(() => {
      const all = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const kb = (list: PerformanceResourceTiming[]) => Math.round(list.reduce((sum, r) => sum + r.transferSize, 0) / 1024);
      return { script: kb(all.filter((r) => r.name.includes(".js"))), total: kb(all), shift: (window as unknown as { shift: number }).shift };
    });
    console.log(path, size);
    expect(size.script).toBeLessThan(scriptKb);
    expect(size.total).toBeLessThan(totalKb);
    expect(size.shift).toBeLessThan(0.05);
  });
}
