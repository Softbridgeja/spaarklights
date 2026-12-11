"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  KeyRound,
  Link2,
  LogOut,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { SoftbridgeIdentity, UserRole } from "@/lib/sso";

interface LyfelynkEvent {
  id: string;
  eventType: string;
  receivedAt: string;
  summary: string;
}

interface TeamAccountSummary {
  id: string;
  globalUserId: string;
  fullName: string;
  email: string;
  role: string;
  status: "active" | "invited" | "deactivated";
  emailVerified: boolean;
  mailboxStatus: string;
}

export default function DashboardPage() {
  const [session, setSession] = useState<SoftbridgeIdentity | null>(null);
  const [roles, setRoles] = useState<SoftbridgeIdentity[]>([]);
  const [teamAccounts, setTeamAccounts] = useState<TeamAccountSummary[]>([]);
  const [events, setEvents] = useState<LyfelynkEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      const [ssoRes, quotesRes] = await Promise.all([
        fetch("/api/sso/session"),
        fetch("/api/quotes"),
      ]);
      const ssoData = await ssoRes.json();
      const quotesData = await quotesRes.json();
      if (!cancelled) {
        setSession(ssoData.session || null);
        setRoles(ssoData.availableRoles || []);
        setTeamAccounts(ssoData.teamAccounts || []);
        setEvents(quotesData.lyfelynkEvents || []);
      }
    }
    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  async function signInAs(payload: { role?: UserRole; memberId?: string }) {
    setBusy(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/sso/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Sign-in blocked.");
        return;
      }
      setSession(data.session || null);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/sso/session", { method: "DELETE" });
      setSession(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-page">
      <div className="page-shell">
        <span className="eyebrow">Softbridge Account SSO</span>
        <h1 className="section-title !text-4xl sm:!text-5xl">
          One sign-in across SPAARK, Lyfelynk &amp; Softbooks.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
          Choose a role below to test the shared Softbridge identity session, global customer ID linking, and role-specific SPAARK workspaces.
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="card p-6 sm:p-7">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <KeyRound size={18} className="text-[#1e63d6]" /> Active Softbridge Identity
              </h2>
              {session && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={signOut}
                  className="button-secondary !min-h-9 !px-3 text-xs"
                >
                  <LogOut size={14} /> Sign out
                </button>
              )}
            </div>

            {session ? (
              <div className="mt-4 rounded-2xl border border-[#9bb9e8] bg-[#edf4ff] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-lg font-bold">{session.fullName}</p>
                    <p className="text-xs text-[#2b4a78]">{session.email}</p>
                  </div>
                  <span className="rounded-full bg-[var(--primary-action)] px-3 py-1 text-xs font-bold uppercase text-white">
                    {session.role}
                  </span>
                </div>
                <p className="mt-3 text-xs">
                  Global Customer ID:{" "}
                  <span className="font-mono font-bold">{session.globalCustomerId}</span> ·{" "}
                  <span className="font-semibold">
                    {session.emailVerified ? "Email Verified" : "Verification Pending"}
                  </span>
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-white px-2.5 py-1 font-semibold">
                    SPAARK: {session.linkedApps.spaark ? "Linked" : "Not linked"}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-1 font-semibold">
                    Lyfelynk: {session.linkedApps.lyfelynk ? "Linked" : "Not linked"}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-1 font-semibold">
                    Softbooks: {session.linkedApps.softbooks ? "Linked" : "Phase 2"}
                  </span>
                </div>
                <p className="mt-3 font-mono text-[11px] text-[#2b4a78]">
                  Scopes: {session.consentScopes.join(" ")}
                </p>
              </div>
            ) : (
              <p className="mt-4 rounded-2xl border border-dashed border-[var(--border)] p-4 text-sm text-[var(--text-muted)]">
                Not signed in yet. Select any role below to issue a signed Softbridge SSO cookie.
              </p>
            )}

            {authError && (
              <p className="mt-4 rounded-xl border border-[#e4b4b4] bg-[#fdecec] px-3.5 py-2.5 text-xs font-semibold text-[#9e2626]">
                {authError}
              </p>
            )}

            <h3 className="mt-6 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              SPAARK Team Accounts (Managed in Admin Portal)
            </h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {teamAccounts.map((acct) => (
                <button
                  key={acct.id}
                  type="button"
                  disabled={busy}
                  onClick={() => signInAs({ memberId: acct.id })}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-xs transition ${
                    session?.globalCustomerId === acct.globalUserId
                      ? "border-[var(--primary-action)] bg-[#f0f6ff] font-bold"
                      : "border-[var(--border)] bg-white hover:border-[#9bb9e8]"
                  }`}
                >
                  <div>
                    <p className="font-semibold text-[var(--text)]">
                      {acct.fullName}{" "}
                      {acct.status === "deactivated" && (
                        <span className="ml-1 text-[10px] uppercase text-[#a32020]">(Revoked)</span>
                      )}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">{acct.email}</p>
                  </div>
                  <UserCheck size={16} className="shrink-0 text-[#1e63d6]" />
                </button>
              ))}
            </div>

            <h3 className="mt-6 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Switch Demo Role
            </h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {roles.map((r) => (
                <button
                  key={r.role}
                  type="button"
                  disabled={busy}
                  onClick={() => signInAs({ role: r.role })}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-xs transition ${
                    session?.role === r.role
                      ? "border-[var(--primary-action)] bg-[#f0f6ff] font-bold"
                      : "border-[var(--border)] bg-white hover:border-[#9bb9e8]"
                  }`}
                >
                  <div>
                    <p className="font-semibold text-[var(--text)]">{r.fullName}</p>
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      {r.globalCustomerId}
                    </p>
                  </div>
                  <UserCheck size={16} className="shrink-0 text-[#1e63d6]" />
                </button>
              ))}
            </div>
          </section>

          <div className="space-y-6">
            <section className="card p-6">
              <h2 className="text-lg font-bold">Workspaces</h2>
              <div className="mt-4 grid gap-2.5">
                {[
                  { href: "/quote", title: "Self-Service Estimator", desc: "Dynamic appliance, roof & multi-panel quoting" },
                  { href: "/customer", title: "Customer Portal", desc: "Track visits, approvals, warranties & output" },
                  { href: "/sales", title: "Sales & Site Survey Desk", desc: "Assisted phone quotes, tech sign-off & 3-path confirm" },
                  { href: "/purchasing", title: "Consolidated Purchasing", desc: "Roll up confirmed jobs into per-supplier POs" },
                  { href: "/inbox", title: "Built-In Staff Inbox", desc: "Receive, assign & reply to customer emails linked to quotes" },
                  { href: "/admin", title: "Admin Portal & Permissions", desc: "Provision @spaarklights.com staff mailboxes, roles & audit log" },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[#f8f9fc] px-4 py-3 no-underline transition hover:border-[var(--primary-action)]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[var(--text)]">{link.title}</p>
                      <p className="text-xs text-[var(--text-muted)]">{link.desc}</p>
                    </div>
                    <ArrowRight size={16} className="text-[#1e63d6]" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="card p-6">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <Link2 size={17} className="text-[#1e63d6]" /> OIDC &amp; Lyfelynk Sync Status
              </h2>
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                Discovery endpoint:{" "}
                <a
                  href="/api/sso/openid-configuration"
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono font-semibold text-[#1e63d6] underline"
                >
                  /api/sso/openid-configuration
                </a>
              </p>
              <div className="mt-4 space-y-2">
                {events.slice(0, 4).map((evt) => (
                  <div
                    key={evt.id}
                    className="rounded-xl border border-[var(--border)] bg-[#f8f9fc] p-3 text-xs"
                  >
                    <p className="flex items-center gap-1.5 font-mono font-bold text-[#1e63d6]">
                      <ShieldCheck size={13} /> {evt.eventType}
                    </p>
                    <p className="mt-1 text-[var(--text-muted)]">{evt.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
