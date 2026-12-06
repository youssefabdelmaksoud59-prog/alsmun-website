import { expect, type Page } from "@playwright/test";

/** Waits until every tap on the page is stored (the "All changes saved" line), so a reload can't cancel one. */
export async function waitForSaves(page: Page) {
  const status = page.getByTestId("saving-status");
  if (await status.count()) await expect(status).toHaveText("All changes saved");
  else await page.waitForLoadState("networkidle"); // deployments from before the status line existed
}
