// k6 load test: a committee session at ALSMUN with 450 delegates, 40 chairs and 10 secretariat members.
//
//   k6 run -e BASE_URL=https://<preview> -e BYPASS=<token> -e ACTIONS=templates.json loadtest/conference.js
//
// Server action ids change with every build, so loadtest/capture.mjs records them from the deployment first.
// Every open page refreshes itself (router.refresh) on the same timers as the real site, which is most of the load.
import http from "k6/http";
import exec from "k6/execution";
import { check, sleep } from "k6";
import { Counter, Rate, Trend } from "k6/metrics";

const BASE = __ENV.BASE_URL || "http://localhost:3100";
const SCALE = Number(__ENV.SCALE || 1); // 1 = 500 people
const HOLD = __ENV.HOLD || "10m";
const RAMP = __ENV.RAMP || "2m";
const RUSH_AT_S = Number(__ENV.RUSH_AT_S || 300); // seconds after start: the "resolutions due now" rush
const T = JSON.parse(open(__ENV.ACTIONS || "../templates.json"));

const COMMITTEES = ["GA", "SC", "HRC", "ICJ", "UNODC", "SPECPOL", "ECOSOC", "HSC", "SCMA", "JA A", "JA B"];

const submitOk = new Rate("submission_ok");
const chairActionOk = new Rate("chair_action_ok");
const pageOk = new Rate("page_ok");
const submitTime = new Trend("submission_duration", true);
const refreshTime = new Trend("refresh_duration", true);
const submissions = new Counter("submissions");

const n = (x) => Math.max(1, Math.round(x * SCALE));
export const options = {
  discardResponseBodies: false,
  // k6 clears cookies between iterations by default; real chairs stay signed in all day.
  noCookiesReset: true,
  scenarios: {
    delegates: { executor: "ramping-vus", exec: "delegate", startVUs: 0, stages: [{ duration: RAMP, target: n(450) }, { duration: HOLD, target: n(450) }, { duration: "20s", target: 0 }], gracefulRampDown: "30s" },
    chairs: { executor: "ramping-vus", exec: "chair", startVUs: 0, stages: [{ duration: RAMP, target: n(40) }, { duration: HOLD, target: n(40) }, { duration: "20s", target: 0 }], gracefulRampDown: "30s" },
    secretariat: { executor: "ramping-vus", exec: "secretariat", startVUs: 0, stages: [{ duration: RAMP, target: n(10) }, { duration: HOLD, target: n(10) }, { duration: "20s", target: 0 }], gracefulRampDown: "30s" },
  },
  thresholds: {
    page_ok: ["rate>0.99"],
    submission_ok: ["rate>0.98"],
    chair_action_ok: ["rate>0.98"],
    "http_req_duration{kind:refresh}": ["p(95)<2000"],
    "http_req_duration{kind:submit}": ["p(95)<5000"],
  },
  summaryTrendStats: ["avg", "med", "p(90)", "p(95)", "p(99)", "max"],
};

// MODE=rush: RUSH_VUS delegates all press submit in the same second (a hard deadline), nothing else.
if (__ENV.MODE === "rush") {
  options.scenarios = { rush: { executor: "per-vu-iterations", exec: "rush", vus: Number(__ENV.RUSH_VUS || 150), iterations: 1, maxDuration: "3m" } };
  options.thresholds = { submission_ok: ["rate>0.98"], "http_req_duration{kind:submit}": ["p(95)<10000"] };
}

const baseHeaders = __ENV.BYPASS ? { "x-vercel-protection-bypass": __ENV.BYPASS } : {};

/* ── helpers ── */

function segs(path) {
  // "/delegate/GA/resolutions" → ["delegate", ["code","GA","d"], "resolutions"]
  const p = path.split("?")[0].split("/").filter(Boolean).map(decodeURIComponent);
  return p.map((s, i) => (i === 1 && (p[0] === "delegate" || p[0] === "chair") ? ["code", s, "d"] : s));
}
function stateTree(path) {
  let node = ["__PAGE__", {}, null, null];
  const s = segs(path);
  for (let i = s.length - 1; i >= 0; i--) node = [s[i], { children: node }, null, null];
  return encodeURIComponent(JSON.stringify(["", { children: node }, null, null, true]));
}
function enc(path) {
  const [p, q] = path.split("?");
  return p.split("/").map((x) => encodeURIComponent(decodeURIComponent(x))).join("/") + (q ? `?${q}` : "");
}
/** Staff pages bounce to the login page when the session is missing; that counts as a failure. */
const signedOut = (r) => /\/login\//.test(r.url);

