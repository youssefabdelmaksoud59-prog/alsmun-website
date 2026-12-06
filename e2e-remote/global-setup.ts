import { chromium, type FullConfig } from "@playwright/test";

/**
 * The preview's database is a throwaway copy seeded with the demo data. Earlier load tests changed
 * its GA and SC chair codes, so put back the demo codes the suite signs in with.
 */
export default async function globalSetup(config: FullConfig) {
  const use = config.projects[0].use;
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ baseURL: use.baseURL, extraHTTPHeaders: use.extraHTTPHeaders });
  await page.goto("/owner");
  await page.getByLabel("Owner code").fill("owner-demo-code");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL((u) => u.pathname === "/secretariat/codes");
  for (const [committee, code] of [["GA", "ga-demo-code"], ["SC", "sc-demo-code"]]) {
    const input = page.getByLabel(`Chair code for ${committee}`, { exact: true });
    if ((await input.inputValue()) === code) continue;
    await input.fill(code);
    await page.getByTestId("chair-code-row").filter({ has: input }).getByRole("button", { name: "Save" }).click();
    await page.getByText(`${committee} chair code saved.`).waitFor();
  }
  await browser.close();
}
