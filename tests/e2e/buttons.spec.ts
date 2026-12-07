import { test, expect, type Page } from "@playwright/test";
import { waitForSaves } from "./helpers";

/** Buttons the main flow doesn't press, each checked for its actual effect. */
const uid = Date.now().toString(36).slice(-5);

test.describe.configure({ mode: "serial" });

async function loginChair(page: Page) {
  await page.goto("/login/chair");
  await page.getByLabel("Chair code").fill("ga-demo-code");
  await page.getByRole("button", { name: "Open chair portal" }).click();
  await page.waitForURL((u) => u.pathname === "/chair/GA");
}

async function loginSecretariat(page: Page) {
  await page.goto("/login/secretariat");
  await page.getByLabel("Secretariat code").fill("sec-demo-code");
  await page.getByRole("button", { name: "Open secretariat" }).click();
  await page.waitForURL((u) => u.pathname === "/secretariat");
}

test("resolution editor: move and remove clauses, preview, copy code, submit another", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/delegate/GA/resolutions/submit");
  await page.getByLabel("Your delegation").selectOption({ label: "Kenya" });
  await page.getByLabel("Question of (topic)").selectOption({ index: 1 });
  const op = (n: number) => page.getByRole("textbox", { name: `Operative clause ${n}`, exact: true });
  await page.getByRole("textbox", { name: "Preambulatory clause 1", exact: true }).fill("Noting the buttons test,");
  await op(1).fill(`First ${uid};`);
  await page.getByRole("button", { name: "+ Add operative clause" }).click();
  await op(2).fill(`Second ${uid}.`);
  await page.getByRole("button", { name: "Move operative clause 2 up" }).click();
  await expect(op(1)).toHaveValue(`Second ${uid}.`);
  await page.getByRole("button", { name: "Move operative clause 1 down" }).click();
  await expect(op(1)).toHaveValue(`First ${uid};`);
  await page.getByRole("button", { name: "+ Add operative clause" }).click();
  await op(3).fill("Extra clause to remove;");
  await page.getByRole("button", { name: "Remove operative clause 3" }).click();
  await expect(op(3)).toHaveCount(0);
  await page.getByRole("tab", { name: "Preview in THIMUN format" }).click();
  await expect(page.locator(".reso")).toContainText(`Second ${uid}`);
  await page.getByRole("tab", { name: /Write/ }).click();
  await page.getByRole("button", { name: "Submit resolution" }).click();
  const code = (await page.getByTestId("tracking-code").textContent())!.trim();
  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
  await page.getByRole("button", { name: "Submit another" }).click();
  await expect(op(1)).toHaveValue("");
  // A second submission shows its own success screen.
  await page.getByRole("textbox", { name: "Preambulatory clause 1", exact: true }).fill("Noting the second submission,");
  await page.getByLabel("Question of (topic)").selectOption({ index: 1 });
  await op(1).fill(`Third ${uid}.`);
  await page.getByRole("button", { name: "Submit resolution" }).click();
  await expect(page.getByTestId("tracking-code")).not.toHaveText(code);

  // Same for amendments.
  await page.goto("/delegate/GA/amendments/submit");
  await page.getByLabel("Your delegation").selectOption({ label: "Kenya" });
  const target = page.getByLabel("Resolution being amended");
  if ((await target.evaluate((e) => e.tagName)) === "SELECT") await target.selectOption({ index: 1 });
  else await target.fill("Draft resolution on climate refugees");
  await page.locator("fieldset").getByText("Strike", { exact: true }).click();
  await page.getByLabel("Clause", { exact: true }).fill("Clause 1");
  await page.getByRole("button", { name: "Submit amendment" }).click();
  await page.getByRole("button", { name: "Submit another" }).click();
  await expect(page.getByLabel("Clause", { exact: true })).toHaveValue("");
  await page.goto("/track");
  await expect(page.getByText(code)).toBeVisible();
});

