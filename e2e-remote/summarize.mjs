// Turns Playwright's JSON report into a short Markdown summary: counts, then every failure with its error.
import { readFileSync, writeFileSync } from "fs";
const r = JSON.parse(readFileSync(process.argv[2], "utf8"));
const rows = [];
const walk = (s, path = []) => {
  for (const sub of s.suites ?? []) walk(sub, [...path, sub.title]);
  for (const spec of s.specs ?? []) for (const t of spec.tests) {
    const last = t.results.at(-1) ?? {};
    rows.push({ name: [...path, spec.title].filter(Boolean).join(" › "), project: t.projectName, status: last.status ?? "skipped", ms: last.duration ?? 0,
      error: (last.errors ?? []).map((e) => (e.message ?? "").replace(/\u001b\[[0-9;]*m/g, "")).join("\n").slice(0, 1500) });
  }
};
walk(r);
const count = (st) => rows.filter((x) => x.status === st).length;
let md = `# Remote end-to-end run\n\nBase URL: ${process.env.BASE_URL}\n\nPassed ${count("passed")}, failed ${count("failed") + count("timedOut")}, skipped ${count("skipped")} of ${rows.length}.\n\n| Test | Project | Result | Seconds |\n|---|---|---|---|\n`;
for (const x of rows) md += `| ${x.name} | ${x.project} | ${x.status} | ${(x.ms / 1000).toFixed(1)} |\n`;
for (const x of rows.filter((x) => x.error)) md += `\n## ${x.name} (${x.project})\n\n\`\`\`\n${x.error}\n\`\`\`\n`;
writeFileSync(process.argv[3], md);
console.log(md.split("\n").slice(0, 6).join("\n"));
