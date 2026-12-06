// Records one real request of each server action the load test replays (submit resolution, submit amendment,
// chair login, approve, choose, add POI, secretariat login), so k6 can send byte-identical requests.
// Usage: BASE_URL=... [BYPASS=...] node loadtest/capture.mjs > templates.json
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:3100";
const headers = process.env.BYPASS ? { "x-vercel-protection-bypass": process.env.BYPASS, "x-vercel-set-bypass-cookie": "true" } : {};
const MARK = "LTMARK";

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const ctx = await browser.newContext({ baseURL: BASE, extraHTTPHeaders: headers });
const page = await ctx.newPage();
const out = {};
let label = null;
page.on("request", (r) => {
  const h = r.headers();
  if (r.method() === "POST" && h["next-action"] && label) {
    out[label] = { url: new URL(r.url()).pathname + new URL(r.url()).search, headers: {
      "next-action": h["next-action"], "content-type": h["content-type"], accept: h["accept"],
      "next-router-state-tree": h["next-router-state-tree"] }, body: r.postData() };
  }
});
async function act(name, fn) {
  label = name;
  await fn();
  await page.waitForTimeout(1500);
  label = null;
  if (!out[name]) throw new Error(`No server action recorded for ${name}`);
}

await act("submitResolution", async () => {
  await page.goto("/delegate/GA/resolutions/submit");
  await page.getByLabel("Your delegation").selectOption({ index: 1 });
  await page.getByLabel("Question of (topic)").selectOption({ index: 1 });
  await page.getByLabel("Co-submitters").fill(`Japan ${MARK}`);
  await page.getByRole("textbox", { name: "Preambulatory clause 1", exact: true }).fill("Recalling the 1951 Refugee Convention,");
  await page.getByRole("textbox", { name: "Operative clause 1", exact: true }).fill("Calls upon all Member States to act.");
  await page.getByRole("button", { name: "Submit resolution" }).click();
  await page.getByRole("heading", { name: "Resolution submitted" }).waitFor();
});
await act("submitAmendment", async () => {
  await page.goto("/delegate/GA/amendments/submit");
  await page.getByLabel("Your delegation").selectOption({ index: 2 });
  await page.getByLabel("Resolution being amended").selectOption({ index: 1 });
  await page.locator("fieldset").getByText("Modify", { exact: true }).click();
  await page.getByLabel("Clause", { exact: true }).fill("Clause 1");
  await page.getByLabel("New wording of the clause").fill(`New wording ${MARK}`);
  await page.getByRole("button", { name: "Submit amendment" }).click();
  await page.getByRole("heading", { name: "Amendment submitted" }).waitFor();
});
await act("chairLogin", async () => {
  await page.goto("/login/chair");
  await page.getByLabel("Chair code").fill("lt-ga");
  await page.getByRole("button", { name: "Open chair portal" }).click();
  await page.waitForURL((u) => u.pathname === "/chair/GA");
});
await act("approve", async () => {
  await page.goto("/chair/GA/amendments");
  await page.getByTestId("amendment-card").filter({ hasText: MARK }).getByRole("button", { name: "Approve", exact: true }).click();
});
await act("choose", async () => {
  await page.goto("/chair/GA/resolutions?status=pending");
  await page.getByTestId("chair-resolution").filter({ hasText: MARK }).getByRole("button", { name: /Approve & choose/ }).click();
});
await act("addPoi", async () => {
  await page.goto("/chair/GA/points");
  await page.getByRole("button", { name: /^Add POI for / }).first().click();
});
await ctx.clearCookies();
await act("secretariatLogin", async () => {
  await page.goto("/login/secretariat");
  await page.getByLabel("Secretariat code").fill("sec-demo-code");
  await page.getByRole("button", { name: "Open secretariat" }).click();
  await page.waitForURL((u) => u.pathname === "/secretariat");
});
// What a router.refresh() sends: an RSC GET with the router state header.
await page.goto("/delegate/GA");
const rsc = page.waitForRequest((r) => r.headers()["rsc"] === "1");
await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
out.refreshHeaders = await rsc.then((r) => r.headers()).catch(() => null);
console.log(JSON.stringify(out, null, 1));
await browser.close();
