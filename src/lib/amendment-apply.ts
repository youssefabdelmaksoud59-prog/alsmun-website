/**
 * Writing a passed amendment into the resolution text, so it becomes a normal part of it.
 * Other amendments still open on the same resolution are re-pointed at the clause they meant,
 * since clause numbers and sub-clause letters can shift.
 */
import type { AmendmentAction } from "@prisma/client";
import { insertWords, labelCore, parseClauseTarget, stripLeadingLabel } from "@/lib/amendment-target";
import { operativeClauses, parseOperativeClause, type SubClause } from "@/lib/thimun";

type TNode = { label: string; text: string; children: TNode[] };
type Ref = { action: AmendmentAction; clause: string; text: string; insertAfter?: string };
type Anchor = { kind: "node"; node: TNode } | { kind: "before"; node: TNode } | { kind: "end"; parent: TNode | null };

const toNode = (s: SubClause): TNode => ({ label: s.label, text: s.text, children: s.children.map(toNode) });

function parseTree(operative: string): TNode[] {
  return operativeClauses(operative).map((c) => {
    const p = parseOperativeClause(c);
    return { label: "", text: p.text, children: p.subs.map(toNode) };
  });
}

/** A new clause or sub-clause from the amendment's wording (which may carry its own sub-clauses). */
function nodeFrom(text: string): TNode {
  const p = parseOperativeClause(stripLeadingLabel(text));
  return { label: "", text: p.text, children: p.subs.map(toNode) };
}

/** Where a reference points in the tree, or null if it can't be found. */
function anchorFor(tree: TNode[], ref: Ref): Anchor | null {
  const t = parseClauseTarget(ref.clause);
  if (!t) return null;
  const find = (subs: string[]) => {
    let node = tree[t.clause - 1];
    if (!node) return null;
    for (const label of subs) {
      const next: TNode | undefined = node.children.find((c) => labelCore(c.label) === label);
      if (!next) return null;
      node = next;
    }
    return node;
  };
  if (ref.action !== "ADD") {
    const node = find(t.subs);
    return node ? { kind: "node", node } : null;
  }
  if (t.subs.length === 0 && !t.appendChild) {
    const n = t.after ? t.clause + 1 : t.clause;
    if (n >= 1 && n <= tree.length) return { kind: "before", node: tree[n - 1] };
    return n > tree.length && tree.length > 0 ? { kind: "end", parent: null } : null;
  }
  const parentSubs = t.appendChild ? t.subs : t.subs.slice(0, -1);
  const parent = find(parentSubs);
  if (!parent) return null;
  const wanted = t.appendChild ? null : t.subs[t.subs.length - 1];
  const i = wanted ? parent.children.findIndex((c) => labelCore(c.label) === wanted) : -1;
  if (i === -1) return { kind: "end", parent };
  if (!t.after) return { kind: "before", node: parent.children[i] };
  return i + 1 < parent.children.length ? { kind: "before", node: parent.children[i + 1] } : { kind: "end", parent };
}

/** The list a node sits in, and its parent (null for a top-level clause). */
function home(tree: TNode[], node: TNode): { list: TNode[]; parent: TNode | null; path: TNode[] } | null {
  const walk = (list: TNode[], parent: TNode | null, path: TNode[]): ReturnType<typeof home> => {
    for (const n of list) {
      if (n === node) return { list, parent, path };
      const r = walk(n.children, n, [...path, n]);
      if (r) return r;
    }
    return null;
  };
  return walk(tree, null, []);
}

/* ---------- Labels ---------- */

