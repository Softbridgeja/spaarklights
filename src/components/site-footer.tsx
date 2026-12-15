import Link from "next/link";
import { BrandMark } from "./brand-mark";

export function SiteFooter() {
  return (
    <footer className="bg-[var(--surface-strong)] py-12 text-white">
      <div className="page-shell grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <BrandMark inverse />
          <p className="mt-5 max-w-sm text-sm leading-6 text-white/60">
            Solar, electrical and air-conditioning systems designed for today and ready for what comes next.
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/40">Explore</p>
          <div className="mt-4 grid gap-3 text-sm">
            <Link href="/quote" className="text-white/75 no-underline hover:text-white">Build your system</Link>
            <Link href="/customer" className="text-white/75 no-underline hover:text-white">Customer portal</Link>
            <Link href="/sales" className="text-white/75 no-underline hover:text-white">Sales &amp; surveys</Link>
            <Link href="/purchasing" className="text-white/75 no-underline hover:text-white">Consolidated purchasing</Link>
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/40">SPAARK</p>
          <div className="mt-4 grid gap-3 text-sm text-white/75">
            <span>Kingston, Jamaica</span>
            <span>hello@spaarklights.com</span>
            <span>Provisional estimates require site verification.</span>
          </div>
        </div>
      </div>
      <div className="page-shell mt-10 border-t border-white/10 pt-6 text-xs text-white/40">
        © 2026 SPAARK Lights Electric. All rights reserved.
      </div>
    </footer>
  );
}
