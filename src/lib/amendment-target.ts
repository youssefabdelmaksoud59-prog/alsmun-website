/**
 * Where an amendment sits in a resolution. Delegates type the clause as free text
 * ("Clause 3, sub-clause b", "3(b)(ii)", "New sub-clause c in clause 3"), so this reads that
 * text into a path through the operative clauses, and places approved amendments in the
 * resolution as suggestions (struck / inserted text, the way a suggestion mode shows it).
 */
import type { AmendmentAction } from "@prisma/client";
import type { OperativeClause, SubClause } from "@/lib/thimun";

export type ClauseTarget = {
  /** 1-based operative clause number. */
  clause: number;
  /** Sub-clause labels under it, lower case and without brackets/dots, e.g. ["b", "ii"]. */
  subs: string[];
  /** For ADD: the text asks for a new (sub-)clause one level below `subs`, at the end ("new sub-clause in clause 3"). */
  appendChild: boolean;
  /** For ADD: "after clause 3" rather than "new clause 3". */
  after: boolean;
};

const LABEL_TOKEN = /^([a-z]|[ivx]{1,6}|[0-9]{1,3})$/;

/** "a)", "(b)", "ii." → "a", "b", "ii" */
export const labelCore = (label: string) => label.replace(/[().\s]/g, "").toLowerCase();

export function parseClauseTarget(input: string): ClauseTarget | null {
  let s = ` ${input.toLowerCase()} `;
  if (/preamb/.test(s) || /^\s*struck by/.test(s)) return null;
  s = s
    .replace(/sub[\s-]*sub[\s-]*clauses?/g, " ssc ")
    .replace(/sub[\s-]*clauses?/g, " sc ")
    .replace(/\b(operative\s+)?(clauses?|paragraphs?|oc|op)\b\.?/g, " c ")
    .replace(/(\d)([a-z])/g, "$1 $2"); // "3b" → "3 b"
  const tokens = s.split(/[^a-z0-9]+/).filter(Boolean);

  let clause: number | null = null;
  const direct: string[] = [];
  const level1: string[] = [];
  const level2: string[] = [];
  let sawSc = false;
  let sawSsc = false;
  const after = /\bafter\b/.test(s);

  const takeLabels = (from: number, into: string[]) => {
    let j = from;
    while (j < tokens.length && LABEL_TOKEN.test(tokens[j]) && into.length < 4) into.push(tokens[j++]);
    return j;
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === "c" && clause === null && /^\d+$/.test(tokens[i + 1] ?? "")) {
      clause = Number(tokens[i + 1]);
      i = takeLabels(i + 2, direct) - 1;
    } else if (t === "sc") {
      sawSc = true;
      i = takeLabels(i + 1, level1) - 1;
    } else if (t === "ssc") {
      sawSsc = true;
      i = takeLabels(i + 1, level2) - 1;
    }
  }
  if (clause === null) {
    // No "clause" word: take the first number, e.g. "3(b)(ii)" or "3.b".
    const at = tokens.findIndex((t) => /^\d+$/.test(t));
    if (at === -1) return null;
    clause = Number(tokens[at]);
    takeLabels(at + 1, direct);
  }
  if (!clause || clause < 1) return null;

  // "sub-clause 3b" style: the sub-clause keyword repeats the clause number.
  if (level1.length > 1 && level1[0] === String(clause)) level1.shift();
  const subs = direct.length ? direct : [...level1, ...level2];
  // A level was named without a label ("new sub-clause in clause 3").
  const appendChild = (sawSsc && level2.length === 0) || (sawSc && level1.length === 0 && direct.length === 0);
  return { clause, subs, appendChild, after };
}

/* ---------- Placing suggestions ---------- */

export type Suggestion = {
  id: string;
  reference: string;
  action: AmendmentAction;
  clause: string;
  text: string;
  /** INSERT only: the words after which `text` goes ("" = at the end of the clause). */
  insertAfter?: string;
  by: string;
  chosen: boolean;
};

/** Each node of the operative section by its index path, e.g. "2" or "2.0.1". */
export type Placement = {
  /** MODIFY / STRIKE on that node. */
  edits: Map<string, Suggestion[]>;
  /** New (sub-)clauses shown just before that node. */
  before: Map<string, Suggestion[]>;
  /** New (sub-)clauses shown at the end of that node's children ("" = end of the operative clauses). */
  end: Map<string, Suggestion[]>;
  /** The label each inserted suggestion is shown with. */
  labels: Map<string, string>;
  unplaced: Suggestion[];
};

const push = (m: Map<string, Suggestion[]>, k: string, s: Suggestion) => m.set(k, [...(m.get(k) ?? []), s]);

