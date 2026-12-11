"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  BatteryCharging,
  CalendarCheck2,
  CheckCircle2,
  FileCheck2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { formatJmd } from "@/lib/sizing-engine";
import { ProjectQuote } from "@/lib/store";

const MILESTONES: { key: ProjectQuote["status"]; label: string }[] = [
  { key: "provisional_estimate", label: "Provisional estimate" },
  { key: "site_visit_scheduled", label: "Site visit scheduled" },
  { key: "site_verified", label: "Roof & electrical verified" },
  { key: "final_quote_sent", label: "Final quote issued" },
  { key: "confirmed", label: "Approved & materials queued" },
];

function CustomerPortalContent() {
  const searchParams = useSearchParams();
  const initialRef = searchParams.get("ref") || "";
  const [quotes, setQuotes] = useState<ProjectQuote[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [lookupInput, setLookupInput] = useState(initialRef);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/quotes");
      const data = await res.json();
      const list: ProjectQuote[] = data.quotes || [];
      setQuotes(list);
      if (initialRef) {
        const match = list.find(
          (q) => q.referenceCode.toLowerCase() === initialRef.toLowerCase()
        );
        if (match) {
          setSelectedId(match.id);
          return;
        }
      }
      if (list[0]) setSelectedId(list[0].id);
    }
    void load();
  }, [initialRef]);

  const active = quotes.find((q) => q.id === selectedId) ?? quotes[0];

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const match = quotes.find(
      (q) =>
        q.referenceCode.toLowerCase() === lookupInput.trim().toLowerCase() ||
        q.customerEmail.toLowerCase() === lookupInput.trim().toLowerCase()
    );
    if (match) {
      setSelectedId(match.id);
      setMessage(null);
    } else {
      setMessage("No project matched that reference code or email.");
    }
  }

  const activeStepIndex = active
    ? MILESTONES.findIndex((m) => m.key === active.status)
    : 0;

  return (
    <div className="app-page">
      <div className="page-shell">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="eyebrow">SPAARK Customer Portal</span>
            <h1 className="section-title !text-4xl sm:!text-5xl">
              Track your quote, visit &amp; system.
            </h1>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Works directly in your browser—no app download required. Also synced to the Lyfelynk app under your Softbridge account.
            </p>
          </div>
          <form onSubmit={handleLookup} className="flex gap-2">
            <input
              className="input !min-h-10 !w-56 text-sm"
              placeholder="Ref e.g. SPK-2026-1001"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
            />
            <button type="submit" className="button-secondary !min-h-10 text-sm">
              Find
            </button>
          </form>
        </div>

        {message && (
          <p className="mt-4 text-sm font-semibold text-amber-800">{message}</p>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {quotes.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setSelectedId(q.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active?.id === q.id
                  ? "bg-[var(--primary-action)] text-white"
                  : "border border-[var(--border)] bg-white text-[var(--text-muted)]"
              }`}
            >
              {q.referenceCode} — {q.customerName}
            </button>
          ))}
        </div>

        {active && (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <section className="card p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#35625d]">
                      {active.referenceCode}
                    </span>
                    <h2 className="mt-1 text-2xl font-bold">{active.selectedPackage.label}</h2>
                    <p className="text-sm text-[var(--text-muted)]">
                      {active.customerName} • {active.roof.parish} • {active.electrical.buildingType}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-3xl font-bold">
                      {formatJmd(active.selectedPackage.totalJmd)}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {active.siteSurvey.technicalSignOff
                        ? "Technician-verified design"
                        : "Provisional — pending site visit"}
                    </p>
                  </div>
                </div>

                <ol className="mt-6 grid gap-2 sm:grid-cols-5">
                  {MILESTONES.map((step, idx) => {
                    const done = idx <= activeStepIndex;
                    return (
                      <li
                        key={step.key}
                        className={`rounded-2xl border p-3 text-xs ${
                          done
                            ? "border-[#8fb19e] bg-[#eef5ea] font-semibold text-[#173f3b]"
                            : "border-[var(--border)] bg-[#fafbf8] text-[var(--text-muted)]"
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2
                            size={14}
                            className={done ? "text-[var(--primary-action)]" : "opacity-30"}
                          />
                          <span className="font-mono">0{idx + 1}</span>
                        </div>
                        <p className="mt-1.5 leading-4">{step.label}</p>
                      </li>
                    );
                  })}
                </ol>

                <div className="mt-6 grid gap-3 border-t border-[var(--border)] pt-5 sm:grid-cols-3">
                  <div className="rounded-xl bg-[#f5f7f2] p-3.5">
                    <p className="text-xs text-[var(--text-muted)]">Inverter &amp; Solar</p>
                    <p className="mt-1 font-mono text-base font-bold">
                      {active.selectedPackage.inverterKw} kW / {active.selectedPackage.solarKw} kW
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#f5f7f2] p-3.5">
                    <p className="text-xs text-[var(--text-muted)]">Battery Backup</p>
                    <p className="mt-1 font-mono text-base font-bold">
                      {active.selectedPackage.batteryKwh} kWh (~{active.selectedPackage.estimatedBackupHours}h)
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#f5f7f2] p-3.5">
                    <p className="text-xs text-[var(--text-muted)]">Electrical Scope</p>
                    <p className="mt-1 text-sm font-bold">
                      {active.electrical.panelsCount} panel(s) • {active.electrical.mainBreakerAmps}A
                    </p>
                  </div>
                </div>
              </section>

              <section className="card p-6">
                <h3 className="flex items-center gap-2 text-lg font-bold">
                  <FileCheck2 size={19} className="text-[#35625d]" /> Equipment &amp; Material Breakdown
                </h3>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[var(--border)] text-xs uppercase text-[var(--text-muted)]">
                        <th className="py-2 pr-3">Item</th>
                        <th className="py-2 pr-3">Category</th>
                        <th className="py-2 pr-3 text-right">Qty</th>
                        <th className="py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {active.selectedPackage.items.map((item) => (
                        <tr key={item.sku} className="border-b border-black/5">
                          <td className="py-2.5 pr-3 font-medium">{item.name}</td>
                          <td className="py-2.5 pr-3 text-xs text-[var(--text-muted)]">
                            {item.category}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-mono">{item.quantity}</td>
                          <td className="py-2.5 text-right font-mono font-semibold">
                            {formatJmd(item.lineTotalJmd)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <div className="space-y-6">
              <section className="card p-6">
                <h3 className="flex items-center gap-2 text-base font-bold">
                  <CalendarCheck2 size={18} className="text-[#35625d]" /> Site Visit &amp; Lyfelynk Sync
                </h3>
                <p className="mt-3 text-sm">
                  <strong>Date:</strong> {active.siteSurvey.scheduledDate || "Not scheduled yet"}
                </p>
                <p className="mt-1 text-sm">
                  <strong>Window:</strong> {active.siteSurvey.scheduledWindow || "—"}
                </p>
                <p className="mt-1 text-sm">
                  <strong>Technician:</strong> {active.siteSurvey.technicianName || "Assigning..."}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Lyfelynk booking reference:{" "}
                  <span className="font-mono font-semibold">
                    {active.siteSurvey.lyfelynkBookingRef || "Pending"}
                  </span>
                </p>
              </section>

              <section className="card p-6">
                <h3 className="flex items-center gap-2 text-base font-bold">
                  <Activity size={18} className="text-[#35625d]" /> Predicted vs. Actual Output
                </h3>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#f5f7f2] p-3">
                    <p className="text-xs text-[var(--text-muted)]">Predicted yield</p>
                    <p className="mt-1 font-mono text-xl font-bold">
                      {active.predictedDailyKwh} kWh/d
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#f5f7f2] p-3">
                    <p className="text-xs text-[var(--text-muted)]">Measured output</p>
                    <p className="mt-1 font-mono text-xl font-bold text-[#2f5d54]">
                      {active.actualDailyKwh ? `${active.actualDailyKwh} kWh/d` : "Post-install"}
                    </p>
                  </div>
                </div>
                <p className="mt-3 flex items-start gap-2 text-xs text-[var(--text-muted)]">
                  <Sparkles size={14} className="mt-0.5 shrink-0 text-[#4c7b30]" />
                  <span>
                    SPAARK compares predicted and actual daily generation after commissioning to detect shading or inverter faults early and suggest battery upgrades at the right time.
                  </span>
                </p>
              </section>

              <section className="card p-6">
                <h3 className="flex items-center gap-2 text-base font-bold">
                  <ShieldCheck size={18} className="text-[#35625d]" /> Warranty &amp; Expansion
                </h3>
                <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]">
                  {active.warrantyStatus}
                </p>
                <div className="mt-4">
                  <Link href="/quote" className="button-secondary !min-h-10 w-full text-xs">
                    <BatteryCharging size={15} /> Plan a future battery / panel upgrade
                  </Link>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CustomerPortalPage() {
  return (
    <Suspense fallback={<div className="app-page page-shell text-sm">Loading portal...</div>}>
      <CustomerPortalContent />
    </Suspense>
  );
}
