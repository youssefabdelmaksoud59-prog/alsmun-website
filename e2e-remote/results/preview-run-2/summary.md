# Remote end-to-end run

Base URL: https://alsmun-website-ri9jfgtj4-joe-2e2c.vercel.app

Passed 31, failed 6, skipped 15 of 52.

| Test | Project | Result | Seconds |
|---|---|---|---|
| broadcast.spec.ts › secretariat announcement appears on every committee's pages, for delegates and chairs | desktop | passed | 4.3 |
| broadcast.spec.ts › crisis update published now reaches only the chosen committee | desktop | passed | 4.2 |
| broadcast.spec.ts › scheduled crisis update stays hidden from delegates but chairs see it in advance | desktop | passed | 3.8 |
| broadcast.spec.ts › crisis form needs a committee and a time when scheduling | desktop | passed | 2.0 |
| broadcast.spec.ts › secretariat deletes announcements and crisis updates | desktop | passed | 4.5 |
| broadcast.spec.ts › resources page has the rules, points and motions, and the THIMUN guide | desktop | passed | 1.3 |
| buttons.spec.ts › resolution editor: move and remove clauses, preview, copy code, submit another | desktop | passed | 2.2 |
| buttons.spec.ts › chair: rename and remove delegations, roll call rename, mark absent, delete | desktop | failed | 18.8 |
| buttons.spec.ts › secretariat: edit a schedule item, edit a committee, resolve and reopen a problem | desktop | skipped | 0.0 |
| committee-info.spec.ts › a committee page shows its description and topics | desktop | failed | 15.6 |
| committee-info.spec.ts › ICJ lists cases and HSC its historical scenario | desktop | failed | 15.5 |
| committee-info.spec.ts › SCMA's classified notes are not offered as resolution topics | desktop | failed | 15.8 |
| committee-info.spec.ts › old Junior Assembly links open Junior Committee | desktop | failed | 15.6 |
| deployment.spec.ts › health check, security headers and the session cookie | desktop | passed | 2.3 |
| deployment.spec.ts › exports download with the right names and sizes | desktop | passed | 2.9 |
| deployment.spec.ts › schedule shows conference time (Cairo), not the server's UTC | desktop | passed | 2.3 |
| flow.spec.ts › home asks for the role, and delegates pick a committee first | desktop | passed | 1.7 |
| flow.spec.ts › delegate submits a resolution and it stays hidden until approved | desktop | failed | 20.6 |
| flow.spec.ts › format check warns about a badly formatted resolution | desktop | skipped | 0.0 |
| flow.spec.ts › chair approves and chooses the resolution, which awards 3 points | desktop | skipped | 0.0 |
| flow.spec.ts › delegate amends; amendment appears publicly only after approval; choosing scores | desktop | skipped | 0.0 |
| flow.spec.ts › chair rejects with a note, delegate sees it on the tracking page | desktop | skipped | 0.0 |
| flow.spec.ts › chair tallies points, undoes one, and totals update | desktop | skipped | 0.0 |
| flow.spec.ts › chair takes attendance | desktop | skipped | 0.0 |
| flow.spec.ts › score sheet exports Excel and PDF | desktop | skipped | 0.0 |
| flow.spec.ts › a chair cannot open another committee or the secretariat | desktop | skipped | 0.0 |
| flow.spec.ts › signed-out visitors are sent to the right code page | desktop | skipped | 0.0 |
| flow.spec.ts › wrong codes are rejected | desktop | skipped | 0.0 |
| flow.spec.ts › chair gives a strike and reports missing equipment; secretariat sees and resolves them | desktop | skipped | 0.0 |
| flow.spec.ts › chair uploads a report that delegates can download | desktop | skipped | 0.0 |
| flow.spec.ts › owner sets chair codes; secretariat sets schedule and settings | desktop | skipped | 0.0 |
| flow.spec.ts › only the owner can change access codes | desktop | skipped | 0.0 |
| roster.spec.ts › in a committee with no roster, every delegate can type their own delegation | desktop | passed | 6.6 |
| roster.spec.ts › an unsent resolution survives a page reload on the same device | desktop | passed | 1.2 |
| mobile.spec.ts › no horizontal scroll on / | mobile | passed | 1.1 |
| mobile.spec.ts › no horizontal scroll on /delegate | mobile | passed | 0.6 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA | mobile | passed | 0.5 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/amendments | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/amendments/submit | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/resolutions | mobile | passed | 0.5 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/resolutions/submit | mobile | passed | 0.6 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/schedule | mobile | passed | 0.6 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/reports | mobile | passed | 0.5 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/crisis | mobile | passed | 0.4 |
| mobile.spec.ts › no horizontal scroll on /track | mobile | passed | 0.5 |
| mobile.spec.ts › no horizontal scroll on /resources | mobile | passed | 0.5 |
| mobile.spec.ts › no horizontal scroll on /login/chair | mobile | passed | 0.5 |
| mobile.spec.ts › no horizontal scroll on /login/secretariat | mobile | passed | 0.5 |
| mobile.spec.ts › mobile menu opens and navigates | mobile | passed | 0.9 |
| mobile.spec.ts › guide is available on the submit page on phones | mobile | passed | 0.6 |
| mobile.spec.ts › no horizontal scroll on chair pages | mobile | passed | 4.9 |
| mobile.spec.ts › no horizontal scroll on secretariat pages | mobile | passed | 4.4 |