/** Index path for a target, or null when the clause or a sub-clause label isn't in the text. */
function locate(op: OperativeClause[], clause: number, subs: string[]): { key: string; text: string; children: SubClause[] } | null {
  const top = op[clause - 1];
  if (!top) return null;
  let key = String(clause - 1);
  let text = top.text;
  let children = top.subs;
  for (const label of subs) {
    const i = children.findIndex((c) => labelCore(c.label) === label);
    if (i === -1) return null;
    key += `.${i}`;
    text = children[i].text;
    children = children[i].children;
  }
  return { key, text, children };
}

/**
 * Put `words` into a clause after the first occurrence of `after` (any case), or at the end
 * of the clause before its closing punctuation when `after` is empty. Null if `after` isn't there.
 */
export function insertWords(text: string, after: string, words: string): string | null {
  const w = words.trim().replace(/\s+/g, " ");
  if (!w) return text;
  const anchor = after.trim();
  if (!anchor) {
    const m = /^([\s\S]*?)([;,.:]?)(\s*)$/.exec(text)!;
    return `${m[1].trimEnd()} ${w}${m[2]}${m[3]}`;
  }
  const at = text.toLowerCase().indexOf(anchor.toLowerCase());
  if (at === -1) return null;
  const end = at + anchor.length;
  const rest = text.slice(end);
  return `${text.slice(0, end)} ${w}${rest && !/^[\s,;.:)]/.test(rest) ? " " : ""}${rest}`;
}

function nextLabel(siblings: SubClause[], depth: number) {
  const last = siblings[siblings.length - 1];
  if (last) {
    const core = labelCore(last.label);
    const close = last.label.trim().endsWith(".") ? "." : ")";
    const roman = /^[ivx]+$/.test(core) && (core.length > 1 || depth > 1);
    if (roman) return toRoman(siblings.length + 1) + close;
    if (/^[a-y]$/.test(core)) return String.fromCharCode(core.charCodeAt(0) + 1) + close;
    if (/^\d+$/.test(core)) return `${Number(core) + 1}${close}`;
  }
  return depth % 2 === 1 ? "a)" : "i)";
}

