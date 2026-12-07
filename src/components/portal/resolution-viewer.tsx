"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ResolutionDocument } from "@/components/resolution-document";
import type { Suggestion } from "@/lib/amendment-target";
import { openingPhrase, operativeClauses, parseOperativeClause, preambulatoryClauses } from "@/lib/thimun";

type Doc = {
  id: string;
  reference: string;
  committeeName: string;
  committeeCode: string;
  topic: string;
  submitter: string;
  coSubmitters: string;
  preambulatory: string;
  operative: string;
  outcome: "PASSED" | "FAILED" | null;
  suggestions: Suggestion[];
};

const REFRESH_MS = 60_000;
const ACTION_WORD: Record<Suggestion["action"], string> = { ADD: "Add", MODIFY: "Substitute", STRIKE: "Strike", INSERT: "Insert" };
const ACTION_DOT: Record<Suggestion["action"], string> = { ADD: "bg-emerald-500", MODIFY: "bg-sky-500", STRIKE: "bg-red-500", INSERT: "bg-emerald-500" };

function Icon({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const I = {
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  refresh: "M21 12a9 9 0 01-15.5 6.2L3 16M3 12a9 9 0 0115.5-6.2L21 8M21 3v5h-5M3 21v-5h5",
  expand: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7",
  shrink: "M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7",
  close: "M6 6l12 12M18 6L6 18",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  page: "M14 3v5h5M7 3h7l5 5v13H7z",
};

const excerpt = (t: string, n = 70) => {
  const one = t.replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, n - 1)}…` : one;
};

/** "View document": opens the resolution as a page in a viewer, with approved amendments marked in the text. */
export function ResolutionViewer({ id, title, meta, pageHref }: { id: string; title: string; meta?: React.ReactNode; pageHref: string }) {
  const [open, setOpen] = useState(false);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [full, setFull] = useState(false);
  const [toc, setToc] = useState(false);
  const [active, setActive] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/resolutions/${encodeURIComponent(id)}`, { cache: "no-store" });
      if (!res.ok) throw new Error(res.status === 404 ? "This resolution is no longer available." : "Couldn’t load the document.");
      setDoc(await res.json());
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t load the document.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const close = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    setOpen(false);
    setFull(false);
    setToc(false);
    opener.current?.focus();
  }, []);

  // Load on open, then keep it fresh while it stays open.
  useEffect(() => {
    if (!open) return;
    void load();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    return () => clearInterval(t);
  }, [open, load]);

  // Lock the page behind the viewer and close on Escape.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) close();
    };
    const onFs = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    panel.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [open, close]);

  const toggleFull = () => {
    const next = !full;
    setFull(next);
    setToc(false);
    // Use the browser's own fullscreen where it is allowed; the viewer fills the window either way.
    if (next) void panel.current?.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  };

  const jump = (elementId: string) => {
    setActive(elementId);
    setToc(false);
    const root = scroller.current;
    const el = root?.querySelector<HTMLElement>(`#${CSS.escape(elementId)}`);
    if (!el) return;
    root?.querySelectorAll(".sugg-focus").forEach((x) => x.classList.remove("sugg-focus"));
    if (el.classList.contains("sugg")) {
      void el.offsetWidth;
      el.classList.add("sugg-focus");
    }
    el.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const outline = useMemo(() => {
    if (!doc) return null;
    const pre = preambulatoryClauses(doc.preambulatory);
    const ops = operativeClauses(doc.operative).map(parseOperativeClause);
    return {
      pre: pre.map((c, i) => ({ id: `pre-${i + 1}`, phrase: openingPhrase(c, "preambulatory") ?? excerpt(c, 30), text: excerpt(c) })),
      ops: ops.map((c, i) => ({ id: `op-${i + 1}`, n: i + 1, phrase: openingPhrase(c.text, "operative") ?? "", text: excerpt(c.text), subs: c.subs.length })),
    };
  }, [doc]);

  return (
    <>
      <button ref={opener} type="button" className="btn-primary btn-sm" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Icon d={I.eye} size={15} />
        View document
      </button>
      {open && (
        <div className={`fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 backdrop-blur-[2px] ${full ? "" : "p-2 sm:p-6"}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
          <div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={`${title}: document`}
            tabIndex={-1}
            data-testid="resolution-viewer"
            className={`flex flex-col overflow-hidden bg-white shadow-2xl outline-none ${full ? "h-full w-full" : "h-[92dvh] w-full max-w-5xl rounded-2xl"}`}
          >
            <header className="flex items-start gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
              {full && (
                <button type="button" className="btn-ghost btn-sm px-2 lg:hidden" onClick={() => setToc((v) => !v)} aria-expanded={toc} aria-label="Contents">
                  <Icon d={I.list} />
                </button>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs font-bold tracking-wide text-slate-500">{doc?.reference ?? ""}</p>
                <h2 className="truncate text-base font-semibold text-navy-950 sm:text-lg">{title}</h2>
                {meta && <div className="mt-1.5 flex flex-wrap gap-1.5">{meta}</div>}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button type="button" className="btn-outline btn-sm px-2" onClick={() => void load()} disabled={loading} aria-label="Refresh" title="Refresh">
                  <span className={loading ? "animate-spin" : ""}><Icon d={I.refresh} /></span>
                </button>
                <button type="button" className="btn-primary btn-sm" onClick={toggleFull} data-testid="viewer-fullscreen">
                  <Icon d={full ? I.shrink : I.expand} size={15} />
                  <span className="hidden sm:inline">{full ? "Exit fullscreen" : "Fullscreen"}</span>
                </button>
                <button type="button" className="btn-ghost btn-sm px-2" onClick={close} aria-label="Close">
                  <Icon d={I.close} size={18} />
                </button>
              </div>
            </header>

            <div className="relative flex min-h-0 flex-1">
              {full && outline && doc && (
                <aside
                  aria-label="Contents"
                  data-testid="viewer-sidebar"
                  className={`${toc ? "absolute inset-y-0 left-0 z-10 flex shadow-xl" : "hidden"} w-72 shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white lg:static lg:flex lg:shadow-none`}
                >
                  <nav className="space-y-5 p-4 text-sm">
                    <section>
                      <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Preambulatory clauses</h3>
                      <ul className="space-y-0.5">
                        {outline.pre.map((c) => (
                          <li key={c.id}>
                            <button type="button" onClick={() => jump(c.id)} title={c.text}
                              className={`w-full truncate rounded-md px-2 py-1 text-left italic hover:bg-slate-100 ${active === c.id ? "bg-navy-50 text-navy-800" : "text-slate-700"}`}>
                              {c.phrase}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                    <section>
                      <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Operative clauses</h3>
                      <ul className="space-y-0.5">
                        {outline.ops.map((c) => (
                          <li key={c.id}>
                            <button type="button" onClick={() => jump(c.id)} title={c.text}
                              className={`flex w-full items-baseline gap-2 rounded-md px-2 py-1 text-left hover:bg-slate-100 ${active === c.id ? "bg-navy-50 text-navy-800" : "text-slate-700"}`}>
                              <span className="w-5 shrink-0 font-semibold tabular-nums text-slate-500">{c.n}.</span>
                              <span className="min-w-0 truncate"><span className="underline underline-offset-2">{c.phrase}</span>{c.text.slice(c.phrase.length)}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                    <section>
                      <h3 className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">Amendments ({doc.suggestions.length})</h3>
                      {doc.suggestions.length === 0 ? (
                        <p className="px-2 text-xs text-slate-500">No approved amendments yet.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {doc.suggestions.map((s) => (
                            <li key={s.id}>
                              <button type="button" onClick={() => jump(`am-${s.id}`)} data-testid="viewer-amendment"
                                className={`w-full rounded-lg border px-2.5 py-2 text-left transition hover:border-navy-300 hover:bg-slate-50 ${active === `am-${s.id}` ? "border-gold-400 bg-gold-50" : "border-slate-200"}`}>
                                <span className="flex items-center gap-2 font-semibold text-navy-950">
                                  <span className={`h-2 w-2 shrink-0 rounded-full ${ACTION_DOT[s.action]}`} aria-hidden />
                                  Amendment by {s.by}
                                </span>
                                <span className="mt-0.5 block text-xs text-slate-500">
                                  {s.chosen ? "★ " : ""}{ACTION_WORD[s.action]} · {s.clause} · {s.reference}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </nav>
                </aside>
              )}

              <div ref={scroller} className="min-w-0 flex-1 overflow-y-auto bg-slate-200/70 px-2 py-4 sm:px-6 sm:py-8">
                {error && !doc ? (
                  <p className="mx-auto max-w-md rounded-lg bg-white p-6 text-center text-sm text-red-700">{error}</p>
                ) : !doc ? (
                  <div className="mx-auto aspect-[1/1.3] w-full max-w-[816px] animate-pulse rounded-sm bg-white shadow" aria-label="Loading document" />
                ) : (
                  <div className="mx-auto w-full max-w-[816px] rounded-sm bg-white px-5 py-8 shadow-md ring-1 ring-slate-300/60 sm:px-14 sm:py-16" data-testid="viewer-page">
                    <ResolutionDocument
                      committeeName={doc.committeeName}
                      committeeCode={doc.committeeCode}
                      topic={doc.topic}
                      submitter={doc.submitter}
                      coSubmitters={doc.coSubmitters}
                      preambulatory={doc.preambulatory}
                      operative={doc.operative}
                      reference={doc.reference}
                      suggestions={doc.suggestions}
                    />
                  </div>
                )}
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-2 text-xs text-slate-500 sm:px-5">
              <span>
                {error && doc ? <span className="text-red-600">{error} Showing the last copy. </span> : null}
                Updates every 60 seconds.
                {doc && doc.suggestions.length > 0 && (
                  <span className="ml-2 hidden sm:inline">
                    <ins className="rounded-sm bg-emerald-100 px-0.5 text-emerald-900 underline decoration-emerald-600">added</ins>{" "}
                    <del className="rounded-sm bg-red-100 px-0.5 text-red-800">struck</del>
                  </span>
                )}
              </span>
              <span className="flex items-center gap-3">
                {!full && (
                  <button type="button" className="inline-flex items-center gap-1 font-semibold text-navy-700 hover:underline" onClick={toggleFull}>
                    <Icon d={I.expand} size={13} /> Fullscreen with contents
                  </button>
                )}
                <Link href={pageHref} className="inline-flex items-center gap-1 font-semibold text-navy-700 hover:underline">
                  <Icon d={I.page} size={13} /> Open as a page
                </Link>
              </span>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}
