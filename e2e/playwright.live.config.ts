import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke run against a deployed instance: LIVE_URL=https://... pnpm test:live
 * No database reset here. Tests sign up throwaway accounts (*@formpad.test)
 * and send one response to the demo feedback form.
 */
const baseURL = process.env.LIVE_URL;
if (!baseURL) throw new Error("Set LIVE_URL to the deployed address");

export default defineConfig({
  testDir: ".",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  timeout: 60_000,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, testMatch: /core-journey/ },
    { name: "iphone", use: { ...devices["iPhone 13"] }, testMatch: /respondent-mobile|small-screen/ },
  ],
});
