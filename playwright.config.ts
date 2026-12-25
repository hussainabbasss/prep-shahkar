import { defineConfig, devices } from "@playwright/test";

import { appEnv } from "./e2e/env";

/**
 * End-to-end tests (roadmap Step 7). Uses the Edge browser installed on the machine (channel "msedge"),
 * so no browser download is needed. Needs Docker and `npx supabase start`: the suite wipes and refills that local
 * database, and never touches the live one. Builds and serves the app on :3100.
 */
export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 3,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3100",
    channel: "msedge",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Edge"], channel: "msedge", viewport: { width: 1280, height: 800 } }, testIgnore: /mobile.spec.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "msedge" }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: {
    // Production build: the same code users get. E2E_SKIP_BUILD=1 serves the last build; E2E_REUSE=1 uses a running server.
    command: `${process.env.E2E_SKIP_BUILD ? "" : "npm run build && "}npm run start -- -p 3100`,
    url: "http://localhost:3100",
    reuseExistingServer: !!process.env.E2E_REUSE,
    timeout: 300_000,
    env: appEnv,
  },
});
