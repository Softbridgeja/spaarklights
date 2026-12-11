"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { BrandMark } from "./brand-mark";

const nav = [
  { href: "/#solutions", label: "Solutions" },
  { href: "/quote", label: "Build your system" },
  { href: "/customer", label: "Customer portal" },
  { href: "/sales", label: "Sales & surveys" },
  { href: "/purchasing", label: "Purchasing" },
  { href: "/inbox", label: "Inbox" },
  { href: "/admin", label: "Admin" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-black/5 bg-[color:rgb(248_246_241/0.94)] backdrop-blur-xl">
      <div className="page-shell flex h-[72px] items-center justify-between">
        <Link href="/" className="shrink-0 no-underline">
          <BrandMark />
        </Link>
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-semibold text-[var(--text-muted)] no-underline transition-colors hover:text-[var(--text)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <Link href="/dashboard" className="button-secondary !min-h-10 !px-4 text-sm">
            Sign in
          </Link>
          <Link href="/quote" className="button-primary !min-h-10 !px-4 text-sm">
            Get an estimate
          </Link>
        </div>
        <button
          type="button"
          className="grid size-11 place-items-center rounded-full border border-[var(--border)] bg-white md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label="Toggle menu"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {open && (
        <nav className="page-shell grid gap-2 border-t border-[var(--border)] py-4 md:hidden" aria-label="Mobile navigation">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="rounded-xl px-3 py-3 font-semibold text-[var(--text)] no-underline hover:bg-white"
            >
              {item.label}
            </Link>
          ))}
          <Link href="/dashboard" className="button-primary mt-2">
            Sign in
          </Link>
        </nav>
      )}
    </header>
  );
}
