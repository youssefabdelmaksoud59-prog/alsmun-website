"use client";

import { useEffect } from "react";

/**
 * Highlights the amendment named in the URL hash (#am-…). CSS :target alone misses it when the
 * page is reached by an in-app link, because client-side navigation doesn't update :target.
 */
export function SuggestionFocus() {
  useEffect(() => {
    let current: Element | null = null;
    const apply = () => {
      current?.classList.remove("sugg-focus");
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id.startsWith("am-")) return;
      const el = document.getElementById(id);
      if (!el) return;
      // Restart the flash if the same suggestion is picked again.
      el.classList.remove("sugg-focus");
      void (el as HTMLElement).offsetWidth;
      el.classList.add("sugg-focus");
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      current = el;
    };
    apply();
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href^='#am-']");
      if (a) setTimeout(apply, 0);
    };
    window.addEventListener("hashchange", apply);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("hashchange", apply);
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}
