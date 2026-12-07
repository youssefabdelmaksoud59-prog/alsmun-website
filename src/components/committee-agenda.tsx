import { agendaFor } from "@/lib/portal";

/** A committee's description and its topics (or cases / historical scenario), as set by the secretariat. */
export function CommitteeAgenda({ code, topics, className = "" }: { code: string; topics: string; className?: string }) {
  const { heading, items } = agendaFor(code, topics);
  if (items.length === 0) return null;
  return (
    <section className={className} aria-labelledby="agenda-h">
      <h2 id="agenda-h" className="mb-3 text-lg font-bold">{heading}</h2>
      <ol className="card divide-y divide-slate-100">
        {items.map((t, i) => (
          <li key={i} className="flex gap-4 px-4 py-3">
            {t.label ? (
              <div className="w-16 shrink-0 text-right text-sm font-bold text-navy-900">{t.label}</div>
            ) : (
              <div className="w-16 shrink-0 text-right text-sm font-bold text-gold-600" aria-hidden>▸</div>
            )}
            <div className="min-w-0 font-medium text-navy-950">{t.text}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
