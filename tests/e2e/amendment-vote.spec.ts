import { test, expect, type Page } from "@playwright/test";

/*
 * Every amendment type end to end: a delegate proposes it, a chair approves it (it shows as a
 * suggestion in the resolution), then the vote: passed amendments become part of the text,
 * failed ones disappear.
 */
const uid = Date.now().toString(36).slice(-5);
const topic = "Protecting Children's Rights to Freedom of Expression and Participation in the Digital Environment";

async function chair(page: Page) {
  await page.goto("/login/chair");
  await page.getByLabel("Chair code").fill("ga-demo-code");
  await page.getByRole("button", { name: "Open chair portal" }).click();
  await page.waitForURL((u) => u.pathname === "/chair/GA");
}
const delegate = (page: Page) => page.context().clearCookies();

test.describe.configure({ mode: "serial" });

let resolutionId = "";
let ref = "";

test("set up: an approved resolution with sub-clauses", async ({ page }) => {
  await page.goto("/delegate/GA/resolutions/submit");
  await page.getByLabel("Your delegation").selectOption({ label: "Japan" });
  await page.getByLabel("Question of (topic)").selectOption(topic);
  await page.getByLabel("Co-submitters").fill(`Kenya vote-${uid}`);
  await page.getByRole("textbox", { name: "Preambulatory clause 1", exact: true }).fill("Recalling the Convention on the Rights of the Child,");
  await page.getByRole("textbox", { name: "Operative clause 1", exact: true }).fill("Calls upon Member States to protect children online;");
  await page.getByRole("button", { name: "+ Add operative clause" }).click();
  await page.getByRole("textbox", { name: "Operative clause 2", exact: true }).fill("Urges all nations to:\na) fund digital literacy,\nb) train teachers;");
  await page.getByRole("button", { name: "+ Add operative clause" }).click();
  await page.getByRole("textbox", { name: "Operative clause 3", exact: true }).fill("Requests a yearly report;");
  await page.getByRole("button", { name: "+ Add operative clause" }).click();
  await page.getByRole("textbox", { name: "Operative clause 4", exact: true }).fill("Decides to remain actively seized of the matter.");
  await page.getByRole("button", { name: "Submit resolution" }).click();
  ref = (await page.locator("strong", { hasText: "GA/R/" }).textContent())!.trim();

  await chair(page);
  await page.goto("/chair/GA/resolutions?status=pending");
  await page.getByTestId("chair-resolution").filter({ hasText: ref }).getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByTestId("chair-resolution").filter({ hasText: ref })).toHaveCount(0);
  await delegate(page);
  await page.goto("/delegate/GA/resolutions");
  await page.getByTestId("resolution-card").filter({ hasText: ref }).getByRole("link", { name: /Protecting Children/ }).click();
  await page.waitForURL(/\/resolutions\/[^/]+$/);
  resolutionId = page.url().split("/").pop()!.split(/[?#]/)[0];
});

async function propose(page: Page, action: "Substitute" | "Insert" | "Add" | "Strike", pick: string | RegExp, words: string, after = "") {
  await page.goto(`/delegate/GA/amendments/submit?resolution=${resolutionId}`);
  await page.getByLabel("Your delegation").selectOption({ label: "Kenya" });
  await page.locator("fieldset").getByText(action, { exact: true }).click();
  const picker = page.getByLabel("Pick the clause from the resolution");
  const option = picker.locator("option").filter({ hasText: pick }).first();
  await picker.selectOption(await option.getAttribute("value"));
  if (action === "Insert") {
    await page.getByLabel("Words to insert").fill(words);
    if (after) await page.getByLabel(/Insert after the words/).fill(after);
  } else if (action !== "Strike") {
    await page.getByLabel(action === "Add" ? "Wording to add" : "New wording of the clause").fill(words);
  }
  await page.getByRole("button", { name: "Submit amendment" }).click();
  await expect(page.getByRole("heading", { name: "Amendment submitted" })).toBeVisible();
  return (await page.locator("strong", { hasText: "GA/A/" }).textContent())!.trim();
}

const amRef: Record<string, string> = {};

test("each type shows as a suggestion once approved", async ({ page }) => {
  amRef.sub = await propose(page, "Substitute", "Clause 2, sub-clause b", `train teachers and parents ${uid},`);
  amRef.ins = await propose(page, "Insert", /^Clause 1 /, "and regional bodies", "Member States");
  amRef.add = await propose(page, "Add", "New sub-clause in clause 2", "c) support helplines,");
  amRef.strike = await propose(page, "Strike", /^Clause 3 /, "");
  amRef.fail = await propose(page, "Add", "New clause 5", "Expresses its hope for peace;");

  await chair(page);
  await page.goto("/chair/GA/amendments");
  for (const r of Object.values(amRef)) {
    const card = page.getByTestId("amendment-card").filter({ hasText: r });
    await expect(card.getByTestId("amendment-placement")).not.toContainText("can’t find");
    await card.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(page.getByTestId("amendment-card").filter({ hasText: r })).toHaveCount(0);
  }

  await delegate(page);
  await page.goto(`/delegate/GA/resolutions/${resolutionId}`);
  const doc = page.locator(".reso");
  await expect(doc.locator(".sugg")).toHaveCount(5);
  await expect(doc.locator(".sugg-modify ins")).toContainText(`and parents ${uid}`);
  await expect(doc.locator(".sugg-add ins").filter({ hasText: "and regional bodies" })).toBeVisible();
  await expect(doc.locator(".sugg-add ins").filter({ hasText: "support helplines" })).toBeVisible();
  await expect(doc.locator(".sugg-strike")).toContainText("Requests a yearly report");
  await expect(doc.locator(".sugg-unplaced")).toHaveCount(0);
});

test("passed amendments become part of the text; failed ones disappear", async ({ page }) => {
  await chair(page);
  await page.goto("/chair/GA/amendments?status=approved");
  // Strike first, so the later ones have to follow the renumbering.
  for (const key of ["strike", "sub", "ins", "add"]) {
    const card = page.getByTestId("amendment-card").filter({ hasText: amRef[key] });
    await card.getByRole("button", { name: "Passed…" }).click();
    await card.getByRole("button", { name: /Yes, add it to/ }).click();
    await expect(page.getByTestId("amendment-card").filter({ hasText: amRef[key] }).getByTestId("amendment-passed")).toBeVisible();
  }
  const failing = page.getByTestId("amendment-card").filter({ hasText: amRef.fail });
  await failing.getByRole("button", { name: "Failed" }).click();
  await expect(page.getByTestId("amendment-card").filter({ hasText: amRef.fail })).toContainText("no longer shows in the resolution");

  await delegate(page);
  await page.goto(`/delegate/GA/resolutions/${resolutionId}`);
  const doc = page.locator(".reso");
  await expect(doc.locator(".sugg")).toHaveCount(0);
  const ops = doc.locator(".reso-ops > .reso-op");
  await expect(ops).toHaveCount(3);
  await expect(ops.nth(0)).toContainText("Calls upon Member States and regional bodies to protect children online;");
  await expect(ops.nth(1)).toContainText(`b) train teachers and parents ${uid},`);
  await expect(ops.nth(1)).toContainText("c) support helplines,");
  await expect(ops.nth(2)).toContainText("Decides to remain actively seized");
  await expect(doc).not.toContainText("Requests a yearly report");
  await expect(doc).not.toContainText("Expresses its hope");
  await expect(page.getByText("Passed amendments (4)")).toBeVisible();

  await page.goto("/delegate/GA/amendments");
  await expect(page.getByTestId("amendment-card").filter({ hasText: amRef.fail })).toHaveCount(0);
  await expect(page.getByTestId("amendment-card").filter({ hasText: amRef.sub })).toContainText("Passed");
});
