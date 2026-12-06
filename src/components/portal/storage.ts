"use client";

const KEY_DELEGATION = "alsmun:delegation";
const KEY_SUBMISSIONS = "alsmun:submissions";

export type SavedSubmission = { code: string; reference: string; kind: "Resolution" | "Amendment"; at: string };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: nothing to do */
  }
}

export function loadDelegation(): { committeeId?: string; delegationId?: string; delegationName?: string } {
  return read(KEY_DELEGATION, {});
}
export function saveDelegation(v: { committeeId: string; delegationId: string; delegationName: string }) {
  write(KEY_DELEGATION, v);
}
export function loadSubmissions(): SavedSubmission[] {
  return read<SavedSubmission[]>(KEY_SUBMISSIONS, []);
}
export function addSubmission(s: SavedSubmission) {
  const list = loadSubmissions().filter((x) => x.code !== s.code);
  write(KEY_SUBMISSIONS, [s, ...list].slice(0, 50));
}

export type ResolutionDraft = { topic: string; coSubmitters: string; pre: string[]; op: string[] };
const draftKey = (committeeId: string) => `alsmun:draft:resolution:${committeeId}`;

/** The unsent resolution on this device, so a refresh, a locked phone or a lost connection doesn't lose it. */
export function loadResolutionDraft(committeeId: string): ResolutionDraft | null {
  const d = read<ResolutionDraft | null>(draftKey(committeeId), null);
  return d && Array.isArray(d.pre) && Array.isArray(d.op) ? d : null;
}
export function saveResolutionDraft(committeeId: string, d: ResolutionDraft) {
  const empty = !d.topic && !d.coSubmitters && d.pre.every((c) => !c.trim()) && d.op.every((c) => !c.trim());
  if (empty) clearResolutionDraft(committeeId);
  else write(draftKey(committeeId), d);
}
export function clearResolutionDraft(committeeId: string) {
  try {
    window.localStorage.removeItem(draftKey(committeeId));
  } catch {
    /* storage unavailable */
  }
}
