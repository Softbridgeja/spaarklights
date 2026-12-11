"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  PhoneCall,
  Send,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { QuoteBuilder } from "@/components/quote-builder";
import { formatJmd } from "@/lib/sizing-engine";
import { ConfirmationPath, ProjectQuote } from "@/lib/store";

const STATUS_LABELS: Record<ProjectQuote["status"], string> = {
  provisional_estimate: "Provisional estimate",
  site_visit_scheduled: "Site visit scheduled",
  site_verified: "Site verified",
  final_quote_sent: "Final quote sent",
  confirmed: "Confirmed for procurement",
};

export default function SalesWorkspacePage() {
  const [tab, setTab] = useState<"queue" | "assisted">("queue");
  const [quotes, setQuotes] = useState<ProjectQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmPathById, setConfirmPathById] = useState<Record<string, ConfirmationPath>>({});
  const [confirmNoteById, setConfirmNoteById] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  async function loadQuotes() {
    const res = await fetch("/api/quotes");
    const data = await res.json();
    setQuotes(data.quotes || []);
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch("/api/quotes");
        const data = await res.json();
        if (!cancelled) {
          setQuotes(data.quotes || []);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function runAction(
    quote: ProjectQuote,
    action: "verify_site" | "send_final_quote" | "confirm_project"
  ) {
    setBusyId(quote.id);
    setFeedback(null);
    try {
      const confirmationPath = confirmPathById[quote.id] || "deposit_paid";
      const confirmationNote =
        confirmNoteById[quote.id] ||
        (confirmationPath === "deposit_paid"
          ? "50% deposit received and verified."
          : confirmationPath === "customer_po_credit"
            ? "Corporate PO received under approved credit terms."
            : "Authorized staff override for trusted client relationship.");

      const res = await fetch("/api/quotes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: quote.id,
          action,
          measuredRoofAreaSqFt: quote.roof.roofAreaSqFt + 20,
          actualShadePct: quote.roof.shadeLevel === "Clear" ? 3 : 11,
          panelBreakerNotes: `Verified ${quote.electrical.panelsCount} panel(s) (${quote.electrical.phaseType}, ${quote.electrical.mainBreakerAmps}A) on site.`,
          confirmationPath,
          confirmationNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || "Update failed.");
      } else {
        setFeedback(`Updated ${quote.referenceCode} → ${STATUS_LABELS[data.quote.status as ProjectQuote["status"]]}.`);
        await loadQuotes();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="app-page">
      <div className="page-shell">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="eyebrow">Internal team workspace</span>
            <h1 className="section-title !text-4xl sm:!text-5xl">
              Assisted sales &amp; site verification.
            </h1>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("queue")}
              className={tab === "queue" ? "button-primary !min-h-10 text-sm" : "button-secondary !min-h-10 text-sm"}
            >
              <ClipboardCheck size={16} /> Pipeline &amp; Surveys ({quotes.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("assisted")}
              className={tab === "assisted" ? "button-primary !min-h-10 text-sm" : "button-secondary !min-h-10 text-sm"}
            >
              <PhoneCall size={16} /> New Assisted Quote
            </button>
          </div>
        </div>

        {feedback && (
          <div className="mt-6 rounded-2xl border border-[#9bb9e8] bg-[#edf4ff] px-4 py-3 text-sm font-semibold text-[#174b9b]">
            {feedback}
          </div>
        )}

        {tab === "assisted" ? (
          <div className="mt-8">
            <QuoteBuilder
              assistedMode
              onSaved={(ref) => {
                setFeedback(`Saved assisted quote ${ref} and booked site visit.`);
                void loadQuotes();
              }}
            />
          </div>
        ) : (
          <div className="mt-8 grid gap-4">
            {loading ? (
              <div className="card p-8 text-sm text-[var(--text-muted)]">Loading pipeline...</div>
            ) : (
              quotes.map((quote) => (
                <article key={quote.id} className="card p-6">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#1e63d6]">
                          {quote.referenceCode}
                        </span>
                        <span className="rounded-full bg-[#e7f0ff] px-3 py-0.5 text-xs font-bold text-[#174b9b]">
                          {STATUS_LABELS[quote.status]}
                        </span>
                        <span className="rounded-full border border-[var(--border)] px-2.5 py-0.5 text-xs text-[var(--text-muted)]">
                          {quote.channel === "assisted_sales"
                            ? `Assisted (${quote.advisorName || "Sales"})`
                            : "Self-service"}
                        </span>
                      </div>
                      <h2 className="mt-2 text-xl font-bold">{quote.customerName}</h2>
                      <p className="text-sm text-[var(--text-muted)]">
                        {quote.roof.parish} • {quote.electrical.buildingType} ({quote.electrical.panelsCount} panel
                        {quote.electrical.panelsCount > 1 ? "s" : ""}) • {quote.selectedPackage.label} (
                        {quote.selectedPackage.inverterKw} kW / {quote.selectedPackage.batteryKwh} kWh)
                      </p>
                      {quote.siteSurvey.scheduledDate && (
                        <p className="mt-2 text-xs text-[#1e63d6]">
                          Site visit: {quote.siteSurvey.scheduledDate} ({quote.siteSurvey.scheduledWindow}) •
                          Lyfelynk Ref: <span className="font-mono font-bold">{quote.siteSurvey.lyfelynkBookingRef}</span>
                        </p>
                      )}
                      {quote.siteSurvey.technicalSignOff && (
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          Technician notes: {quote.siteSurvey.panelBreakerNotes}
                        </p>
                      )}
                    </div>

                    <div className="text-left lg:text-right">
                      <p className="font-mono text-2xl font-bold">
                        {formatJmd(quote.selectedPackage.totalJmd)}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        Global ID: <span className="font-mono">{quote.globalCustomerId}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-4">
                    {!quote.siteSurvey.technicalSignOff && (
                      <button
                        type="button"
                        disabled={busyId === quote.id}
                        onClick={() => runAction(quote, "verify_site")}
                        className="button-secondary !min-h-10 text-xs"
                      >
                        <Wrench size={15} /> Complete technician site verification
                      </button>
                    )}

                    {quote.status === "site_verified" && (
                      <button
                        type="button"
                        disabled={busyId === quote.id}
                        onClick={() => runAction(quote, "send_final_quote")}
                        className="button-primary !min-h-10 text-xs"
                      >
                        <Send size={15} /> Issue final verified quote
                      </button>
                    )}

                    {(quote.status === "site_verified" || quote.status === "final_quote_sent") && (
                      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#f4f6f0] p-2.5">
                        <select
                          aria-label="Confirmation path"
                          className="rounded-xl border border-[var(--border)] bg-white px-3 py-1.5 text-xs font-semibold"
                          value={confirmPathById[quote.id] || "deposit_paid"}
                          onChange={(e) =>
                            setConfirmPathById({
                              ...confirmPathById,
                              [quote.id]: e.target.value as ConfirmationPath,
                            })
                          }
                        >
                          <option value="deposit_paid">1. Deposit paid</option>
                          <option value="customer_po_credit">2. Customer PO (approved credit)</option>
                          <option value="staff_override">3. Authorized staff override</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Reference / approval note"
                          className="rounded-xl border border-[var(--border)] bg-white px-3 py-1.5 text-xs"
                          value={confirmNoteById[quote.id] || ""}
                          onChange={(e) =>
                            setConfirmNoteById({
                              ...confirmNoteById,
                              [quote.id]: e.target.value,
                            })
                          }
                        />
                        <button
                          type="button"
                          disabled={busyId === quote.id}
                          onClick={() => runAction(quote, "confirm_project")}
                          className="button-primary !min-h-9 !px-3.5 text-xs"
                        >
                          <ShieldCheck size={14} /> Confirm project
                        </button>
                      </div>
                    )}

                    {quote.status === "confirmed" && (
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#174b9b]">
                        <CheckCircle2 size={16} />
                        <span>
                          Confirmed via{" "}
                          {quote.confirmationPath === "deposit_paid"
                            ? "Deposit Paid"
                            : quote.confirmationPath === "customer_po_credit"
                              ? "Customer PO (Credit Terms)"
                              : "Authorized Staff Override"}
                          {quote.confirmationNote ? ` — ${quote.confirmationNote}` : ""}
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