/** A full page load (first visit or reload). */
function load(path, name) {
  const r = http.get(BASE + enc(path), { headers: baseHeaders, tags: { kind: "page", name } });
  pageOk.add(r.status === 200 && (path.startsWith("/login/") || !signedOut(r)), { name });
  return r;
}
/** What router.refresh() and in-app navigation send: an RSC request for the current page. */
function rsc(path, name) {
  const r = http.get(`${BASE}${enc(path)}${path.includes("?") ? "&" : "?"}_rsc=${Math.random().toString(36).slice(2, 7)}`, {
    headers: Object.assign({ RSC: "1", "Next-Router-State-Tree": stateTree(path), "Next-Url": path.split("?")[0] }, baseHeaders),
    tags: { kind: "refresh", name },
  });
  pageOk.add(r.status === 200 && !signedOut(r), { name });
  refreshTime.add(r.timings.duration);
  return r;
}

const BOUNDARY = "----k6FormBoundaryALSMUNloadtest";
function multipart(actionId, fields) {
  const parts = [
    ["_1_$ACTION_REF_1", ""],
    ["_1_$ACTION_1:0", JSON.stringify({ id: actionId, bound: "$@1" })],
    ["_1_$ACTION_1:1", "[null]"],
    ["_1_$ACTION_KEY", "k" + Math.random().toString(16).slice(2).padEnd(32, "0").slice(0, 32)],
  ];
  for (const [k, v] of fields) parts.push([`_1_${k}`, v]);
  parts.push(["0", '[null,"$K1"]']);
  return parts.map(([k, v]) => `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`).join("") + `--${BOUNDARY}--\r\n`;
}
function formAction(tpl, path, fields, name) {
  return http.post(BASE + enc(path), multipart(tpl.headers["next-action"], fields), {
    headers: Object.assign({ "Next-Action": tpl.headers["next-action"], "Content-Type": `multipart/form-data; boundary=${BOUNDARY}`, Accept: "text/x-component", "Next-Router-State-Tree": stateTree(path) }, baseHeaders),
    tags: { kind: "submit", name },
    redirects: name.endsWith("login") ? 0 : undefined,
  });
}
function callAction(tpl, path, args, name) {
  return http.post(BASE + enc(path), JSON.stringify(args), {
    redirects: 0,
    headers: Object.assign({ "Next-Action": tpl.headers["next-action"], "Content-Type": "text/plain;charset=UTF-8", Accept: "text/x-component", "Next-Router-State-Tree": stateTree(path) }, baseHeaders),
    tags: { kind: "chair_action", name },
  });
}

function selectOptions(html, name) {
  const m = html.match(new RegExp(`<select[^>]*name="${name}"[^>]*>([\\s\\S]*?)</select>`));
  if (!m) return [];
  return [...m[1].matchAll(/<option value="([^"]+)"/g)].map((x) => x[1]);
}
function hidden(html, name) {
  const m = html.match(new RegExp(`name="${name}" value="([^"]+)"`)) || html.match(new RegExp(`value="([^"]+)" name="${name}"`));
  return m ? m[1] : "";
}
/** Local runs use plain http, where the browser-style jar would drop the secure session cookie. */
function keepCookie(r) {
  if (!BASE.startsWith("http://")) return;
  for (const [name, list] of Object.entries(r.cookies)) for (const c of list) http.cookieJar().set(BASE, name, c.value, { path: "/" });
}
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const think = (lo, hi) => sleep(lo + Math.random() * (hi - lo));
const elapsed = () => (Date.now() - exec.scenario.startTime) / 1000;

/** Keep a page open for `secs`, refreshing on its timer like the real AutoRefresh component. */
function stay(path, name, secs, every) {
  const until = Date.now() + secs * 1000;
  while (Date.now() < until) {
    sleep(Math.min(every, (until - Date.now()) / 1000));
    if (Date.now() < until) rsc(path, name);
  }
}

/* ── delegates (90%) ── */