test("chair: rename and remove delegations, roll call rename, mark absent, delete", async ({ page }) => {
  await loginChair(page);
  await page.goto("/chair/GA/setup");
  await page.locator("textarea[name=names]").fill(`Temp ${uid}`);
  await page.getByRole("button", { name: /Add/ }).first().click();
  const row = page.getByTestId("delegation-row").filter({ hasText: `Temp ${uid}` });
  await row.getByRole("button", { name: "Rename" }).click();
  await page.getByLabel(`New name for Temp ${uid}`).fill(`Renamed ${uid}`);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const renamed = page.getByTestId("delegation-row").filter({ hasText: `Renamed ${uid}` });
  await expect(renamed).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await renamed.getByRole("button", { name: "Remove" }).click();
  await expect(renamed).toHaveCount(0);

  await page.goto("/chair/GA/attendance");
  await page.getByLabel("New roll call").fill(`Buttons ${uid}`);
  await page.getByRole("button", { name: "Start roll call" }).click();
  await page.getByRole("button", { name: "Rename" }).click();
  await page.getByLabel("Roll call name").fill(`Buttons renamed ${uid}`);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: `Buttons renamed ${uid}` })).toBeVisible();
  await page.getByRole("button", { name: "Mark unmarked absent" }).click();
  await waitForSaves(page);
  await page.reload();
  await expect(page.getByRole("radio", { name: "Absent: Kenya" })).toHaveAttribute("aria-checked", "true");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete" }).click();
  await page.waitForURL((u) => u.pathname === "/chair/GA/attendance");
  await expect(page.getByText(`Buttons renamed ${uid}`)).toHaveCount(0);

  await page.goto("/chair/GA/points");
  await page.getByRole("button", { name: "Highest first" }).click();
  const totals = (await page.getByTestId("points-total").allInnerTexts()).map(Number);
  expect(totals).toEqual([...totals].sort((a, b) => b - a));

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL((u) => u.pathname === "/");
  await page.goto("/chair/GA");
  await expect(page).toHaveURL(/\/login\/chair/);
});

test("secretariat: edit a schedule item, edit a committee, resolve and reopen a problem", async ({ page }) => {
  await loginSecretariat(page);
  await page.goto("/secretariat/schedule");
  const item = page.locator("li, article, tr").filter({ hasText: "Opening ceremony" }).last();
  await item.getByRole("button", { name: "Edit" }).click();
  const editing = page.locator("li").filter({ has: page.getByRole("button", { name: "Save", exact: true }) });
  await editing.getByLabel("Title").fill(`Opening ceremony ${uid}`);
  await editing.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText(`Opening ceremony ${uid}`)).toBeVisible();
  await page.goto("/delegate/GA/schedule");
  await expect(page.getByText(`Opening ceremony ${uid}`)).toBeVisible();

  await page.goto("/secretariat/committees");
  const ga = page.locator("li, article").filter({ hasText: "General Assembly" }).last();
  await ga.getByRole("button", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Edit" }).first()).toBeVisible();

  await page.goto("/chair/GA/issues");
  await page.locator("fieldset").getByText("Missing equipment").click();
  await page.locator("#issue-details").fill(`Projector ${uid} not working`);
  await page.locator("form").filter({ has: page.locator("#issue-details") }).locator("button[type=submit]").click();
  await expect(page.getByText("Reported. The secretariat can see it now.")).toBeVisible();
  await page.goto("/secretariat/issues");
  const card = page.locator("article, li").filter({ hasText: `Projector ${uid}` }).last();
  await card.getByRole("button", { name: /Resolve/ }).first().click();
  await card.getByRole("button", { name: "Mark resolved" }).click();
  await expect(page.getByText(`Projector ${uid}`)).toHaveCount(0); // leaves the open list
  await page.goto("/secretariat/issues?show=resolved");
  await card.getByRole("button", { name: "Reopen" }).click();
  await expect(page.getByText(`Projector ${uid}`)).toHaveCount(0); // leaves the resolved list
  await page.goto("/secretariat/issues?show=open");
  await expect(card.getByRole("button", { name: /Resolve/ }).first()).toBeVisible();
});