function toRoman(n: number) {
  const map: [number, string][] = [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
  let out = "";
  for (const [v, r] of map) while (n >= v) { out += r; n -= v; }
  return out;
}

export function placeSuggestions(op: OperativeClause[], suggestions: Suggestion[]): Placement {
  const p: Placement = { edits: new Map(), before: new Map(), end: new Map(), labels: new Map(), unplaced: [] };
  for (const s of suggestions) {
    const t = parseClauseTarget(s.clause);
    if (!t) { p.unplaced.push(s); continue; }
    if (s.action !== "ADD") {
      const at = locate(op, t.clause, t.subs);
      if (at && (s.action !== "INSERT" || insertWords(at.text, s.insertAfter ?? "", s.text) !== null)) push(p.edits, at.key, s);
      else p.unplaced.push(s);
      continue;
    }
    // ADD
    if (t.subs.length === 0 && !t.appendChild) {
      const n = t.after ? t.clause + 1 : t.clause;
      if (n >= 1 && n <= op.length) push(p.before, String(n - 1), s);
      else if (n === op.length + 1 || (n > op.length && op.length > 0)) push(p.end, "", s);
      else { p.unplaced.push(s); continue; }
      p.labels.set(s.id, `${n}.`);
      continue;
    }
    const parentSubs = t.appendChild ? t.subs : t.subs.slice(0, -1);
    const parent = locate(op, t.clause, parentSubs);
    if (!parent) { p.unplaced.push(s); continue; }
    const depth = parentSubs.length + 1;
    const wanted = t.appendChild ? null : t.subs[t.subs.length - 1];
    const i = wanted ? parent.children.findIndex((c) => labelCore(c.label) === wanted) : -1;
    if (i !== -1 && !t.after) {
      push(p.before, `${parent.key}.${i}`, s);
      p.labels.set(s.id, parent.children[i].label);
    } else if (i !== -1 && t.after && i + 1 < parent.children.length) {
      push(p.before, `${parent.key}.${i + 1}`, s);
      p.labels.set(s.id, parent.children[i + 1].label);
    } else {
      push(p.end, parent.key, s);
      p.labels.set(s.id, wanted ? `${wanted})` : nextLabel(parent.children, depth));
    }
  }
  return p;
}

/** The top-level operative clause (0-based) a placed suggestion belongs to, "end" for a new last clause, or null if unplaced. */
export function suggestionClause(p: Placement, id: string): number | "end" | null {
  for (const m of [p.edits, p.before, p.end]) {
    for (const [k, list] of m) {
      if (!list.some((s) => s.id === id)) continue;
      return k === "" ? "end" : Number(k.split(".")[0]);
    }
  }
  return null;
}

/* ---------- Choosing a clause from a list ---------- */

export type ClauseOption = { value: string; label: string };

const excerpt = (t: string) => {
  const one = t.replace(/\s+/g, " ").trim();
  return one.length > 60 ? `${one.slice(0, 57)}…` : one;
};

function subTarget(clause: number, path: string[]) {
  let s = `Clause ${clause}`;
  if (path[0]) s += `, sub-clause ${path[0]}`;
  if (path[1]) s += `, sub-sub-clause ${path.slice(1).join(".")}`;
  return s;
}

/** The places an amendment of this type can point to, written the way delegates would write them. */
export function clauseOptions(op: OperativeClause[], action: AmendmentAction): ClauseOption[] {
  const out: ClauseOption[] = [];
  if (action === "ADD") {
    op.forEach((c, i) => out.push({ value: `New clause ${i + 1}`, label: `New clause ${i + 1}, before the current clause ${i + 1} (“${excerpt(c.text)}”)` }));
    out.push({ value: `New clause ${op.length + 1}`, label: `New clause ${op.length + 1}, at the end` });
    const walk = (nodes: SubClause[], clause: number, path: string[]) => {
      for (const n of nodes) {
        const here = [...path, labelCore(n.label)];
        if (here.length === 1) out.push({ value: `New sub-sub-clause in ${subTarget(clause, here)}`, label: `New sub-sub-clause inside ${subTarget(clause, here)}, at the end` });
        walk(n.children, clause, here);
      }
    };
    op.forEach((c, i) => {
      out.push({ value: `New sub-clause in clause ${i + 1}`, label: `New sub-clause in clause ${i + 1}, at the end` });
      walk(c.subs, i + 1, []);
    });
    return out;
  }
  const walk = (nodes: SubClause[], clause: number, path: string[]) => {
    for (const n of nodes) {
      const here = [...path, labelCore(n.label)];
      const v = subTarget(clause, here);
      out.push({ value: v, label: `${v} (“${excerpt(n.text)}”)` });
      walk(n.children, clause, here);
    }
  };
  op.forEach((c, i) => {
    out.push({ value: `Clause ${i + 1}`, label: `Clause ${i + 1} (“${excerpt(c.text)}”)` });
    walk(c.subs, i + 1, []);
  });
  return out;
}

/* ---------- Word diff ---------- */

export type DiffPart = { kind: "same" | "del" | "ins"; text: string };

/** Word-level diff, so a modified clause shows only the words that changed. */
export function diffWords(a: string, b: string): DiffPart[] {
  // Each word keeps the space after it, so a struck word and its space go together.
  const words = (x: string) => x.match(/\s*\S+\s*/g) ?? [];
  const A = words(a);
  const B = words(b);
  if (A.length * B.length > 600_000) return [{ kind: "del", text: a }, { kind: "ins", text: b }];
  const n = A.length, m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out: DiffPart[] = [];
  const add = (kind: DiffPart["kind"], text: string) => {
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.text += text;
    else out.push({ kind, text });
  };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (A[i] === B[j]) { add("same", A[i]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) add("del", A[i++]);
    else add("ins", B[j++]);
  }
  while (i < n) add("del", A[i++]);
  while (j < m) add("ins", B[j++]);
  return tidy(out);
}

/** A lone common word between two changes reads better as part of one change: "~~police and prosecutors~~ equip police…". */
function tidy(parts: DiffPart[]): DiffPart[] {
  const out: DiffPart[] = [];
  let del = "", ins = "";
  const flush = () => {
    if (del) out.push({ kind: "del", text: del });
    if (ins) out.push({ kind: "ins", text: ins });
    del = ins = "";
  };
  parts.forEach((p, k) => {
    const lone = p.kind === "same" && p.text.trim().split(/\s+/).length === 1 && k > 0 && k < parts.length - 1;
    if (p.kind === "del") del += p.text;
    else if (p.kind === "ins") ins += p.text;
    else if (lone && (del || ins)) { del += p.text; ins += p.text; }
    else { flush(); out.push(p); }
  });
  flush();
  return out;
}

/** Drop a label the delegate typed in front of the new wording ("b) Urges …" → "Urges …"). */
export function stripLeadingLabel(text: string) {
  return text.trim().replace(/^\(?([0-9]{1,3}|[a-z]{1,5})[.)]\s+/i, "");
}