const ROMAN: [number, string][] = [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
const roman = (n: number) => ROMAN.reduce((out, [v, r]) => { while (n >= v) { out += r; n -= v; } return out; }, "");
const letters = (n: number) => (n <= 26 ? String.fromCharCode(96 + n) : String.fromCharCode(96 + Math.ceil(n / 26) - 1) + String.fromCharCode(96 + (((n - 1) % 26) + 1)));

/** Re-letter a list of siblings in the style its first label uses ("a)", "(i)", "1." …). */
function relabel(list: TNode[], depth: number) {
  if (list.length === 0) return;
  const sample = list.find((n) => n.label)?.label ?? (depth === 1 ? "a)" : depth === 2 ? "i." : "1.");
  const core = labelCore(sample);
  const open = sample.trim().startsWith("(") ? "(" : "";
  const close = sample.trim().endsWith(".") ? "." : ")";
  const upper = core !== core.toLowerCase();
  const style = /^\d+$/.test(core) ? "digit" : /^[ivx]+$/i.test(core) && (core.length > 1 || core.toLowerCase() === "i") ? "roman" : "letter";
  list.forEach((n, i) => {
    const raw = style === "digit" ? String(i + 1) : style === "roman" ? roman(i + 1) : letters(i + 1);
    n.label = `${open}${upper ? raw.toUpperCase() : raw}${close}`;
  });
}

function relabelAll(list: TNode[], depth: number) {
  for (const n of list) {
    relabel(n.children, depth + 1);
    relabelAll(n.children, depth + 1);
  }
}

/* ---------- Text out ---------- */

function serialize(tree: TNode[]): string {
  const lines = (n: TNode, depth: number): string[] => {
    const pad = "   ".repeat(depth);
    const [first, ...more] = n.text.split("\n");
    const head = depth === 0 ? first : `${pad}${n.label} ${first}`;
    return [head, ...more.map((m) => (depth === 0 ? m : `${pad}   ${m}`)), ...n.children.flatMap((c) => lines(c, depth + 1))];
  };
  return tree.map((c) => lines(c, 0).join("\n")).join("\n\n");
}

/** How a reference to this place is written after the change. */
function describe(tree: TNode[], a: Anchor): string | null {
  const pathOf = (node: TNode) => {
    const h = home(tree, node);
    if (!h) return null;
    const top = h.path[0] ?? node;
    const clause = tree.indexOf(top) + 1;
    const subs = [...h.path.slice(1), ...(h.path.length ? [node] : [])].map((n) => labelCore(n.label));
    return { clause, subs };
  };
  const words = (clause: number, subs: string[]) =>
    `Clause ${clause}${subs[0] ? `, sub-clause ${subs[0]}` : ""}${subs[1] ? `, sub-sub-clause ${subs.slice(1).join(".")}` : ""}`;
  if (a.kind === "node") {
    const p = pathOf(a.node);
    return p ? words(p.clause, p.subs) : null;
  }
  if (a.kind === "end" && a.parent === null) return `New clause ${tree.length + 1}`;
  if (a.kind === "end") {
    const p = pathOf(a.parent!);
    if (!p) return null;
    return p.subs.length === 0 ? `New sub-clause in clause ${p.clause}` : `New sub-sub-clause in ${words(p.clause, p.subs)}`;
  }
  const p = pathOf(a.node);
  if (!p) return null;
  if (p.subs.length === 0) return `New clause ${p.clause}`;
  const label = p.subs[p.subs.length - 1];
  const parent = p.subs.slice(0, -1);
  return parent.length === 0
    ? `New sub-clause ${label} in clause ${p.clause}`
    : `New sub-sub-clause ${label} in ${words(p.clause, parent)}`;
}

export const STRUCK_PREFIX = "Struck by an earlier amendment";

export type ApplyResult =
  | { ok: true; operative: string; moved: { id: string; clause: string }[] }
  | { ok: false; error: string };

/**
 * Apply `amendment` to the operative clauses. `open` are the other amendments still waiting on
 * this resolution; each comes back with its clause reference rewritten for the new text.
 */
export function applyAmendment(operative: string, amendment: Ref, open: (Ref & { id: string })[] = []): ApplyResult {
  const tree = parseTree(operative);
  const target = anchorFor(tree, amendment);
  if (!target) return { ok: false, error: `The site can’t find “${amendment.clause}” in the resolution. Set where the amendment goes first.` };
  const others = open.map((o) => ({ id: o.id, clause: o.clause, anchor: anchorFor(tree, o) }));

  if (target.kind === "node") {
    const h = home(tree, target.node)!;
    const depth = h.path.length;
    if (amendment.action === "STRIKE") {
      if (depth === 0 && tree.length === 1) return { ok: false, error: "A resolution needs at least one operative clause, so its only clause can’t be struck." };
      h.list.splice(h.list.indexOf(target.node), 1);
    } else if (amendment.action === "INSERT") {
      const next = insertWords(target.node.text, amendment.insertAfter ?? "", amendment.text);
      if (next === null) return { ok: false, error: `The words “${amendment.insertAfter}” aren’t in that clause any more.` };
      target.node.text = next;
    } else {
      const replacement = nodeFrom(amendment.text);
      target.node.text = replacement.text;
      // New wording that brings its own sub-clauses replaces the old ones too.
      if (replacement.children.length) target.node.children = replacement.children;
    }
  } else {
    const node = nodeFrom(amendment.text);
    const list = target.kind === "end" ? (target.parent ? target.parent.children : tree) : home(tree, target.node)!.list;
    const at = target.kind === "end" ? list.length : list.indexOf(target.node);
    list.splice(at, 0, node);
  }

  relabelAll(tree, 0);
  const moved = others
    .filter((o) => o.anchor)
    // An amendment whose clause was just struck has nothing left to point at.
    .map((o) => ({ id: o.id, before: o.clause, clause: describe(tree, o.anchor!) ?? `${STRUCK_PREFIX} (was ${o.clause})`.slice(0, 120) }))
    .filter((o): o is { id: string; before: string; clause: string } => !!o.clause && o.clause !== o.before)
    .map(({ id, clause }) => ({ id, clause }));
  return { ok: true, operative: serialize(tree), moved };
}
