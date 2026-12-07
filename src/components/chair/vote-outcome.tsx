"use client";

import { useState, useTransition } from "react";
import { setOutcome } from "@/app/actions/chair";
import { trackBusy } from "@/components/busy";
import { useHydrated } from "@/components/use-hydrated";

type Outcome = "PASSED" | "FAILED" | null;

/** After voting procedure, the chair records whether the resolution passed. Delegates see it on the resolutions list. */
export function VoteOutcome({ id, outcome }: { id: string; outcome: Outcome }) {
  const [isPending, start] = useTransition();
  const hydrated = useHydrated();
  const pending = isPending || !hydrated;
  const [error, setError] = useState("");
  const run = (next: Outcome) =>
    start(async () => {
      setError("");
      const r = await trackBusy(() => setOutcome(id, next));
      if (!r.ok) setError(r.error);
    });
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="vote-outcome">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vote result</span>
      <button type="button" aria-pressed={outcome === "PASSED"} disabled={pending} onClick={() => run(outcome === "PASSED" ? null : "PASSED")}
        className={`btn btn-sm ${outcome === "PASSED" ? "bg-emerald-600 text-white hover:bg-emerald-700" : "border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50"}`}>
        Passed
      </button>
      <button type="button" aria-pressed={outcome === "FAILED"} disabled={pending} onClick={() => run(outcome === "FAILED" ? null : "FAILED")}
        className={`btn btn-sm ${outcome === "FAILED" ? "bg-red-600 text-white hover:bg-red-700" : "border border-red-300 bg-white text-red-700 hover:bg-red-50"}`}>
        Failed
      </button>
      <span className="text-xs text-slate-500">{outcome ? "Tap again to clear." : "Not voted on yet."}</span>
      {isPending && <span className="text-xs text-slate-500">Saving…</span>}
      {error && <p className="w-full text-sm font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}
