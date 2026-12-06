"use client";

// Counts server actions in flight on this page. Background refreshes wait while
// any are running, because refreshing the router mid-action can abort the action's request.
// Leaving or reloading the page mid-save would lose it too, so the browser asks first.
let inFlight = 0;
let guarded = false;

function warnIfSaving(e: BeforeUnloadEvent) {
  if (inFlight > 0) {
    e.preventDefault();
    e.returnValue = "";
  }
}

export async function trackBusy<T>(fn: () => Promise<T>): Promise<T> {
  if (!guarded && typeof window !== "undefined") {
    window.addEventListener("beforeunload", warnIfSaving);
    guarded = true;
  }
  inFlight++;
  try {
    return await fn();
  } finally {
    inFlight--;
  }
}

export function isBusy() {
  return inFlight > 0;
}
