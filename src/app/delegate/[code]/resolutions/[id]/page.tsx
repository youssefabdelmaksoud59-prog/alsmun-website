import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { resolutionRef } from "@/lib/codes";
import { ResolutionDocument } from "@/components/resolution-document";
import { AmendmentCard, toSuggestion } from "@/components/amendment-card";
import { OutcomeBadge, StatusBadge } from "@/components/ui";
import { PrintButton } from "@/components/print-button";
import { SuggestionFocus } from "@/components/suggestion-focus";
import { AutoRefresh } from "@/components/auto-refresh";
import { delegateBase } from "@/lib/settings";

export const dynamic = "force-dynamic";

async function load(id: string, code: string) {
  return db.resolution.findFirst({
    where: { id, status: "APPROVED", committee: { code: decodeURIComponent(code) } },
    include: {
      committee: true,
      delegation: true,
      amendments: {
        where: { status: "APPROVED", OR: [{ outcome: null }, { outcome: "PASSED" }] },
        orderBy: [{ chosen: "desc" }, { number: "asc" }],
        include: { committee: { select: { code: true } }, delegation: { select: { name: true } }, resolution: { select: { number: true } } },
      },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string; code: string }> }): Promise<Metadata> {
  const { id, code } = await params;
  const r = await load(id, code);
  return { title: r ? resolutionRef(r.committee.code, r.number) : "Resolution" };
}

export default async function ResolutionPage({ params, searchParams }: { params: Promise<{ id: string; code: string }>; searchParams: Promise<{ view?: string }> }) {
  const [{ id, code }, { view }] = await Promise.all([params, searchParams]);
  const clean = view === "clean";
  const r = await load(id, code);
  if (!r) notFound();
  const ref = resolutionRef(r.committee.code, r.number);
  const base = `${delegateBase(r.committee.code)}/resolutions/${r.id}`;
  const open = r.amendments.filter((a) => !a.outcome);
  const passed = r.amendments.filter((a) => a.outcome === "PASSED");
  const suggestions = clean ? undefined : open.map((a) => toSuggestion(a, r.committee.code));
  return (
    <div className="container-page max-w-4xl">
      <SuggestionFocus />
      <AutoRefresh seconds={20} />
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 pt-8">
        <Link href={`${delegateBase(r.committee.code)}/resolutions`} className="text-sm font-semibold text-navy-700 hover:underline">← All resolutions</Link>
        <div className="flex gap-2">
          <PrintButton />
          <Link href={`${delegateBase(r.committee.code)}/amendments/submit?resolution=${r.id}`} className="btn-gold btn-sm">Amend this resolution</Link>
        </div>
      </div>
      <div className="card card-pad">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <h1 className="font-mono text-lg font-bold">{ref}</h1>
          <span className="flex items-center gap-2">
            <OutcomeBadge outcome={r.outcome} />
            <StatusBadge status={r.status} chosen={r.chosen} />
          </span>
        </div>
        {open.length > 0 && (
          <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
            {clean ? (
              <span>Showing the resolution without the {open.length} amendment{open.length === 1 ? "" : "s"} still to be voted on.</span>
            ) : (
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>Approved amendments are shown as suggestions:</span>
                <span><ins className="rounded-sm bg-emerald-100 px-0.5 text-emerald-900 underline decoration-emerald-600">added words</ins></span>
                <span><del className="rounded-sm bg-red-100 px-0.5 text-red-800 decoration-red-600">struck words</del></span>
              </span>
            )}
            <Link href={clean ? base : `${base}?view=clean`} scroll={false} className="font-semibold text-navy-700 hover:underline">
              {clean ? "Show amendments" : "Hide amendments"}
            </Link>
          </div>
        )}
        <ResolutionDocument
          committeeName={r.committee.name}
          committeeCode={r.committee.code}
          topic={r.topic}
          submitter={r.delegation.name}
          coSubmitters={r.coSubmitters}
          preambulatory={r.preambulatory}
          operative={r.operative}
          suggestions={suggestions}
        />
      </div>
      <section className="no-print mt-8" aria-labelledby="am-h">
        <h2 id="am-h" className="mb-3 text-lg font-bold">Amendments to vote on ({open.length})</h2>
        {open.length === 0 ? (
          <p className="text-sm text-slate-500">No approved amendments waiting for a vote.</p>
        ) : (
          <div className="grid gap-4">{open.map((a) => <AmendmentCard key={a.id} a={a} href={clean ? `${base}#am-${a.id}` : `#am-${a.id}`} />)}</div>
        )}
      </section>
      {passed.length > 0 && (
        <section className="no-print mt-8" aria-labelledby="passed-h">
          <h2 id="passed-h" className="mb-1 text-lg font-bold">Passed amendments ({passed.length})</h2>
          <p className="mb-3 text-sm text-slate-500">These are now part of the resolution text above.</p>
          <div className="grid gap-4">{passed.map((a) => <AmendmentCard key={a.id} a={a} />)}</div>
        </section>
      )}
    </div>
  );
}
