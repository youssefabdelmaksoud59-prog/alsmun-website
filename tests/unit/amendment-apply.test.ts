import { describe, expect, it } from "vitest";
import { applyAmendment } from "@/lib/amendment-apply";
import { insertWords, placeSuggestions } from "@/lib/amendment-target";
import { operativeClauses, parseOperativeClause } from "@/lib/thimun";

const RESO = `Calls upon member states to act;

Urges all nations to:
a) fund shelters,
b) train police,
   i. on victim identification,
   ii. on referral;

Decides to remain seized of the matter.`;

const tree = (t: string) => operativeClauses(t).map(parseOperativeClause);
const ok = (r: ReturnType<typeof applyAmendment>) => {
  if (!r.ok) throw new Error(r.error);
  return r;
};

describe("insertWords", () => {
  it("inserts after the given words, or before the closing punctuation", () => {
    expect(insertWords("Calls upon member states to act;", "member states", "and regional bodies")).toBe("Calls upon member states and regional bodies to act;");
    expect(insertWords("Calls upon member states to act;", "", "within two years")).toBe("Calls upon member states to act within two years;");
    expect(insertWords("Urges states, as needed, to act", "states", "and NGOs")).toBe("Urges states and NGOs, as needed, to act");
    expect(insertWords("Calls upon member states to act;", "nowhere", "x")).toBeNull();
  });
});

describe("applyAmendment", () => {
  it("substitutes a sub-clause's wording", () => {
    const r = ok(applyAmendment(RESO, { action: "MODIFY", clause: "Clause 2, sub-clause b", text: "b) train and equip police," }));
    const t = tree(r.operative);
    expect(t[1].subs[1].text).toBe("train and equip police,");
    expect(t[1].subs[1].children.map((c) => c.text)).toEqual(["on victim identification,", "on referral;"]);
  });

  it("strikes a sub-clause and re-letters the rest", () => {
    const r = ok(applyAmendment(RESO, { action: "STRIKE", clause: "Clause 2, sub-clause a", text: "" }));
    const t = tree(r.operative);
    expect(t[1].subs.map((s) => [s.label, s.text])).toEqual([["a)", "train police,"]]);
    expect(t[1].subs[0].children.map((c) => c.label)).toEqual(["i.", "ii."]);
  });

  it("strikes a whole clause", () => {
    const r = ok(applyAmendment(RESO, { action: "STRIKE", clause: "Clause 1", text: "" }));
    expect(tree(r.operative).map((c) => c.text.split(" ")[0])).toEqual(["Urges", "Decides"]);
  });

  it("adds a clause and a sub-clause in place", () => {
    let r = ok(applyAmendment(RESO, { action: "ADD", clause: "New clause 3", text: "Requests a report;" }));
    expect(tree(r.operative).map((c) => c.text.split(" ")[0])).toEqual(["Calls", "Urges", "Requests", "Decides"]);
    r = ok(applyAmendment(RESO, { action: "ADD", clause: "New sub-clause a in clause 2", text: "a) build schools," }));
    expect(tree(r.operative)[1].subs.map((s) => `${s.label} ${s.text}`)).toEqual(["a) build schools,", "b) fund shelters,", "c) train police,"]);
    r = ok(applyAmendment(RESO, { action: "ADD", clause: "New sub-sub-clause in Clause 2, sub-clause b", text: "on aftercare;" }));
    expect(tree(r.operative)[1].subs[1].children.map((s) => `${s.label} ${s.text}`)).toEqual(["i. on victim identification,", "ii. on referral;", "iii. on aftercare;"]);
  });

  it("inserts words into a clause", () => {
    const r = ok(applyAmendment(RESO, { action: "INSERT", clause: "Clause 1", text: "and regional bodies", insertAfter: "member states" }));
    expect(tree(r.operative)[0].text).toBe("Calls upon member states and regional bodies to act;");
  });

  it("keeps other open amendments pointing at the clause they meant", () => {
    const open = [
      { id: "x", action: "MODIFY" as const, clause: "Clause 3", text: "Decides to stay seized." },
      { id: "y", action: "STRIKE" as const, clause: "Clause 2, sub-clause b", text: "" },
      { id: "z", action: "MODIFY" as const, clause: "Clause 1", text: "Calls upon all states;" },
    ];
    const r = ok(applyAmendment(RESO, { action: "STRIKE", clause: "Clause 1", text: "" }, open));
    expect(r.moved).toEqual([
      { id: "x", clause: "Clause 2" },
      { id: "y", clause: "Clause 1, sub-clause b" },
      { id: "z", clause: "Struck by an earlier amendment (was Clause 1)" },
    ]);
    const place = placeSuggestions(tree(r.operative), r.moved.map((m) => ({ id: m.id, reference: m.id, action: "MODIFY", clause: m.clause, text: "t", by: "x", chosen: false })));
    expect(place.unplaced.map((s) => s.id)).toEqual(["z"]);
  });

  it("refuses what it can't place", () => {
    expect(applyAmendment(RESO, { action: "MODIFY", clause: "Clause 9", text: "x" }).ok).toBe(false);
    expect(applyAmendment("Decides to act.", { action: "STRIKE", clause: "Clause 1", text: "" }).ok).toBe(false);
  });

  it("round-trips untouched text structure", () => {
    const r = ok(applyAmendment(RESO, { action: "INSERT", clause: "Clause 3", text: "actively", insertAfter: "remain" }));
    const before = tree(RESO), after = tree(r.operative);
    expect(after.length).toBe(before.length);
    expect(after[1]).toEqual(before[1]);
    expect(after[2].text).toBe("Decides to remain actively seized of the matter.");
  });
});
