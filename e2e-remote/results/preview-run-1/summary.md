# Remote end-to-end run

Base URL: https://alsmun-website-ri9jfgtj4-joe-2e2c.vercel.app

Passed 38, failed 1, skipped 9 of 48.

| Test | Project | Result | Seconds |
|---|---|---|---|
| broadcast.spec.ts › secretariat announcement appears on every committee's pages, for delegates and chairs | desktop | passed | 4.5 |
| broadcast.spec.ts › crisis update published now reaches only the chosen committee | desktop | passed | 3.3 |
| broadcast.spec.ts › scheduled crisis update stays hidden from delegates but chairs see it in advance | desktop | passed | 4.4 |
| broadcast.spec.ts › crisis form needs a committee and a time when scheduling | desktop | passed | 2.1 |
| broadcast.spec.ts › secretariat deletes announcements and crisis updates | desktop | passed | 4.5 |
| broadcast.spec.ts › resources page has the rules, points and motions, and the THIMUN guide | desktop | passed | 1.4 |
| buttons.spec.ts › resolution editor: move and remove clauses, preview, copy code, submit another | desktop | passed | 2.9 |
| buttons.spec.ts › chair: rename and remove delegations, roll call rename, mark absent, delete | desktop | passed | 10.5 |
| buttons.spec.ts › secretariat: edit a schedule item, edit a committee, resolve and reopen a problem | desktop | passed | 8.1 |
| deployment.spec.ts › health check, security headers and the session cookie | desktop | passed | 2.6 |
| deployment.spec.ts › exports download with the right names and sizes | desktop | passed | 2.8 |
| deployment.spec.ts › schedule shows conference time (Cairo), not the server's UTC | desktop | passed | 2.9 |
| flow.spec.ts › home asks for the role, and delegates pick a committee first | desktop | passed | 2.0 |
| flow.spec.ts › delegate submits a resolution and it stays hidden until approved | desktop | passed | 2.0 |
| flow.spec.ts › format check warns about a badly formatted resolution | desktop | passed | 0.7 |
| flow.spec.ts › chair approves and chooses the resolution, which awards 3 points | desktop | passed | 4.1 |
| flow.spec.ts › delegate amends; amendment appears publicly only after approval; choosing scores | desktop | passed | 7.0 |
| flow.spec.ts › chair rejects with a note, delegate sees it on the tracking page | desktop | passed | 3.3 |
| flow.spec.ts › chair tallies points, undoes one, and totals update | desktop | failed | 17.1 |
| flow.spec.ts › chair takes attendance | desktop | skipped | 0.0 |
| flow.spec.ts › score sheet exports Excel and PDF | desktop | skipped | 0.0 |
| flow.spec.ts › a chair cannot open another committee or the secretariat | desktop | skipped | 0.0 |
| flow.spec.ts › signed-out visitors are sent to the right code page | desktop | skipped | 0.0 |
| flow.spec.ts › wrong codes are rejected | desktop | skipped | 0.0 |
| flow.spec.ts › chair gives a strike and reports missing equipment; secretariat sees and resolves them | desktop | skipped | 0.0 |
| flow.spec.ts › chair uploads a report that delegates can download | desktop | skipped | 0.0 |
| flow.spec.ts › owner sets chair codes; secretariat sets schedule and settings | desktop | skipped | 0.0 |
| flow.spec.ts › only the owner can change access codes | desktop | skipped | 0.0 |
| roster.spec.ts › in a committee with no roster, every delegate can type their own delegation | desktop | passed | 7.7 |
| roster.spec.ts › an unsent resolution survives a page reload on the same device | desktop | passed | 1.5 |
| mobile.spec.ts › no horizontal scroll on / | mobile | passed | 1.3 |
| mobile.spec.ts › no horizontal scroll on /delegate | mobile | passed | 0.6 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/amendments | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/amendments/submit | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/resolutions | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/resolutions/submit | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/schedule | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/reports | mobile | passed | 0.6 |
| mobile.spec.ts › no horizontal scroll on /delegate/GA/crisis | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /track | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /resources | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /login/chair | mobile | passed | 0.7 |
| mobile.spec.ts › no horizontal scroll on /login/secretariat | mobile | passed | 0.6 |
| mobile.spec.ts › mobile menu opens and navigates | mobile | passed | 1.1 |
| mobile.spec.ts › guide is available on the submit page on phones | mobile | passed | 0.8 |
| mobile.spec.ts › no horizontal scroll on chair pages | mobile | passed | 5.3 |
| mobile.spec.ts › no horizontal scroll on secretariat pages | mobile | passed | 4.7 |

## flow.spec.ts › chair tallies points, undoes one, and totals update (desktop)

```
Error: expect(locator).toHaveText(expected) failed

Locator:  getByTestId('points-row').filter({ hasText: 'Mexico' }).getByTestId('points-total')
Expected: "11"
Received: "7"
Timeout:  15000ms

Call log:
  - Expect "toHaveText" getByTestId('points-row').filter({ hasText: 'Mexico' }).getByTestId('points-total') with timeout 15000ms
  - waiting for getByTestId('points-row').filter({ hasText: 'Mexico' }).getByTestId('points-total')
    34 × locator resolved to <div aria-label="7 points" data-testid="points-total" class="w-12 text-right text-lg font-bold tabular-nums text-navy-900">7</div>
       - unexpected value "7"


  166 |   await expect(row.getByTestId("points-total")).toHaveText(String(before + 5));
  167 |   await page.reload();
> 168 |   await expect(page.getByTestId("points-row").filter({ hasText: "Mexico" }).getByTestId("points-total")).toHaveText(String(before + 5));
      |                                                                                                          ^
  169 |   await page.getByRole("button", { name: "Undo Speech for Mexico" }).first().click();
  170 |   await expect(page.getByTestId("points-row").filter({ hasText: "Mexico" }).getByTestId("points-total")).toHaveText(String(before + 3));
  171 | });
    at /home/runner/work/alsmun-website/alsmun-website/tests/e2e/flow.spec.ts:168:106
```