## buttons.spec.ts › chair: rename and remove delegations, roll call rename, mark absent, delete (desktop)

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: 'Buttons renamed gz7pj' })
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: 'Buttons renamed gz7pj' }) with timeout 15000ms
  - waiting for getByRole('heading', { name: 'Buttons renamed gz7pj' })


  92 |   await page.getByLabel("Roll call name").fill(`Buttons renamed ${uid}`);
  93 |   await page.getByRole("button", { name: "Save", exact: true }).click();
> 94 |   await expect(page.getByRole("heading", { name: `Buttons renamed ${uid}` })).toBeVisible();
     |                                                                               ^
  95 |   await page.getByRole("button", { name: "Mark unmarked absent" }).click();
  96 |   await waitForSaves(page);
  97 |   await page.reload();
    at /home/runner/work/alsmun-website/alsmun-website/tests/e2e/buttons.spec.ts:94:79
```

## committee-info.spec.ts › a committee page shows its description and topics (desktop)

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('The central deliberative organ of the UN.')
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('The central deliberative organ of the UN.') with timeout 15000ms
  - waiting for getByText('The central deliberative organ of the UN.')


  3 | test("a committee page shows its description and topics", async ({ page }) => {
  4 |   await page.goto("/delegate/GA");
> 5 |   await expect(page.getByText("The central deliberative organ of the UN.", { exact: false })).toBeVisible();
    |                                                                                               ^
  6 |   await expect(page.getByRole("heading", { name: "Topics" })).toBeVisible();
  7 |   await expect(page.getByText("Topic 1", { exact: true })).toBeVisible();
  8 |   await expect(page.getByText("Addressing Hidden Forms of Human Trafficking", { exact: false })).toBeVisible();
    at /home/runner/work/alsmun-website/alsmun-website/tests/e2e/committee-info.spec.ts:5:95
```

