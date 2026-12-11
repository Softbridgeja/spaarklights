"use client";

import { useEffect, useState } from "react";
import {
  Boxes,
  CheckSquare,
  Layers,
  PackageCheck,
  ShoppingCart,
  Store,
} from "lucide-react";
import { CATALOG_ITEMS, formatJmd, SupplierOffer } from "@/lib/sizing-engine";
import { ConsolidatedPurchaseOrder, ProjectQuote } from "@/lib/store";

interface ConsolidatedLineView {
  sku: string;
  name: string;
  category: string;
  fulfillment: "stock" | "special_order";
  totalRequired: number;
  stockOnHand: number;
  reservedQty: number;
  alreadyOrderedQty: number;
  stockToReserve: number;
  quantityToBuy: number;
  selectedSupplierId: string;
  selectedSupplierName: string;
  unitCostJmd: number;
  discountPct: number;
  leadTimeDays: number;
  warrantyYears: number;
  lineTotalJmd: number;
  offers: SupplierOffer[];
  projectAllocations: {
    quoteId: string;
    referenceCode: string;
    customerName: string;
    quantity: number;
  }[];
}

export default function PurchasingWorkspacePage() {
  const [view, setView] = useState<"consolidate" | "suppliers">("consolidate");
  const [quotes, setQuotes] = useState<ProjectQuote[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<ConsolidatedPurchaseOrder[]>([]);
  const [selectedQuoteIds, setSelectedQuoteIds] = useState<string[]>([]);
  const [lines, setLines] = useState<ConsolidatedLineView[]>([]);
  const [supplierOverrides, setSupplierOverrides] = useState<Record<string, string>>({});
  const [quantityOverrides, setQuantityOverrides] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  async function reloadData() {
    const res = await fetch("/api/quotes");
    const data = await res.json();
    const confirmed: ProjectQuote[] = (data.quotes || []).filter(
      (q: ProjectQuote) => q.status === "confirmed"
    );
    setQuotes(confirmed);
    setPurchaseOrders(data.purchaseOrders || []);
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const res = await fetch("/api/quotes");
      const data = await res.json();
      const confirmed: ProjectQuote[] = (data.quotes || []).filter(
        (q: ProjectQuote) => q.status === "confirmed"
      );
      if (!cancelled) {
        setQuotes(confirmed);
        setPurchaseOrders(data.purchaseOrders || []);
        setSelectedQuoteIds(confirmed.map((q) => q.id));
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  function toggleProject(id: string) {
    setSelectedQuoteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function runConsolidation(createOrders = false, nextSuppliers = supplierOverrides, nextQty = quantityOverrides) {
    if (selectedQuoteIds.length === 0) {
      setBanner("Select at least one confirmed project first.");
      return;
    }
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/purchasing/consolidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quoteIds: selectedQuoteIds,
          supplierOverrides: nextSuppliers,
          quantityOverrides: nextQty,
          createOrders,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner(data.error || "Consolidation failed.");
        return;
      }
      setLines(data.lines || []);
      if (createOrders && data.createdOrders) {
        setBanner(
          `Generated ${data.createdOrders.length} supplier purchase order(s): ${data.createdOrders
            .map((po: ConsolidatedPurchaseOrder) => `${po.poNumber} (${po.supplierName})`)
            .join(", ")}.`
        );
        await reloadData();
      }
    } finally {
      setBusy(false);
    }
  }

  const totalOrderSpend = lines.reduce((sum, l) => sum + l.lineTotalJmd, 0);

  return (
    <div className="app-page">
      <div className="page-shell">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="eyebrow">Procurement &amp; supplier portal</span>
            <h1 className="section-title !text-4xl sm:!text-5xl">
              Consolidated purchasing.
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)]">
              Select confirmed projects, consolidate material demand across categories, reserve stocked items immediately, compare supplier offers, and issue one PO per supplier while keeping every unit allocated to its customer job.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setView("consolidate")}
              className={view === "consolidate" ? "button-primary !min-h-10 text-sm" : "button-secondary !min-h-10 text-sm"}
            >
              <Layers size={16} /> Consolidate Projects
            </button>
            <button
              type="button"
              onClick={() => setView("suppliers")}
              className={view === "suppliers" ? "button-primary !min-h-10 text-sm" : "button-secondary !min-h-10 text-sm"}
            >
              <Store size={16} /> Supplier Catalog
            </button>
          </div>
        </div>

        {banner && (
          <div className="mt-6 rounded-2xl border border-[#9bb9e8] bg-[#edf4ff] px-4 py-3 text-sm font-semibold text-[#174b9b]">
            {banner}
          </div>
        )}

        {view === "consolidate" ? (
          <div className="mt-8 space-y-6">
            <section className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">1. Select confirmed projects</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Only projects confirmed via Deposit Paid, Customer PO (Credit Terms), or Authorized Staff Override appear here.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy || selectedQuoteIds.length === 0}
                  onClick={() => runConsolidation(false)}
                  className="button-primary !min-h-10 text-sm"
                >
                  <CheckSquare size={16} /> Consolidate {selectedQuoteIds.length} Selected Project(s)
                </button>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {quotes.map((quote) => {
                  const checked = selectedQuoteIds.includes(quote.id);
                  return (
                    <label
                      key={quote.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                        checked
                          ? "border-[var(--primary-action)] bg-[#f0f6ff]"
                          : "border-[var(--border)] bg-white"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={checked}
                        onChange={() => toggleProject(quote.id)}
                      />
                      <div className="min-w-0 text-xs">
                        <p className="font-mono font-bold text-[#1e63d6]">{quote.referenceCode}</p>
                        <p className="mt-0.5 text-sm font-bold text-[var(--text)]">
                          {quote.customerName}
                        </p>
                        <p className="mt-0.5 text-[var(--text-muted)]">
                          {quote.selectedPackage.inverterKw} kW • {quote.selectedPackage.panelCount} panels •{" "}
                          {quote.selectedPackage.batteryKwh} kWh
                        </p>
                        <p className="mt-1 font-semibold text-[#174b9b]">
                          {quote.confirmationPath === "deposit_paid"
                            ? "Deposit Paid"
                            : quote.confirmationPath === "customer_po_credit"
                              ? "Customer PO (Credit)"
                              : "Staff Override"}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>

            {lines.length > 0 && (
              <section className="card p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-bold">
                      2. Consolidated materials by category &amp; supplier
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      Adjust supplier or order quantity below; volume discounts apply automatically when thresholds are reached.
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-[var(--text-muted)]">Consolidated PO spend</p>
                      <p className="font-mono text-xl font-bold">{formatJmd(totalOrderSpend)}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runConsolidation(true)}
                      className="button-primary !min-h-10 text-sm"
                    >
                      <ShoppingCart size={16} /> Generate Supplier POs
                    </button>
                  </div>
                </div>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] uppercase text-[var(--text-muted)]">
                        <th className="py-2 pr-3">Material &amp; Allocations</th>
                        <th className="py-2 pr-2">Type</th>
                        <th className="py-2 pr-2 text-right">Req</th>
                        <th className="py-2 pr-2 text-right">Stock</th>
                        <th className="py-2 pr-2 text-right">Resv</th>
                        <th className="py-2 pr-2 text-right">Ord</th>
                        <th className="py-2 pr-2 text-right">To Buy</th>
                        <th className="py-2 pr-3">Supplier (Price / Lead / Warranty)</th>
                        <th className="py-2 text-right">Line Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line) => (
                        <tr key={line.sku} className="border-b border-black/5 align-top">
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-[var(--text)]">{line.name}</p>
                            <p className="text-[11px] text-[var(--text-muted)]">{line.category}</p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {line.projectAllocations.map((alloc) => (
                                <span
                                  key={`${line.sku}-${alloc.quoteId}`}
                                  className="rounded-md bg-[#eef2eb] px-1.5 py-0.5 font-mono text-[10px] text-[#284843]"
                                >
                                  {alloc.referenceCode}: {alloc.quantity}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3 pr-2">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                line.fulfillment === "stock"
                                  ? "bg-[#e7f0ff] text-[#174b9b]"
                                  : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {line.fulfillment === "stock" ? "Stocked" : "Special Order"}
                            </span>
                          </td>
                          <td className="py-3 pr-2 text-right font-mono font-bold">
                            {line.totalRequired}
                          </td>
                          <td className="py-3 pr-2 text-right font-mono">{line.stockOnHand}</td>
                          <td className="py-3 pr-2 text-right font-mono">{line.reservedQty}</td>
                          <td className="py-3 pr-2 text-right font-mono">{line.alreadyOrderedQty}</td>
                          <td className="py-3 pr-2 text-right">
                            <input
                              type="number"
                              min={0}
                              aria-label={`Quantity to buy for ${line.name}`}
                              value={line.quantityToBuy}
                              onChange={(e) => {
                                const next = {
                                  ...quantityOverrides,
                                  [line.sku]: Math.max(0, Number(e.target.value) || 0),
                                };
                                setQuantityOverrides(next);
                                void runConsolidation(false, supplierOverrides, next);
                              }}
                              className="w-16 rounded-lg border border-[var(--border)] bg-white px-2 py-1 text-right font-mono font-bold"
                            />
                          </td>
                          <td className="py-3 pr-3">
                            <select
                              aria-label={`Supplier for ${line.name}`}
                              className="w-full min-w-[220px] rounded-lg border border-[var(--border)] bg-white px-2 py-1.5 text-xs"
                              value={line.selectedSupplierId}
                              onChange={(e) => {
                                const next = {
                                  ...supplierOverrides,
                                  [line.sku]: e.target.value,
                                };
                                setSupplierOverrides(next);
                                void runConsolidation(false, next, quantityOverrides);
                              }}
                            >
                              {line.offers.map((offer) => (
                                <option key={offer.supplierId} value={offer.supplierId}>
                                  {offer.supplierName} — {formatJmd(offer.unitCostJmd)} ({offer.leadTimeDays}d,{" "}
                                  {offer.warrantyYears}yr)
                                </option>
                              ))}
                            </select>
                            {line.discountPct > 0 && (
                              <p className="mt-1 text-[11px] font-semibold text-[#2d623b]">
                                {line.discountPct}% volume discount applied
                              </p>
                            )}
                          </td>
                          <td className="py-3 text-right font-mono font-bold">
                            {formatJmd(line.lineTotalJmd)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {purchaseOrders.length > 0 && (
              <section className="card p-6">
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  <PackageCheck size={19} className="text-[#1e63d6]" /> Generated Supplier Purchase Orders
                </h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {purchaseOrders.map((po) => (
                    <article key={po.id} className="rounded-2xl border border-[var(--border)] bg-[#f8f9fc] p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-bold text-[#1e63d6]">{po.poNumber}</p>
                          <h3 className="text-base font-bold">{po.supplierName}</h3>
                        </div>
                        <p className="font-mono text-base font-bold">{formatJmd(po.totalCostJmd)}</p>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Est. lead time: {po.leadTimeDays} days • Status: Sent to supplier
                      </p>
                      <ul className="mt-3 space-y-1.5 border-t border-black/5 pt-2.5 text-xs">
                        {po.lines.map((line) => (
                          <li key={line.sku} className="flex justify-between gap-2">
                            <span>
                              <strong>{line.quantityToBuy}×</strong> {line.name}
                            </span>
                            <span className="font-mono">{formatJmd(line.lineTotalJmd)}</span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <section className="mt-8 grid gap-4 md:grid-cols-2">
            {CATALOG_ITEMS.map((item) => (
              <article key={item.sku} className="card p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs text-[var(--text-muted)]">{item.sku}</span>
                    <h3 className="text-base font-bold">{item.name}</h3>
                  </div>
                  <span className="rounded-full bg-[#eef2eb] px-2.5 py-0.5 text-xs font-semibold text-[#284843]">
                    <Boxes size={12} className="mr-1 inline" />
                    {item.stockOnHand} in stock
                  </span>
                </div>
                <div className="mt-4 space-y-2">
                  {item.offers.map((offer) => (
                    <div
                      key={offer.supplierId}
                      className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[#f8f9fc] px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold">{offer.supplierName}</p>
                        <p className="text-[var(--text-muted)]">
                          Lead: {offer.leadTimeDays}d • Warranty: {offer.warrantyYears}yr •{" "}
                          {offer.volumeDiscountPct}% off at {offer.volumeDiscountThreshold}+
                        </p>
                      </div>
                      <p className="font-mono text-sm font-bold">{formatJmd(offer.unitCostJmd)}</p>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