const dState = {};
export function delegate() {
  const vu = exec.vu.idInTest;
  const c = COMMITTEES[vu % COMMITTEES.length];
  const home = `/delegate/${c}`;
  if (!dState.started) {
    dState.started = true;
    load("/", "home");
    think(2, 6);
    load("/delegate", "committee-list");
    think(2, 5);
    load(home, "delegate-home");
    dState.rushed = false;
    // A quarter of delegates are main submitters who press submit in the same minute when resolutions are due.
    dState.rusher = vu % 4 === 0;
  }
  if (dState.rusher && !dState.rushed && elapsed() > RUSH_AT_S) {
    dState.rushed = true;
    submitResolution(c);
  }
  const roll = Math.random();
  if (roll < 0.45) stay(home, "delegate-home", 60 + Math.random() * 60, 20);
  else if (roll < 0.65) { rsc(`${home}/resolutions`, "delegate-resolutions"); stay(`${home}/resolutions`, "delegate-resolutions", 45 + Math.random() * 45, 45); }
  else if (roll < 0.8) { rsc(`${home}/amendments`, "delegate-amendments"); stay(`${home}/amendments`, "delegate-amendments", 40 + Math.random() * 40, 30); }
  else if (roll < 0.87) { rsc(`${home}/crisis`, "delegate-crisis"); stay(`${home}/crisis`, "delegate-crisis", 30 + Math.random() * 30, 15); }
  else if (roll < 0.92) { rsc(`${home}/schedule`, "delegate-schedule"); stay(`${home}/schedule`, "delegate-schedule", 30, 60); }
  else if (roll < 0.95) { rsc("/resources", "resources"); think(20, 60); }
  else if (roll < 0.985) submitAmendment(c);
  else submitResolution(c);
}

export function rush() {
  const c = COMMITTEES[exec.vu.idInTest % COMMITTEES.length];
  const goAt = exec.scenario.startTime + 45000;
  submitResolution(c, goAt, exec.vu.idInTest % 2 === 0);
}

function submitResolution(c, goAt, amendmentInstead) {
  if (amendmentInstead) return submitAmendment(c, goAt);
  const path = `/delegate/${c}/resolutions/submit`;
  const r = rsc(path, "resolution-form");
  const page = load(path, "resolution-form");
  const committeeId = hidden(page.body, "committeeId");
  const delegations = selectOptions(page.body, "delegationId");
  if (!committeeId || !delegations.length) { submitOk.add(false); return; }
  if (goAt) sleep(Math.max(0, (goAt - Date.now()) / 1000));
  else think(20, 60); // writing (most is drafted beforehand and pasted in)
  const res = formAction(T.submitResolution, path, [
    ["website", ""],
    ["preambulatory", "Recalling the 1951 Refugee Convention,\n\nDeeply concerned by rising displacement,\n\nNoting with regret the lack of funding,"],
    ["operative", "1. Calls upon all Member States to share data;\n\n2. Encourages regional cooperation on reception centres;\n\n3. Decides to remain actively seized of the matter."],
    ["committeeId", committeeId],
    ["delegationId", pick(delegations)],
    ["topic", "Load test topic"],
    ["coSubmitters", "Japan, Kenya"],
  ], "submit-resolution");
  const ok = res.status === 200 && res.body.includes('"ok":true');
  if (!ok && res.status === 200) console.warn(`resolution not saved: ${res.body.slice(-200)}`);
  submitOk.add(ok, { type: "resolution" });
  submitTime.add(res.timings.duration, { type: "resolution" });
  submissions.add(1, { type: "resolution" });
  think(5, 15);
}

function submitAmendment(c, goAt) {
  const path = `/delegate/${c}/amendments/submit`;
  const page = load(path, "amendment-form");
  const committeeId = hidden(page.body, "committeeId");
  const delegations = selectOptions(page.body, "delegationId");
  const resolutions = selectOptions(page.body, "resolutionId");
  if (!committeeId || !delegations.length || !resolutions.length) { submitOk.add(false); return; }
  if (goAt) sleep(Math.max(0, (goAt - Date.now()) / 1000));
  else think(20, 50);
  const res = formAction(T.submitAmendment, path, [
    ["website", ""],
    ["committeeId", committeeId],
    ["delegationId", pick(delegations)],
    ["resolutionId", pick(resolutions)],
    ["action", "MODIFY"],
    ["clause", `Operative clause ${1 + Math.floor(Math.random() * 3)}`],
    ["text", "Encourages regional cooperation through a voluntary trust fund;"],
    ["rationale", ""],
  ], "submit-amendment");
  const ok = res.status === 200 && res.body.includes('"ok":true');
  if (!ok && res.status === 200) console.warn(`amendment not saved: ${res.body.slice(-200)}`);
  submitOk.add(ok, { type: "amendment" });
  submitTime.add(res.timings.duration, { type: "amendment" });
  submissions.add(1, { type: "amendment" });
  think(5, 15);
}

/* ── chairs (8%) ── */

