import { test, expect } from "@playwright/test";

const uid = Date.now().toString(36).slice(-5);

test("open pages pick up changes from others without the reader refreshing", async ({ browser }) => {
  test.setTimeout(90_000);
  const delegateCtx = await browser.newContext();
  const staffCtx = await browser.newContext();
  const delegate = await delegateCtx.newPage();
  const staff = await staffCtx.newPage();

  // A delegate sits on the GA page; mark the window so a full browser reload would be noticed.
  await delegate.goto("/delegate/GA");
  await delegate.evaluate(() => ((window as unknown as { __stay: boolean }).__stay = true));
  const checks: string[] = [];
  delegate.on("request", (r) => {
    if (r.url().includes("/api/live")) checks.push(r.url());
  });

  // The secretariat sends an announcement from another browser.
  const notice = `Live notice ${uid}`;
  await staff.goto("/login/secretariat");
  await staff.getByLabel("Secretariat code").fill("sec-demo-code");
  await staff.getByRole("button", { name: "Open secretariat" }).click();
  await staff.waitForURL((u) => u.pathname === "/secretariat");
  await staff.goto("/secretariat/broadcast");
  await staff.getByLabel("Headline").first().fill(notice);
  await staff.getByRole("button", { name: "Send to every committee" }).click();
  await expect(staff.getByText("Announcement sent to every committee.")).toBeVisible();

  // It shows up on the delegate's open page on its own, without a full page reload.
  await expect(delegate.getByTestId("announcement").filter({ hasText: notice })).toBeVisible({ timeout: 35_000 });
  expect(await delegate.evaluate(() => (window as unknown as { __stay?: boolean }).__stay)).toBe(true);
  expect(checks.every((u) => u.endsWith("/api/live?c=GA"))).toBe(true);

  await delegateCtx.close();
  await staffCtx.close();
});

test("the change check is small and shared through the CDN", async ({ request }) => {
  const res = await request.get("/api/live?c=GA");
  expect(res.status()).toBe(200);
  expect((await res.json()).v).toMatch(/^[\w-]{16}$/);
  expect(res.headers()["vercel-cdn-cache-control"]).toContain("max-age=");
  expect((await request.get("/api/live?c=NOT-A-COMMITTEE")).status()).toBe(404);
  expect((await request.get("/api/live")).status()).toBe(200);
});
