"use client";

import { useState, useTransition } from "react";
import { setAmendmentOutcome } from "@/app/actions/chair";
import { trackBusy } from "@/components/busy";
import { useHydrated } from "@/components/use-hydrated";

/**
 * After the committee votes on an amendment: Passed writes it into the resolution for good,
 * Failed drops it from the resolution (and can be undone).
 */
export function AmendmentVote({ id, outcome, reference }: { id: string; outcome: "FAILED" | null; reference: string | null }) {
  const [isPending, start] = useTransition();
  const hydrated = useHydrated();
  const pending = isPending || !hydrated;
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const run = (next: "PASSED" | "FAILED" | null) =>
    start(async () => {
      setError("");
      const r = await trackBusy(() => setAmendmentOutcome(id, next));
      if (!r.ok) setError(r.error);
      setConfirming(false);
    });

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 p-3" data-testid="amendment-vote">
      {outcome === "FAILED" ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-700">Failed. It no longer shows in the resolution.</span>
          <button type="button" className="btn-ghost btn-sm" disabled={pending} onClick={() => run(null)}>Undo</button>
        </div>
      ) : confirming ? (
        <div className="space-y-2">
          <p className="text-sm text-slate-700">
            {reference
              ? <>This writes the amendment into <strong>{reference}</strong> for good. Clause numbers and sub-clause letters after it update, and so do other amendments that point at them.</>
              : "This records that the amendment passed."}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-success btn-sm" disabled={pending} onClick={() => run("PASSED")}>{reference ? `Yes, add it to ${reference}` : "Yes, it passed"}</button>
            <button type="button" className="btn-ghost btn-sm" disabled={pending} onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vote result</span>
          <button type="button" className="btn btn-sm border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50" disabled={pending} onClick={() => setConfirming(true)}>Passed…</button>
          <button type="button" className="btn btn-sm border border-red-300 bg-white text-red-700 hover:bg-red-50" disabled={pending} onClick={() => run("FAILED")}>Failed</button>
          <span className="text-xs text-slate-500">Passed adds it to the resolution text. Failed removes it.</span>
        </div>
      )}
      {isPending && <p className="text-xs text-slate-500">Saving…</p>}
      {error && <p className="text-sm font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}
