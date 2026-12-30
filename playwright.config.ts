import { defineConfig } from "@playwright/test";

// These open a real browser, which is heavy. GitHub runs them, not the laptop.
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: "http://localhost:3000", channel: process.env.PW_CHANNEL },
  webServer: { command: "npm start", env: { BALSA_DB: "local", BALSA_AI: "pretend" }, url: "http://localhost:3000", reuseExistingServer: !process.env.CI },
});
