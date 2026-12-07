import { test, expect } from "@playwright/test";

/** Things that can differ between a local server and a real deployment (Vercel, HTTPS, serverless). */
const https = (process.env.BASE_URL ?? "").startsWith("https://");

test("health check, security headers and the session cookie", async ({ page, request }) => {
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ ok: true });

  const home = await request.get("/");
  expect(home.headers()["x-frame-options"]).toBe("DENY");
  expect(home.headers()["x-content-type-options"]).toBe("nosniff");

  await page.goto("/login/chair");
  await page.getByLabel("Chair code").fill("ga-demo-code");
  await page.getByRole("button", { name: "Open chair portal" }).click();
  await page.waitForURL((u) => u.pathname === "/chair/GA");
  const cookie = (await page.context().cookies()).find((c) => c.name === "alsmun_session");
  expect(cookie, "session cookie").toBeTruthy();
  expect(cookie!.httpOnly).toBe(true);
  expect(cookie!.sameSite).toBe("Lax");
  if (https) expect(cookie!.secure).toBe(true);

  // The signed-in session survives a fresh page load (a new serverless instance can serve it).
  await page.goto("/chair/GA/scores");
  await expect(page).toHaveURL(/\/chair\/GA\/scores$/);
});

test("exports download with the right names and sizes", async ({ page }) => {
  await page.goto("/login/chair");
  await page.getByLabel("Chair code").fill("ga-demo-code");
  await page.getByRole("button", { name: "Open chair portal" }).click();
  await page.waitForURL((u) => u.pathname === "/chair/GA");
  for (const ext of ["pdf", "xlsx"]) {
    const r = await page.request.get(`/api/scores/GA/${ext}`);
    expect(r.status(), ext).toBe(200);
    expect(r.headers()["content-disposition"], ext).toMatch(new RegExp(`attachment; filename="GA_score_sheet_\\d{12}\\.${ext}"`));
    expect((await r.body()).length, ext).toBeGreaterThan(1000);
  }
});

test("schedule shows conference time (Cairo), not the server's UTC", async ({ page }) => {
  await page.goto("/login/secretariat");
  await page.getByLabel("Secretariat code").fill("sec-demo-code");
  await page.getByRole("button", { name: "Open secretariat" }).click();
  await page.waitForURL((u) => u.pathname === "/secretariat");
  const title = `Time check ${Date.now().toString(36)}`;
  await page.goto("/secretariat/schedule");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Starts").fill("2026-12-07T09:30");
  await page.getByRole("button", { name: "Add to schedule" }).click();
  await expect(page.getByText(`Added “${title}”.`)).toBeVisible();
  await page.goto("/delegate/GA/schedule");
  const row = page.locator("li, tr, article").filter({ hasText: title }).last();
  await expect(row).toContainText("09:30");
});
