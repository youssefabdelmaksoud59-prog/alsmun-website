import { expect, test } from "@playwright/test";

test("a committee page shows its description and topics", async ({ page }) => {
  await page.goto("/delegate/GA");
  await expect(page.getByText("The central deliberative organ of the UN.", { exact: false })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Topics" })).toBeVisible();
  await expect(page.getByText("Topic 1", { exact: true })).toBeVisible();
  await expect(page.getByText("Addressing Hidden Forms of Human Trafficking", { exact: false })).toBeVisible();
});

test("ICJ lists cases and HSC its historical scenario", async ({ page }) => {
  await page.goto("/delegate/ICJ");
  await expect(page.getByRole("heading", { name: "Cases" })).toBeVisible();
  await expect(page.getByText("Case 2", { exact: true })).toBeVisible();
  await page.goto("/delegate/HSC");
  await expect(page.getByRole("heading", { name: "Historical Scenario" })).toBeVisible();
});

test("SCMA's classified notes are not offered as resolution topics", async ({ page }) => {
  await page.goto("/delegate/SCMA");
  await expect(page.getByText("To be revealed at the conference")).toBeVisible();
  await page.goto("/delegate/SCMA/resolutions/submit");
  await expect(page.locator("select#topic")).toHaveCount(0);
});

test("old Junior Assembly links open Junior Committee", async ({ page }) => {
  await page.goto("/delegate/JA%20A/schedule");
  await expect(page).toHaveURL(/\/delegate\/JC%20A\/schedule$/);
  await page.goto("/delegate/JC%20B");
  await expect(page.getByRole("heading", { level: 1, name: "Junior Committee B" })).toBeVisible();
});
