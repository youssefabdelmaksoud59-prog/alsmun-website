import Link from "next/link";
import Image from "next/image";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const ROLES = [
  {
    href: "/delegate",
    title: "Delegate",
    body: "Pick your committee, then submit resolutions and amendments, see approved ones, your schedule and chair reports.",
    cta: "Choose your committee",
    icon: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
    gold: true,
  },
  {
    href: "/login/chair",
    title: "Chair",
    body: "Enter your chair code to review submissions, tally points, take attendance and report problems.",
    cta: "Enter chair code",
    icon: "M4 21V9l8-6 8 6v12M9 21v-6h6v6",
  },
  {
    href: "/login/secretariat",
    title: "Secretariat",
    body: "Enter the secretariat code to see strikes, missing equipment and every committee.",
    cta: "Enter secretariat code",
    icon: "M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z",
  },
];

export default async function Home() {
  const settings = await getSettings();
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-navy-950 via-navy-950 to-navy-900 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-[0.06]" aria-hidden style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "22px 22px" }} />
        <div className="pointer-events-none absolute left-1/2 top-0 h-[28rem] w-[44rem] -translate-x-1/2 rounded-full bg-sky-500/10 blur-3xl" aria-hidden />
        <div className="container-page relative flex flex-col items-center gap-6 pb-24 pt-10 text-center sm:pb-28 sm:pt-16">
          <Image src="/logo.png" alt={`${settings.conferenceName} crest`} width={160} height={160} priority className="h-28 w-28 rounded-full shadow-2xl shadow-black/40 ring-4 ring-gold-400/80 ring-offset-4 ring-offset-navy-950 sm:h-40 sm:w-40" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-sky-300">Model United Nations</p>
            <h1 className="mt-2 font-display text-5xl font-bold tracking-wide text-white sm:text-6xl">
              {settings.conferenceName.split(" ").map((w, i) => (
                <span key={i} className={i > 0 ? "text-gold-300" : ""}>{i > 0 ? " " : ""}{w}</span>
              ))}
            </h1>
            <div className="mx-auto mt-4 flex items-center justify-center gap-3" aria-hidden>
              <span className="h-px w-12 bg-gradient-to-r from-transparent to-gold-400" />
              <span className="h-1.5 w-1.5 rotate-45 bg-gold-400" />
              <span className="h-px w-12 bg-gradient-to-l from-transparent to-gold-400" />
            </div>
            {(settings.dates || settings.venue) && (
              <p className="mt-4 text-sm font-semibold uppercase tracking-[0.15em] text-gold-200">{[settings.dates, settings.venue].filter(Boolean).join(" · ")}</p>
            )}
            <p className="mt-6 text-lg font-medium text-slate-100 sm:text-xl">Are you a delegate, a chair or the secretariat?</p>
          </div>
        </div>
      </section>

      <section className="container-page relative -mt-16 sm:-mt-20" aria-label="Choose your role">
        <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
          {ROLES.map((r) => (
            <Link key={r.href} href={r.href} className={`card group grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1 p-5 transition hover:-translate-y-1 hover:shadow-xl sm:p-6 md:flex md:flex-col md:items-stretch ${r.gold ? "border-gold-400 ring-2 ring-gold-400" : "hover:border-navy-300"}`}>
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl md:mb-4 md:h-12 md:w-12 ${r.gold ? "bg-gold-400 text-navy-950" : "bg-navy-900 text-gold-300"}`} aria-hidden>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={r.icon} /></svg>
              </span>
              <span className="text-lg font-bold text-navy-950 md:text-xl">{r.title}</span>
              <span className="col-span-2 mt-2 text-sm text-slate-600 md:mt-1 md:flex-1">{r.body}</span>
              <span className={`col-span-2 mt-4 md:mt-5 ${r.gold ? "btn-gold" : "btn-primary"} w-full`}>{r.cta} →</span>
            </Link>
          ))}
        </div>
      </section>

      {settings.announcement && (
        <div className="container-page mt-8">
          <div className="flex items-start gap-3 rounded-xl border border-gold-200 bg-gold-50 px-4 py-3 text-sm text-navy-950">
            <span className="mt-0.5 inline-flex h-5 shrink-0 items-center rounded bg-gold-400 px-1.5 text-[11px] font-bold uppercase tracking-wide">Notice</span>
            <p className="whitespace-pre-line">{settings.announcement}</p>
          </div>
        </div>
      )}

      <p className="container-page mt-8 text-center text-sm text-slate-500">
        Submitted something? <Link href="/track" className="font-semibold text-navy-700 hover:underline">Check its status with your tracking code</Link>
        {" · "}
        <Link href="/resources" className="font-semibold text-navy-700 hover:underline">Rules, motions &amp; THIMUN guide</Link>
      </p>
    </>
  );
}
