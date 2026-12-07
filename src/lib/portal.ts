import { db } from "./db";
import { resolutionRef } from "./codes";
import type { PortalCommittee } from "@/components/portal/types";

export function topicList(topics: string) {
  return topics.split("\n").map((t) => t.trim()).filter(Boolean);
}

/** Lines starting with ▸ are notes (e.g. SCMA's "To be revealed at the conference"), not topics to submit on. */
const NOTE = /^▸\s*/;

/** How a committee's agenda is headed and numbered on its page: ICJ has cases, HSC a historical scenario. */
export function agendaFor(code: string, topics: string) {
  const lines = topicList(topics);
  const kind = code === "ICJ" ? "Case" : code === "HSC" ? "Historical Scenario" : "Topic";
  const numbered = lines.filter((l) => !NOTE.test(l)).length;
  const heading = kind === "Historical Scenario" ? kind : numbered === 1 ? kind : `${kind}s`;
  let n = 0;
  const items = lines.map((l) => {
    if (NOTE.test(l)) return { label: "", text: l.replace(NOTE, "") };
    n += 1;
    return { label: numbered > 1 ? `${kind} ${n}` : "", text: l };
  });
  return { heading, items };
}

export async function loadPortalCommittee(code: string): Promise<PortalCommittee | null> {
  const c = await db.committee.findUnique({
    where: { code: decodeURIComponent(code) },
    include: {
      delegations: { where: { selfAdded: false }, orderBy: { name: "asc" }, select: { id: true, name: true } },
      resolutions: {
        where: { status: "APPROVED" },
        orderBy: { number: "asc" },
        select: { id: true, number: true, topic: true, chosen: true, operative: true, delegation: { select: { name: true } } },
      },
    },
  });
  if (!c) return null;
  return {
    id: c.id,
    code: c.code,
    name: c.name,
    topics: topicList(c.topics).filter((t) => !NOTE.test(t)),
    delegations: c.delegations,
    resolutions: c.resolutions.map((r) => ({
      id: r.id,
      operative: r.operative,
      label: `${resolutionRef(c.code, r.number)} · ${r.delegation.name}${r.topic ? ` · ${r.topic}` : ""}${r.chosen ? " (on the floor)" : ""}`,
    })),
  };
}
