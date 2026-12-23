import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

/** The e2e run uses its own database and a production build. */
export const e2eEnv = {
  DATABASE_URL: process.env.E2E_DATABASE_URL ?? "postgres://localhost/formpad_test",
  BETTER_AUTH_URL: baseURL,
  BETTER_AUTH_SECRET: "e2e-only-secret-that-is-long-enough-0123456789",
  DEMO_EMAIL: "demo@formpad.app",
  DEMO_PASSWORD: "demo-password-for-tests",
  DISABLE_RATE_LIMIT: "1",
  // The AI model is replaced by e2e/ai-stub.mts, which speaks the same protocol.
  AI_DRAFTS: "1",
  ANTHROPIC_API_KEY: "stub",
  ANTHROPIC_BASE_URL: "http://localhost:3199",
};

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  globalSetup: "./e2e/global-setup.ts",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "iphone", use: { ...devices["iPhone 13"] }, testMatch: /respondent-mobile|small-screen|stability|design-templates|ai-draft|undo/ },
  ],
  webServer: [
    { command: "tsx e2e/ai-stub.mts", url: "http://localhost:3199/", reuseExistingServer: !process.env.CI },
    {
      command: `pnpm build && pnpm start --port ${PORT}`,
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: e2eEnv,
    },
  ],
});
