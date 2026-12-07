import { defineConfig, devices } from "@playwright/test";

/**
 * Runs the end-to-end suite against a deployed copy of the site (a Vercel preview with its own
 * throwaway database), never the live site. BASE_URL is the preview; BYPASS is Vercel's
 * "Protection Bypass for Automation" secret for previews behind deployment protection.
 */
const BASE_URL = process.env.BASE_URL;
if (!BASE_URL) throw new Error("Set BASE_URL to the preview deployment.");
if (/alsmun-website\.vercel\.app/.test(BASE_URL)) throw new Error("Refusing to run tests against the live site.");

const bypass = process.env.BYPASS
  ? { "x-vercel-protection-bypass": process.env.BYPASS, "x-vercel-set-bypass-cookie": "samesitenone" }
  : undefined;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["json", { outputFile: "e2e-remote/results.json" }]],
  globalSetup: "./e2e-remote/global-setup.ts",
  use: {
    baseURL: BASE_URL,
    extraHTTPHeaders: bypass,
    trace: "off",
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
    screenshot: "only-on-failure",
    actionTimeout: 20_000,
    navigationTimeout: 30_000,
  },
  outputDir: "e2e-remote/artifacts",
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec/ },
  ],
});
