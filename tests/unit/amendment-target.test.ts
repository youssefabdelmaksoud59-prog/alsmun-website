import { describe, expect, it } from "vitest";
import { clauseOptions, diffWords, parseClauseTarget, placeSuggestions, suggestionClause, type Suggestion } from "@/lib/amendment-target";
import { operativeClauses, parseOperativeClause } from "@/lib/thimun";

const t = (s: string) => {
  const r = parseClauseTarget(s);
  return r && { clause: r.clause, subs: r.subs, appendChild: r.appendChild, after: r.after };
};

describe("parseClauseTarget", () => {
  it("reads common ways of naming a clause", () => {
    expect(t("Clause 3")).toEqual({ clause: 3, subs: [], appendChild: false, after: false });
    expect(t("Clause 1, sub-clause b")).toMatchObject({ clause: 1, subs: ["b"] });
    expect(t("operative clause 2 sub clause (c)")).toMatchObject({ clause: 2, subs: ["c"] });
    expect(t("3(b)(ii)")).toMatchObject({ clause: 3, subs: ["b", "ii"] });
    expect(t("3.b")).toMatchObject({ clause: 3, subs: ["b"] });
    expect(t("Clause 3b")).toMatchObject({ clause: 3, subs: ["b"] });
    expect(t("OC 4")).toMatchObject({ clause: 4, subs: [] });
    expect(t("Clause 2, sub-clause a, sub-sub-clause ii")).toMatchObject({ clause: 2, subs: ["a", "ii"] });
    expect(t("sub-clause b of clause 5")).toMatchObject({ clause: 5, subs: ["b"] });
  });
  it("reads additions", () => {
    expect(t("New sub-clause c in clause 3")).toMatchObject({ clause: 3, subs: ["c"], appendChild: false });
    expect(t("New sub-clause in clause 3")).toMatchObject({ clause: 3, subs: [], appendChild: true });
    expect(t("Add a new clause after clause 2")).toMatchObject({ clause: 2, after: true });
    expect(t("New sub-sub-clause in Clause 1, sub-clause a")).toMatchObject({ clause: 1, subs: ["a"], appendChild: true });
  });
  it("gives up on what it can't place", () => {
    expect(t("Preambulatory clause 2")).toBeNull();
    expect(t("the last one")).toBeNull();
  });
});

const RESO = `Calls upon member states to act;

Urges all nations to:
a) fund shelters,
b) train police,
   i. on victim identification,
   ii. on referral;

Decides to remain seized of the matter.`;
const op = operativeClauses(RESO).map(parseOperativeClause);
const s = (id: string, action: Suggestion["action"], clause: string, text = ""): Suggestion => ({ id, reference: `AM/${id}`, action, clause, text, by: "France", chosen: false });

describe("placeSuggestions", () => {
  it("puts edits on the right node and additions in order", () => {
    const p = placeSuggestions(op, [
      s("1", "MODIFY", "Clause 2, sub-clause b", "train and equip police,"),
      s("2", "STRIKE", "Clause 1"),
      s("3", "ADD", "New sub-clause c in clause 2", "c) open hotlines,"),
      s("4", "ADD", "New clause 4", "Requests a report."),
      s("5", "ADD", "New sub-clause a in clause 2", "build schools,"),
      s("6", "MODIFY", "Clause 2, sub-clause b, sub-sub-clause ii", "on referral and care;"),
      s("7", "MODIFY", "Clause 9", "x"),
      s("8", "ADD", "New clause 2", "Welcomes cooperation;"),
      s("9", "ADD", "New sub-sub-clause in Clause 2, sub-clause b", "on aftercare;"),
    ]);
    expect(p.edits.get("1.1")?.map((x) => x.id)).toEqual(["1"]);
    expect(p.edits.get("0")?.map((x) => x.id)).toEqual(["2"]);
    expect(p.edits.get("1.1.1")?.map((x) => x.id)).toEqual(["6"]);
    expect(p.end.get("1")?.map((x) => x.id)).toEqual(["3"]);
    expect(p.labels.get("3")).toBe("c)");
    expect(p.end.get("")?.map((x) => x.id)).toEqual(["4"]);
    expect(p.before.get("1.0")?.map((x) => x.id)).toEqual(["5"]);
    expect(p.before.get("1")?.map((x) => x.id)).toEqual(["8"]);
    expect(p.end.get("1.1")?.map((x) => x.id)).toEqual(["9"]);
    expect(p.labels.get("9")).toBe("iii.");
    expect(p.unplaced.map((x) => x.id)).toEqual(["7"]);
    expect(suggestionClause(p, "6")).toBe(1);
    expect(suggestionClause(p, "4")).toBe("end");
    expect(suggestionClause(p, "7")).toBeNull();
  });

  it("every offered option is placed where it says", () => {
    for (const action of ["MODIFY", "STRIKE", "ADD"] as const) {
      const opts = clauseOptions(op, action);
      expect(opts.length).toBeGreaterThan(3);
      const p = placeSuggestions(op, opts.map((o, i) => s(String(i), action, o.value, "text")));
      expect(p.unplaced).toEqual([]);
    }
  });
});

describe("diffWords", () => {
  it("folds a lone common word into the change around it", () => {
    expect(diffWords("train police and prosecutors,", "train and equip police, prosecutors and judges,")).toEqual([
      { kind: "same", text: "train " },
      { kind: "del", text: "police and prosecutors," },
      { kind: "ins", text: "and equip police, prosecutors and judges," },
    ]);
  });
  it("marks only the changed words", () => {
    const d = diffWords("train police,", "train and equip police,");
    expect(d).toEqual([
      { kind: "same", text: "train " },
      { kind: "ins", text: "and equip " },
      { kind: "same", text: "police," },
    ]);
    expect(diffWords("train police and prosecutors,", "train police and judges,")).toEqual([
      { kind: "same", text: "train police and " },
      { kind: "del", text: "prosecutors," },
      { kind: "ins", text: "judges," },
    ]);
  });
});
