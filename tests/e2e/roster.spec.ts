import { test, expect, type Browser, type Page } from "@playwright/test";

const uid = Date.now().toString(36).slice(-4).toUpperCase();
const CODE = `T${uid}`;

async function loginSecretariat(page: Page) {
  await page.goto("/login/secretariat");
  await page.getByLabel("Secretariat code").fill("sec-demo-code");
  await page.getByRole("button", { name: "Open secretariat" }).click();
  await page.waitForURL((u) => u.pathname === "/secretariat");
}

async function submitAs(browser: Browser, delegation: string) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`/delegate/${CODE}/resolutions/submit`);
  await page.getByLabel("Your delegation").fill(delegation);
  await page.getByRole("textbox", { name: "Preambulatory clause 1", exact: true }).fill("Recalling the Charter,");
  await page.getByRole("textbox", { name: "Operative clause 1", exact: true }).fill("Decides to remain seized of the matter.");
  await page.getByRole("button", { name: "Submit resolution" }).click();
  await expect(page.getByRole("heading", { name: "Resolution submitted" }), delegation).toBeVisible();
  await ctx.close();
}

test("in a committee with no roster, every delegate can type their own delegation", async ({ page, browser }) => {
  await loginSecretariat(page);
  await page.goto("/secretariat/committees");
  await page.locator("#code-new").fill(CODE);
  await page.locator("#name-new").fill(`Roster test ${uid}`);
  await page.getByRole("button", { name: "Add committee" }).click();
  await expect(page.getByText(`Added ${CODE}.`)).toBeVisible();

  await submitAs(browser, "Egypt");
  // Before the fix, the first typed name became the roster and locked everyone else out.
  await submitAs(browser, "France");
  await submitAs(browser, "egypt");

  await page.goto(`/chair/${CODE}/scores`);
  await expect(page.getByTestId("score-table").locator("tr", { hasText: "Egypt" })).toHaveCount(1);
  await expect(page.getByTestId("score-table").locator("tr", { hasText: "France" })).toHaveCount(1);

  // Once the chairs add a roster, delegates pick from it, and names typed earlier join it.
  await page.goto(`/chair/${CODE}/setup`);
  await page.locator("textarea[name=names]").fill("Egypt\nGermany");
  await page.getByRole("button", { name: /Add/ }).first().click();
  await expect(page.getByText(/Added 1 delegation \(1 already on the list\)/)).toBeVisible();
  await page.context().clearCookies();
  await page.goto(`/delegate/${CODE}/resolutions/submit`);
  const options = await page.getByLabel("Your delegation").locator("option").allInnerTexts();
  expect(options.slice(1)).toEqual(["Egypt", "Germany"]);
});

test("an unsent resolution survives a page reload on the same device", async ({ page }) => {
  await page.goto("/delegate/GA/resolutions/submit");
  await page.getByRole("textbox", { name: "Preambulatory clause 1", exact: true }).fill("Recalling the draft that must not be lost,");
  await page.getByRole("textbox", { name: "Operative clause 1", exact: true }).fill("Requests autosave;");
  await page.reload();
  await expect(page.getByTestId("draft-restored")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Preambulatory clause 1", exact: true })).toHaveValue("Recalling the draft that must not be lost,");
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByRole("textbox", { name: "Preambulatory clause 1", exact: true })).toHaveValue("");
  await page.reload();
  await expect(page.getByTestId("draft-restored")).toHaveCount(0);
});
