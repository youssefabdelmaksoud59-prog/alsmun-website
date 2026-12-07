import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { delegateBase, getCommitteeByCode } from "@/lib/settings";
import { resolutionRef } from "@/lib/codes";
import { EmptyState, OutcomeBadge, PageHeader } from "@/components/ui";
import { AutoRefresh } from "@/components/auto-refresh";
import { agendaFor } from "@/lib/portal";
import { formatDateTime } from "@/lib/time";
import { ResolutionViewer } from "@/components/portal/resolution-viewer";

export const metadata: Metadata = { title: "Resolutions" };
export const dynamic = "force-dynamic";

const ICON = {
  doc: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4",
  globe: "M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z",
  book: "M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5zM4 20.5A2.5 2.5 0 006.5 23H20v-5",
  people: "M16 19v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 10a3 3 0 100-6 3 3 0 000 6zM22 19v-1a4 4 0 00-3-3.9M16 4.1a3 3 0 010 5.8",
  pen: "M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
};

function Icon({ d, size = 14 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function Chip({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-slate-200 bg-white/80 px-2 py-0.5 text-xs font-medium text-slate-700">
      <Icon d={icon} size={13} />
      <span className="truncate">{children}</span>
    </span>
  );
}

/** Card colours follow the vote: green when passed, red when failed, gold while on the floor. */
const TONE = {
  PASSED: { card: "border-emerald-300 bg-emerald-50/50", tile: "bg-emerald-100 text-emerald-700" },
  FAILED: { card: "border-red-300 bg-red-50/40", tile: "bg-red-100 text-red-700" },
  FLOOR: { card: "border-gold-300 bg-gold-50/50", tile: "bg-gold-100 text-gold-700" },
  NONE: { card: "", tile: "bg-navy-50 text-navy-700" },
};

const countList = (s: string) => s.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).length;

export default async function ResolutionsPage({ params }: { params: Promise<{ code: string }> }) {
  const committee = await getCommitteeByCode((await params).code);
  if (!committee) notFound();
  const base = delegateBase(committee.code);
  const resolutions = await db.resolution.findMany({
    where: { status: "APPROVED", committeeId: committee.id },
    orderBy: [{ chosen: "desc" }, { createdAt: "desc" }],
    include: { delegation: { select: { name: true } }, _count: { select: { amendments: { where: { status: "APPROVED", outcome: null } } } } },
    take: 300,
  });
  const agenda = agendaFor(committee.code, committee.topics).items.filter((i) => i.label);
  const topicLabel = (topic: string) => agenda.find((a) => a.text.trim().toLowerCase() === topic.trim().toLowerCase())?.label;

  return (
    <div className="container-page">
      <AutoRefresh seconds={45} />
      <PageHeader
        eyebrow={committee.code}
        title="Resolutions"
        description="Resolutions your chairs have approved. Open one to read it in full, with its amendments marked in the text."
        actions={<Link href={`${base}/resolutions/submit`} className="btn-gold">Submit a resolution</Link>}
      />
      {resolutions.length === 0 ? (
        <EmptyState title="No approved resolutions yet">Approved resolutions will be listed here.</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {resolutions.map((r) => {
            const ref = resolutionRef(committee.code, r.number);
            const tone = TONE[r.outcome ?? (r.chosen ? "FLOOR" : "NONE")];
            const co = countList(r.coSubmitters);
            const label = topicLabel(r.topic);
            const href = `${base}/resolutions/${r.id}`;
            return (
              <li key={r.id}>
                <article className={`card flex h-full flex-col p-5 transition hover:shadow-lg ${tone.card}`} data-testid="resolution-card">
                  <div className="flex gap-4">
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone.tile}`}>
                      <Icon d={ICON.doc} size={22} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold tracking-wide text-slate-500">{ref}</span>
                        <OutcomeBadge outcome={r.outcome} />
                        {r.chosen && !r.outcome && <span className="badge-chosen">★ On the floor</span>}
                      </div>
                      <h2 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-navy-950">
                        <Link href={href} className="hover:text-navy-700 hover:underline">{r.topic || `Resolution by ${r.delegation.name}`}</Link>
                      </h2>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <Chip icon={ICON.globe}>{r.delegation.name}</Chip>
                        {label && <Chip icon={ICON.book}>{label}</Chip>}
                        <Chip icon={ICON.people}>{co === 0 ? "No co-submitters" : `${co} co-submitter${co === 1 ? "" : "s"}`}</Chip>
                        {r._count.amendments > 0 && <Chip icon={ICON.pen}>{r._count.amendments} amendment{r._count.amendments === 1 ? "" : "s"}</Chip>}
                      </div>
                      {co > 0 && <p className="mt-2 line-clamp-1 text-xs text-slate-500" title={r.coSubmitters}>With {r.coSubmitters.replace(/\s*\n\s*/g, ", ")}</p>}
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                        <Icon d={ICON.clock} size={13} />
                        Submitted {formatDateTime(r.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex-1" />
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-4">
                    <ResolutionViewer
                      id={r.id}
                      title={r.topic || `Resolution by ${r.delegation.name}`}
                      pageHref={href}
                      meta={
                        <>
                          <Chip icon={ICON.globe}>{r.delegation.name}</Chip>
                          {label && <Chip icon={ICON.book}>{label}</Chip>}
                          <OutcomeBadge outcome={r.outcome} />
                        </>
                      }
                    />
                    {!r.outcome && (
                      <Link href={`${base}/amendments/submit?resolution=${r.id}`} className="btn-ghost btn-sm">Amend</Link>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
