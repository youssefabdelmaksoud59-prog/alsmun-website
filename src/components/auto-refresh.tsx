"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { isBusy } from "./busy";

/** Which committee a page belongs to, from its address; null = the whole conference (secretariat). */
function committeeFromPath(pathname: string): string | null {
  const m = /^\/(?:delegate|chair)\/([^/]+)/.exec(pathname);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return m[1];
  }
}

function userIsBusy() {
  // Never reload while someone is typing or an action is saving, so nothing they are doing gets interrupted.
  const active = document.activeElement;
  const typing = active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement || active instanceof HTMLSelectElement;
  return isBusy() || typing;
}

/**
 * Keeps the page live without the reader refreshing. Every few seconds it asks the server for a
 * tiny fingerprint of the committee's data (shared through Vercel's CDN, so it costs almost nothing)
 * and reloads the page's data only when that fingerprint changes. Checks pause while the tab is
 * hidden and run straight away when the reader comes back.
 *
 * - `seconds`: how often to check for changes.
 * - `fullEvery`: reload anyway after this many seconds, for things that change with the clock alone
 *   (such as the schedule's "Now" marker).
 */
export function AutoRefresh({ seconds = 20, fullEvery = 300 }: { seconds?: number; fullEvery?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const committee = committeeFromPath(pathname);

  useEffect(() => {
    const url = committee === null ? "/api/live" : `/api/live?c=${encodeURIComponent(committee)}`;
    let known: string | null = null;
    let pending = false; // a change was seen but the reader was busy; reload once they are not
    let lastReload = Date.now();
    let lastCheck = 0;
    let checking = false;
    let stopped = false;
    let reloadTimer = 0;

    const reload = () => {
      if (userIsBusy()) {
        pending = true;
        return;
      }
      pending = false;
      lastReload = Date.now();
      router.refresh();
    };

    const check = async () => {
      if (checking || stopped) return;
      checking = true;
      lastCheck = Date.now();
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) return;
        const { v } = (await res.json()) as { v: string | null };
        if (!v || stopped) return;
        if (known !== null && v !== known) {
          // Spread reloads over a second or two so a whole committee does not hit the server at once.
          window.clearTimeout(reloadTimer);
          reloadTimer = window.setTimeout(reload, Math.random() * 1500);
        }
        known = v;
      } catch {
        // Offline or a blip: try again next time.
      } finally {
        checking = false;
      }
    };

    const tick = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (pending || now - lastReload >= fullEvery * 1000) reload();
      if (now - lastCheck >= seconds * 1000) void check();
    };

    void check();
    const id = window.setInterval(tick, 2000);
    const onVisibility = () => {
      if (document.visibilityState === "visible" && Date.now() - lastCheck > 3000) void check();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      window.clearInterval(id);
      window.clearTimeout(reloadTimer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [router, committee, seconds, fullEvery]);

  return null;
}
