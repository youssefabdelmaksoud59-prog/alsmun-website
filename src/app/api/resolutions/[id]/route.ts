import { db } from "@/lib/db";
import { resolutionRef } from "@/lib/codes";
import { toSuggestion } from "@/components/amendment-card";

export const dynamic = "force-dynamic";

/** An approved resolution and its approved amendments, for the document viewer. Delegates see the same on the resolution page. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await db.resolution.findFirst({
    where: { id, status: "APPROVED" },
    include: {
      committee: { select: { code: true, name: true } },
      delegation: { select: { name: true } },
      amendments: { where: { status: "APPROVED", outcome: null }, orderBy: { number: "asc" }, include: { delegation: { select: { name: true } } } },
    },
  });
  if (!r) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(
    {
      id: r.id,
      reference: resolutionRef(r.committee.code, r.number),
      committeeName: r.committee.name,
      committeeCode: r.committee.code,
      topic: r.topic,
      submitter: r.delegation.name,
      coSubmitters: r.coSubmitters,
      preambulatory: r.preambulatory,
      operative: r.operative,
      outcome: r.outcome,
      suggestions: r.amendments.map((a) => toSuggestion(a, r.committee.code)),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
