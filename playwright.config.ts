/** Browser tests against a local femme, which must be running: see README.md. */
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://localhost:4173",
    launchOptions: process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {},
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "phone",
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true },
    },
  ],
  webServer: {
    command: "bun run build && node build",
    // A port, not an address: without the proxy's header there is no page to ask for.
    port: 4173,
    reuseExistingServer: false,
    env: {
      PORT: "4173",
      ORIGIN: "http://localhost:4173",
      BODY_SIZE_LIMIT: "33M",
      // Tests send their own, so femme's limits by address do not add up across runs.
      ADDRESS_HEADER: "x-forwarded-for",
      FEMME_API_URL: process.env.FEMME_API_URL ?? "http://127.0.0.1:5882",
      PUBLIC_API_URL: process.env.PUBLIC_API_URL ?? "http://127.0.0.1:5882",
    },
  },
});
