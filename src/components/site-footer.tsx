import Link from "next/link";
import Image from "next/image";

export function SiteFooter({ name }: { name: string }) {
  return (
    <footer className="mt-16 bg-navy-950 text-slate-300">
      <div className="h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />
      <div className="container-page flex flex-col gap-5 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="" width={36} height={36} className="h-9 w-9 rounded-full ring-1 ring-gold-400/60" />
          <p>
            <span className="font-display font-semibold tracking-wider text-gold-300">{name}</span>
            <span className="block text-xs text-slate-400">Model United Nations</span>
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Footer">
          <Link href="/track" className="hover:text-white">Track a submission</Link>
          <Link href="/resources" className="hover:text-white">Resources</Link>
          <Link href="/delegate" className="hover:text-white">Delegate portal</Link>
        </nav>
      </div>
      <div className="container-page pb-4">
        {/* Deliberately quiet: the owner's way in. */}
        <Link href="/owner" className="text-[10px] text-navy-700 no-underline hover:text-slate-400" aria-label="Site owner">
          © {name}
        </Link>
      </div>
    </footer>
  );
}
