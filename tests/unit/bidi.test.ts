import { describe, expect, it } from "vitest";
import { visualRuns } from "@/lib/bidi";

describe("visualRuns", () => {
  it("keeps plain Latin text as one run", () => {
    expect(visualRuns("Côte d'Ivoire")).toEqual(["Côte d'Ivoire"]);
  });
  it("keeps a pure Arabic name as one run", () => {
    expect(visualRuns("جمهورية مصر العربية")).toEqual(["جمهورية مصر العربية"]);
  });
  it("splits Latin then Arabic, left to right", () => {
    expect(visualRuns("TEST مصر")).toEqual(["TEST ", "مصر"]);
  });
  it("draws runs right to left when the line starts in Arabic", () => {
    expect(visualRuns("مصر (Egypt)")).toEqual([" (Egypt)", "مصر"]);
  });
});
