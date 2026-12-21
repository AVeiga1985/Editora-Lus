import { defineConfig, devices } from "@playwright/test";

/**
 * Um projecto por viewport do produto: desktop 1440, o ecrã de 1180 do
 * painel e o telemóvel de 390 que os mockups do UX desenham.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3100",
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop-1440", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "painel-1180", use: { ...devices["Desktop Chrome"], viewport: { width: 1180, height: 900 } } },
    { name: "telemovel-390", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
  ],
  webServer: [
    {
      command: "node e2e/libretranslate-stub.mjs",
      url: "http://127.0.0.1:5055/health",
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: "npm run dev -- --port 3100",
      url: "http://127.0.0.1:3100",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        LIBRETRANSLATE_URL: "http://127.0.0.1:5055/translate",
      },
    },
  ],
});
