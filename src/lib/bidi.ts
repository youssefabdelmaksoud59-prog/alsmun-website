/**
 * Minimal right-to-left support for PDF text. The font engine shapes Arabic and Hebrew correctly when it
 * gets a run of that script alone, but mixed strings such as "TEST مصر" come out reversed. This splits a
 * line into runs, in the order they should be drawn from left to right.
 */
const RTL = "֐-ࣿיִ-﷿ﹰ-﻿";
const RTL_RUN = new RegExp(`[${RTL}]+(?:[\\s\\d\\u060C\\u061B\\u061F.,'-]+[${RTL}]+)*`, "g");
const FIRST_STRONG = new RegExp(`[${RTL}A-Za-z\\u00C0-\\u024F\\u0370-\\u04FF]`);

export function isRtl(ch: string) {
  return new RegExp(`[${RTL}]`).test(ch);
}

export function visualRuns(text: string): string[] {
  const runs: string[] = [];
  let last = 0;
  for (const m of text.matchAll(RTL_RUN)) {
    if (m.index! > last) runs.push(text.slice(last, m.index));
    runs.push(m[0]);
    last = m.index! + m[0].length;
  }
  if (last < text.length) runs.push(text.slice(last));
  const first = text.match(FIRST_STRONG)?.[0];
  // A line that starts in Arabic or Hebrew reads right to left, so its runs are drawn in reverse.
  return first && isRtl(first) ? runs.reverse() : runs;
}