const cState = {};
function ids(body, re) {
  return [...body.matchAll(re)].map((m) => m[1]);
}
export function chair() {
  const vu = exec.vu.idInTest;
  const c = COMMITTEES[vu % COMMITTEES.length];
  const home = `/chair/${c}`;
  if (!cState.in) {
    load("/login/chair", "chair-login");
    think(2, 5);
    const r = formAction(T.chairLogin, "/login/chair", [["next", ""], ["code", `lt-${c.toLowerCase().replace(/\s+/g, "")}`]], "chair-login");
    keepCookie(r);
    // A good code answers with a redirect to the chair portal.
    const ok = (r.status === 303 || r.status === 200) && !r.body.includes("isn’t right") && !r.body.includes('"ok":false');
    chairActionOk.add(ok, { action: "login" });
    if (!ok) exec.test.abort(`Chair login failed for ${c}: is this the load-test database? (${r.status})`);
    cState.in = true;
    load(home, "chair-home");
  }
  const roll = Math.random();
  if (roll < 0.45) {
    // Tallying points during debate: a POI or speech every 10–40 seconds.
    const page = rsc(`${home}/points`, "chair-points");
    const committeeId = (page.body.match(/"committeeId":"(c[a-z0-9]{20,})"/) || [])[1];
    const delegs = ids(page.body, /"id":"(c[a-z0-9]{20,})","name"/g);
    const until = Date.now() + (60 + Math.random() * 90) * 1000;
    while (Date.now() < until && committeeId && delegs.length) {
      think(10, 40);
      const res = callAction(T.addPoi, `${home}/points`, [committeeId, pick(delegs), Math.random() < 0.7 ? "POI" : "SPEECH"], "add-point");
      chairActionOk.add(res.status === 200 && !res.body.includes('"ok":false') && !signedOut(res), { action: "point" });
    }
  } else if (roll < 0.7) {
    const path = `${home}/amendments`;
    const page = rsc(path, "chair-amendments");
    const pending = ids(page.body, /"kind":"amendment","id":"(c[a-z0-9]{20,})"/g);
    think(15, 40);
    if (pending.length) {
      const res = callAction(T.approve, path, ["amendment", pick(pending), "APPROVED", ""], "approve-amendment");
      chairActionOk.add(res.status === 200 && !res.body.includes('"ok":false'), { action: "approve" });
    }
    stay(path, "chair-amendments", 30 + Math.random() * 30, 20);
  } else if (roll < 0.85) {
    const path = `${home}/resolutions?status=pending`;
    const page = rsc(path, "chair-resolutions");
    const pending = ids(page.body, /"kind":"resolution","id":"(c[a-z0-9]{20,})"/g);
    think(30, 90); // reading a resolution
    if (pending.length) {
      const res = callAction(T.choose, path, ["resolution", pick(pending), true], "choose-resolution");
      chairActionOk.add(res.status === 200 && !res.body.includes('"ok":false'), { action: "choose" });
    }
  } else if (roll < 0.95) {
    rsc(`${home}/scores`, "chair-scores");
    stay(`${home}/scores`, "chair-scores", 30 + Math.random() * 30, 30);
  } else {
    rsc(home, "chair-home");
    stay(home, "chair-home", 40, 20);
  }
}

/* ── secretariat (2%) ── */

const sState = {};
export function secretariat() {
  if (!sState.in) {
    load("/login/secretariat", "sec-login");
    think(2, 5);
    const r = formAction(T.secretariatLogin, "/login/secretariat", [["next", ""], ["code", "sec-demo-code"]], "sec-login");
    keepCookie(r);
    const ok = (r.status === 303 || r.status === 200) && !r.body.includes('"ok":false');
    chairActionOk.add(ok, { action: "sec-login" });
    if (!ok) exec.test.abort(`Secretariat login failed (${r.status}): is this the load-test database?`);
    sState.in = true;
    load("/secretariat", "sec-home");
  }
  const roll = Math.random();
  if (roll < 0.6) stay("/secretariat", "sec-home", 60 + Math.random() * 60, 20);
  else if (roll < 0.85) { rsc("/secretariat/issues", "sec-issues"); stay("/secretariat/issues", "sec-issues", 60, 20); }
  else if (roll < 0.95) { rsc("/secretariat/schedule", "sec-schedule"); think(20, 40); }
  else {
    // Downloading a committee's score sheet.
    const r = http.get(`${BASE}/api/scores/${encodeURIComponent(pick(COMMITTEES))}/xlsx`, { headers: baseHeaders, tags: { kind: "export", name: "scores-xlsx" } });
    pageOk.add(r.status === 200 && !signedOut(r), { name: "scores-xlsx" });
    think(20, 40);
  }
}
