import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "./tests",

  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["github"], ["html"]] : [["html"]],

  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "on-first-retry",
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },

  timeout: 60_000,

  expect: {
    timeout: 10_000,
  },

  webServer: {
    command: process.env.ALCHEMY_STAGE
      ? `bun run dev --stage ${process.env.ALCHEMY_STAGE}`
      : "bun run dev",
    cwd: "../..",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      ...process.env,
      ALCHEMY_CI_STATE_STORE_CHECK: "false",
      USE_MOCK_AI: "true",
    },
  },

  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
      },
      testMatch: /.*\.e2e\.ts/,
    },
    {
      name: "mobile",
      use: {
        ...devices["iPhone 14"],
      },
      testMatch: /.*\.e2e\.ts/,
    },
  ],

  outputDir: "./test-results",
})
