"use client";

import { useState, useTransition } from "react";
import { setAmendmentClause } from "@/app/actions/chair";
import { trackBusy } from "@/components/busy";
import type { ClauseOption } from "@/lib/amendment-target";

/** Lets a chair point an amendment at the right clause of its resolution. */
export function PlacementPicker({ id, current, options, open: startOpen }: { id: string; current: string; options: ClauseOption[]; open: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const [value, setValue] = useState(options.some((o) => o.value === current) ? current : "");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <button type="button" className="text-xs font-semibold text-navy-700 hover:underline" onClick={() => setOpen(true)}>
        Change where it goes
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <label htmlFor={`place-${id}`} className="sr-only">Where this amendment goes</label>
      <select id={`place-${id}`} className="input py-1.5 text-sm sm:max-w-md" value={value} onChange={(e) => setValue(e.target.value)}>
        <option value="">Choose where it goes…</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn-outline btn-sm"
          disabled={pending || !value || value === current}
          onClick={() =>
            start(async () => {
              setError("");
              const r = await trackBusy(() => setAmendmentClause(id, value));
              if (!r.ok) setError(r.error);
            })
          }
        >
          {pending ? "Saving…" : "Save position"}
        </button>
        {!startOpen && <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button>}
      </div>
      {error && <p className="text-sm font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}
