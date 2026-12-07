import { requireCommitteeAccess } from "@/lib/auth";
import { db } from "@/lib/db";
import { AmendmentCard, toSuggestion } from "@/components/amendment-card";
import { ResolutionDocument } from "@/components/resolution-document";
import { PlacementPicker } from "@/components/chair/placement-picker";
import { AmendmentVote } from "@/components/chair/amendment-vote";
import { clauseOptions, parseClauseTarget, placeSuggestions } from "@/lib/amendment-target";
import { operativeClauses, parseOperativeClause } from "@/lib/thimun";
import { resolutionRef } from "@/lib/codes";
import { ReviewActions } from "@/components/chair/review-actions";
import { StatusTabs, parseStatusTab, statusWhere } from "@/components/chair/status-tabs";
import { EmptyState } from "@/components/ui";
import { AutoRefresh } from "@/components/auto-refresh";
import { formatDateTime } from "@/lib/time";
import type { AmendmentAction, ReviewStatus } from "@prisma/client";

export default async function ChairAmendments({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ status?: string }> }) {
  const { committee } = await requireCommitteeAccess((await params).code);
  const tab = parseStatusTab((await searchParams).status);
  const where = { committeeId: committee.id };
  const [items, grouped, chosen] = await Promise.all([
    db.amendment.findMany({
      where: { ...where, ...statusWhere(tab) },
      orderBy: tab === "pending" ? { createdAt: "asc" } : { createdAt: "desc" },
      include: { committee: { select: { code: true } }, delegation: { select: { name: true } }, resolution: { select: { number: true, operative: true, topic: true, delegation: { select: { name: true } } } } },
    }),
    db.amendment.groupBy({ by: ["status"], where, _count: true }),
    db.amendment.count({ where: { ...where, chosen: true } }),
  ]);
  const count = (s: string) => grouped.find((g) => g.status === s)?._count ?? 0;
  const base = `/chair/${encodeURIComponent(committee.code)}/amendments`;
  return (
    <div>
      <AutoRefresh seconds={20} />
      <StatusTabs base={base} active={tab} counts={{ pending: count("PENDING"), approved: count("APPROVED"), chosen, rejected: count("REJECTED") }} />
      {items.length === 0 ? (
        <EmptyState title={tab === "pending" ? "Nothing to review" : "No amendments here"}>
          {tab === "pending" ? "New amendments from delegates will appear here automatically." : "Try another tab."}
        </EmptyState>
      ) : (
        <div className="grid gap-4">
          {items.map((a) => (
            <AmendmentCard key={a.id} a={a}>
              {a.rationale && <p className="text-sm text-slate-600"><span className="font-semibold text-navy-900">Delegate’s reason: </span>{a.rationale}</p>}
              <p className="text-xs text-slate-500">Submitted {formatDateTime(a.createdAt)}</p>
              {a.resolution && a.status !== "REJECTED" && !a.outcome && <Placement a={a} committee={committee} />}
              {a.status === "APPROVED" && a.outcome !== "PASSED" && (
                <AmendmentVote id={a.id} outcome={a.outcome} reference={a.resolution ? resolutionRef(committee.code, a.resolution.number) : null} />
              )}
              {a.outcome === "PASSED" ? (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900" data-testid="amendment-passed">
                  Passed{a.resolution ? ` and written into ${resolutionRef(committee.code, a.resolution.number)}` : ""}. {a.chosen ? "Its 3 points stay with the delegation." : ""}
                </p>
              ) : (
                <ReviewActions kind="amendment" id={a.id} status={a.status} chosen={a.chosen} note={a.chairNote} />
              )}
            </AmendmentCard>
          ))}
        </div>
      )}
    </div>
  );
}

/** Where an amendment will sit in its resolution once approved, with a way to correct it. */
function Placement({
  a,
  committee,
}: {
  a: {
    id: string;
    number: number;
    action: AmendmentAction;
    clause: string;
    text: string;
    insertAfter: string;
    chosen: boolean;
    status: ReviewStatus;
    delegation: { name: string };
    resolution: { number: number; operative: string; topic: string; delegation: { name: string } } | null;
  };
  committee: { code: string; name: string };
}) {
  if (!a.resolution) return null;
  const op = operativeClauses(a.resolution.operative).map(parseOperativeClause);
  const s = toSuggestion(a, committee.code);
  const placed = placeSuggestions(op, [s]).unplaced.length === 0;
  const ref = resolutionRef(committee.code, a.resolution.number);
  return (
    <div className={`space-y-2 rounded-xl border p-3 ${placed ? "border-slate-200 bg-slate-50/50" : "border-amber-300 bg-amber-50"}`} data-testid="amendment-placement">
      {placed ? (
        <>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {a.status === "APPROVED" ? `Shown in ${ref} as a suggestion` : `How it will show in ${ref} once approved`}
          </p>
          <ResolutionDocument committeeName={committee.name} topic={a.resolution.topic} submitter={a.resolution.delegation.name} preambulatory="" operative={a.resolution.operative} suggestions={[s]} onlyFor={s.id} />
        </>
      ) : (
        <p className="text-sm text-amber-900">
          {a.action === "INSERT" && a.insertAfter && clauseOptions(op, "INSERT").some((o) => parseSame(o.value, a.clause))
            ? <>The words “{a.insertAfter}” aren’t in {a.clause} of {ref}, so it will be listed under the resolution instead of in the text. Check the clause, or ask the delegate to resubmit with the right words:</>
            : <>The site can’t find “{a.clause}” in {ref}, so it will be listed under the resolution instead of in the text. Choose where it goes:</>}
        </p>
      )}
      <PlacementPicker id={a.id} current={a.clause} options={clauseOptions(op, a.action)} open={!placed} />
    </div>
  );
}

/** Whether two clause references point at the same place. */
function parseSame(a: string, b: string) {
  const x = parseClauseTarget(a), y = parseClauseTarget(b);
  return !!x && !!y && x.clause === y.clause && x.subs.join(".") === y.subs.join(".");
}