## committee-info.spec.ts › ICJ lists cases and HSC its historical scenario (desktop)

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: 'Cases' })
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: 'Cases' }) with timeout 15000ms
  - waiting for getByRole('heading', { name: 'Cases' })


  11 | test("ICJ lists cases and HSC its historical scenario", async ({ page }) => {
  12 |   await page.goto("/delegate/ICJ");
> 13 |   await expect(page.getByRole("heading", { name: "Cases" })).toBeVisible();
     |                                                              ^
  14 |   await expect(page.getByText("Case 2", { exact: true })).toBeVisible();
  15 |   await page.goto("/delegate/HSC");
  16 |   await expect(page.getByRole("heading", { name: "Historical Scenario" })).toBeVisible();
    at /home/runner/work/alsmun-website/alsmun-website/tests/e2e/committee-info.spec.ts:13:62
```

## committee-info.spec.ts › SCMA's classified notes are not offered as resolution topics (desktop)

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('To be revealed at the conference')
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('To be revealed at the conference') with timeout 15000ms
  - waiting for getByText('To be revealed at the conference')


  19 | test("SCMA's classified notes are not offered as resolution topics", async ({ page }) => {
  20 |   await page.goto("/delegate/SCMA");
> 21 |   await expect(page.getByText("To be revealed at the conference")).toBeVisible();
     |                                                                    ^
  22 |   await page.goto("/delegate/SCMA/resolutions/submit");
  23 |   await expect(page.locator("select#topic")).toHaveCount(0);
  24 | });
    at /home/runner/work/alsmun-website/alsmun-website/tests/e2e/committee-info.spec.ts:21:68
```

## committee-info.spec.ts › old Junior Assembly links open Junior Committee (desktop)

```
Error: expect(page).toHaveURL(expected) failed

Expected pattern: /\/delegate\/JC%20A\/schedule$/
Received string:  "https://alsmun-website-ri9jfgtj4-joe-2e2c.vercel.app/delegate/JA%20A/schedule"
Timeout: 15000ms

Call log:
  - Expect "toHaveURL" with timeout 15000ms
    34 × locator resolved to <html lang="en">…</html>
       - unexpected value "https://alsmun-website-ri9jfgtj4-joe-2e2c.vercel.app/delegate/JA%20A/schedule"


  26 | test("old Junior Assembly links open Junior Committee", async ({ page }) => {
  27 |   await page.goto("/delegate/JA%20A/schedule");
> 28 |   await expect(page).toHaveURL(/\/delegate\/JC%20A\/schedule$/);
     |                      ^
  29 |   await page.goto("/delegate/JC%20B");
  30 |   await expect(page.getByRole("heading", { level: 1, name: "Junior Committee B" })).toBeVisible();
  31 | });
    at /home/runner/work/alsmun-website/alsmun-website/tests/e2e/committee-info.spec.ts:28:22
```

## flow.spec.ts › delegate submits a resolution and it stays hidden until approved (desktop)

```
TimeoutError: locator.selectOption: Timeout 20000ms exceeded.
Call log:
  - waiting for getByLabel('Question of (topic)')
    - locator resolved to <select id="topic" required="" name="topic" class="input">…</select>
  - attempting select option action
    2 × waiting for element to be visible and enabled
      - did not find some options
    - retrying select option action
    - waiting 20ms
    2 × waiting for element to be visible and enabled
      - did not find some options
    - retrying select option action
      - waiting 100ms
    40 × waiting for element to be visible and enabled
       - did not find some options
     - retrying select option action
       - waiting 500ms


  47 |   await expect(page.getByLabel("THIMUN resolution guide").getByText("How a THIMUN resolution is built")).toBeVisible();
  48 |   await page.getByLabel("Your delegation").selectOption({ label: "France" });
> 49 |   await page.getByLabel("Question of (topic)").selectOption("Addressing Hidden Forms of Human Trafficking and Strengthening Protection for Vulnerable Populations");
     |                                                ^
  50 |   await page.getByLabel("Co-submitters").fill(`Japan, Kenya ${topicMarker}`);
  51 |   await page.getByRole("textbox", { name: "Preambulatory clause 1", exact: true }).fill("Recalling the 1951 Refugee Convention,");
  52 |   await page.getByRole("button", { name: "+ Add preambulatory clause" }).click();
    at /home/runner/work/alsmun-website/alsmun-website
```
