"use client";

/** A quiet "Saving…" / "Saved" line, so chairs know when it is safe to leave the page. */
export function SavingStatus({ saving }: { saving: boolean }) {
  return (
    <span role="status" aria-live="polite" data-testid="saving-status" className={`text-xs font-medium ${saving ? "text-amber-700" : "text-emerald-700"}`}>
      {saving ? "Saving…" : "All changes saved"}
    </span>
  );
}
