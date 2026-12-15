"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  CalendarCheck2,
  CheckCircle2,
  CloudSun,
  HousePlug,
  Info,
  Minus,
  Plus,
  ShieldAlert,
  Sparkles,
  Sun,
  Upload,
} from "lucide-react";
import {
  APPLIANCE_CATALOG,
  calculateSystemSizing,
  ElectricalSetupInput,
  ElectricityBillInput,
  formatJmd,
  PARISH_PROFILES,
  RoofAssessmentInput,
  SelectedAppliance,
  ServiceType,
  SizedPackage,
} from "@/lib/sizing-engine";

const DEFAULT_APPLIANCES: SelectedAppliance[] = [
  { id: "ac-12k", quantity: 2, hoursPerDay: 8, plannedForFuture: false },
  { id: "fridge", quantity: 1, hoursPerDay: 14, plannedForFuture: false },
  { id: "water-pump", quantity: 1, hoursPerDay: 1.5, plannedForFuture: false },
  { id: "lights-wifi", quantity: 1, hoursPerDay: 12, plannedForFuture: false },
  { id: "tv-office", quantity: 1, hoursPerDay: 7, plannedForFuture: false },
  { id: "ac-18k", quantity: 1, hoursPerDay: 6, plannedForFuture: true },
];

export function QuoteBuilder({
  assistedMode = false,
  onSaved,
}: {
  assistedMode?: boolean;
  onSaved?: (referenceCode: string) => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [inputMode, setInputMode] = useState<"appliances" | "electricity_bill">("appliances");
  const [bill, setBill] = useState<ElectricityBillInput>({
    enabled: false,
    monthlyBillJmd: 48000,
    monthlyKwh: 0,
    billingDays: 30,
    jmdPerKwh: 58,
    futureGrowthPct: 20,
    billFileName: "",
  });
  const [services, setServices] = useState<ServiceType[]>(["solar", "electrical", "ac"]);
  const [appliances, setAppliances] = useState<SelectedAppliance[]>(DEFAULT_APPLIANCES);
  const [roof, setRoof] = useState<RoofAssessmentInput>({
    parish: "Kingston & St. Andrew",
    roofType: "Concrete Slab",
    roofAreaSqFt: 750,
    shadeLevel: "Clear",
    slope: "Flat",
    roofPhotoName: "",
  });
  const [electrical, setElectrical] = useState<ElectricalSetupInput>({
    buildingType: "Single-Family",
    metersCount: 1,
    panelsCount: 1,
    phaseType: "Single-Phase (120/240V)",
    mainBreakerAmps: 150,
    criticalCircuitsPerPanel: "Kitchen, bedrooms, Wi-Fi, water pump",
  });

  const [selectedTier, setSelectedTier] = useState<SizedPackage["tier"]>("future_ready");
  const [capacitySlider, setCapacitySlider] = useState<number>(2);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [advisorName, setAdvisorName] = useState(assistedMode ? "Devon Grant" : "");
  const [visitDate, setVisitDate] = useState("2026-12-15");
  const [visitWindow, setVisitWindow] = useState("09:00 AM – 11:00 AM");
  const [saving, setSaving] = useState(false);
  const [extractingBill, setExtractingBill] = useState(false);
  const [billExtractionMessage, setBillExtractionMessage] = useState<string | null>(null);
  const [billExtractionError, setBillExtractionError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedRef, setSavedRef] = useState<string | null>(null);

  const sizing = useMemo(
    () =>
      calculateSystemSizing({
        services,
        appliances,
        roof,
        electrical,
        bill: { ...bill, enabled: inputMode === "electricity_bill" },
      }),
    [services, appliances, roof, electrical, bill, inputMode]
  );

  const activePackage =
    sizing.packages.find((pkg) => pkg.tier === selectedTier) ?? sizing.packages[1];

  const sliderPackage = sizing.packages[capacitySlider - 1] ?? sizing.packages[1];

  function toggleService(service: ServiceType) {
    setServices((prev) =>
      prev.includes(service)
        ? prev.length > 1
          ? prev.filter((item) => item !== service)
          : prev
        : [...prev, service]
    );
  }

  function updateAppliance(
    id: string,
    updater: (existing: SelectedAppliance | undefined) => SelectedAppliance | null
  ) {
    setAppliances((prev) => {
      const existing = prev.find((item) => item.id === id);
      const next = updater(existing);
      if (!next || next.quantity <= 0) {
        return prev.filter((item) => item.id !== id);
      }
      if (!existing) {
        return [...prev, next];
      }
      return prev.map((item) => (item.id === id ? next : item));
    });
  }

  async function extractElectricityBill(file: File) {
    setBill((prev) => ({ ...prev, billFileName: file.name }));
    setExtractingBill(true);
    setBillExtractionMessage(null);
    setBillExtractionError(null);
    try {
      const formData = new FormData();
      formData.append("bill", file);
      const response = await fetch("/api/bills/extract", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not read this bill.");
      const extracted = data.extracted as {
        monthlyBillJmd?: number;
        monthlyKwh?: number;
        billingDays?: number;
        jmdPerKwh?: number;
        confidence: "high" | "medium" | "low";
      };
      setBill((prev) => ({
        ...prev,
        monthlyBillJmd: extracted.monthlyBillJmd ?? prev.monthlyBillJmd,
        monthlyKwh: extracted.monthlyKwh ?? prev.monthlyKwh,
        billingDays: extracted.billingDays ?? prev.billingDays,
        jmdPerKwh: extracted.jmdPerKwh ?? prev.jmdPerKwh,
      }));
      setBillExtractionMessage(
        `Bill read with ${extracted.confidence} confidence. Confirm the filled values below before continuing.`
      );
    } catch (err) {
      setBillExtractionError(err instanceof Error ? err.message : "Could not read this bill.");
    } finally {
      setExtractingBill(false);
    }
  }

  async function handleSaveAndSchedule(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          channel: assistedMode ? "assisted_sales" : "self_service",
          advisorName: assistedMode ? advisorName : undefined,
          services,
          appliances,
          bill: { ...bill, enabled: inputMode === "electricity_bill" },
          roof,
          electrical,
          selectedTier,
          preferredVisitDate: visitDate,
          preferredVisitWindow: visitWindow,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not save estimate.");
      }
      setSavedRef(data.quote.referenceCode);
      onSaved?.(data.quote.referenceCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save estimate.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start">
      <div className="space-y-6">
        {assistedMode && (
          <div className="rounded-2xl border border-[#a9c0e5] bg-[#edf4ff] p-4 text-sm text-[#174b9b]">
            <div className="flex items-start gap-3">
              <Info size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">Assisted Sales Consultation Mode</p>
                <p className="mt-1 text-[#33544e]">
                  Read plain-language appliance tips aloud while filling this out with the caller. Saving creates a shareable SPAARK portal link they can review with family—no app download required.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {[
            { num: 1 as const, label: "1. Usage or electricity bill" },
            { num: 2 as const, label: "2. Roof & weather" },
            { num: 3 as const, label: "3. Electrical panels" },
            { num: 4 as const, label: "4. Compare & book visit" },
          ].map((tab) => (
            <button
              key={tab.num}
              type="button"
              onClick={() => setStep(tab.num)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                step === tab.num
                  ? "bg-[var(--primary-action)] text-white"
                  : "border border-[var(--border)] bg-white text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {step === 1 && (
          <div className="card p-6 sm:p-8">
            <h2 className="text-2xl font-semibold tracking-[-0.03em]">
              What are we powering today—and planning for later?
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Select the services you need, then add appliances. Mark items as &ldquo;Planned later&rdquo; so SPAARK can recommend an expandable inverter instead of undersizing.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {(
                [
                  { id: "solar", label: "Solar & Battery" },
                  { id: "electrical", label: "Electrical & Panels" },
                  { id: "ac", label: "Inverter Air Conditioning" },
                ] as const
              ).map((svc) => {
                const active = services.includes(svc.id);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => toggleService(svc.id)}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                      active
                        ? "border-[var(--primary-action)] bg-[#e7f0ff] text-[#174b9b]"
                        : "border-[var(--border)] bg-white text-[var(--text-muted)]"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {svc.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-2xl border-2 border-[#f6b73c] bg-[#fff8e6] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#75500a]">
                Choose how you want SPAARK to size your system
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setInputMode("appliances")}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                  inputMode === "appliances"
                    ? "border-[var(--primary-action)] bg-[var(--primary-action)] text-white"
                    : "border-[var(--border)] bg-white text-[var(--text)]"
                }`}
              >
                <span className="block">List Appliances &amp; Usage</span>
                <span className={`mt-1 block text-xs font-normal ${inputMode === "appliances" ? "text-white/80" : "text-[var(--text-muted)]"}`}>
                  Tell us what you use and for how many hours.
                </span>
              </button>
              <button
                type="button"
                onClick={() => setInputMode("electricity_bill")}
                className={`rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${
                  inputMode === "electricity_bill"
                    ? "border-[var(--primary-action)] bg-[var(--primary-action)] text-white"
                    : "border-[var(--primary-action)] bg-white text-[#174b9b]"
                }`}
              >
                <span className="block">Use My Electricity Bill (JPS)</span>
                <span className={`mt-1 block text-xs font-normal ${inputMode === "electricity_bill" ? "text-white/80" : "text-[var(--text-muted)]"}`}>
                  Enter the bill amount or kWh, or upload the bill.
                </span>
              </button>
              </div>
            </div>

            {inputMode === "electricity_bill" ? (
              <div className="mt-6 space-y-5 rounded-2xl border border-[#9bb9e8] bg-[#f4f8ff] p-5">
                <div>
                  <h3 className="text-base font-bold text-[var(--text)]">
                    Size directly from your JPS electricity bill
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">
                    Upload your JPS bill (PDF or photo) to auto-fill your usage, or type the numbers below. SPAARK immediately compares Starter, Future-Ready, and Full solar systems for your bill.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#174b9b]">
                    Option 1: Upload JPS Electricity Bill (optional — PDF, JPG, PNG)
                  </label>
                  <label className="mt-1.5 flex cursor-pointer items-center justify-between gap-3 rounded-xl border-2 border-dashed border-[#1e63d6] bg-white px-4 py-4 text-sm font-semibold text-[#174b9b] transition hover:bg-[#edf4ff]">
                    <span className="flex items-center gap-3">
                      <Upload size={18} className="shrink-0 text-[#1e63d6]" />
                      <span>
                        {extractingBill
                          ? "Reading JPS bill and extracting usage…"
                          : bill.billFileName
                          ? `Bill loaded: ${bill.billFileName} (click to upload another)`
                          : "Click to upload & auto-read your JPS electricity bill"}
                      </span>
                    </span>
                    <span className="rounded-full bg-[#e7f0ff] px-3 py-1 text-xs font-bold text-[#174b9b]">
                      {extractingBill ? "Reading…" : "Choose file"}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      className="hidden"
                      disabled={extractingBill}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) void extractElectricityBill(file);
                      }}
                    />
                  </label>
                  {billExtractionMessage && (
                    <p className="mt-2 rounded-lg bg-[#e7f0ff] px-3 py-2 text-xs font-semibold text-[#174b9b]">
                      {billExtractionMessage}
                    </p>
                  )}
                  {billExtractionError && (
                    <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                      {billExtractionError}
                    </p>
                  )}
                </div>

                <div className="border-t border-[#c7daf6] pt-4">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#174b9b]">
                    Option 2: Or Enter Your Bill Details Manually
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Monthly Electricity Bill (JMD)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      className="input mt-1 bg-white"
                      value={bill.monthlyBillJmd ?? ""}
                      onChange={(e) =>
                        setBill((prev) => ({
                          ...prev,
                          monthlyBillJmd: Number(e.target.value) || 0,
                          monthlyKwh: 0,
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Or Exact Monthly kWh (optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      placeholder="Auto-calculated from JMD if blank"
                      className="input mt-1 bg-white"
                      value={bill.monthlyKwh || ""}
                      onChange={(e) =>
                        setBill((prev) => ({
                          ...prev,
                          monthlyKwh: Number(e.target.value) || 0,
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Billing Period (Days)
                    </label>
                    <input
                      type="number"
                      min={15}
                      max={65}
                      className="input mt-1 bg-white"
                      value={bill.billingDays ?? 30}
                      onChange={(e) =>
                        setBill((prev) => ({
                          ...prev,
                          billingDays: Number(e.target.value) || 30,
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Utility Rate (JMD / kWh)
                    </label>
                    <input
                      type="number"
                      min={25}
                      max={120}
                      className="input mt-1 bg-white"
                      value={bill.jmdPerKwh ?? 58}
                      onChange={(e) =>
                        setBill((prev) => ({
                          ...prev,
                          jmdPerKwh: Number(e.target.value) || 58,
                        }))
                      }
                    />
                  </div>
                </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="uppercase tracking-wider text-[var(--text-muted)]">
                      Future Expansion Buffer (new ACs, EV, family growth)
                    </span>
                    <span className="font-mono text-[#1e63d6]">+{bill.futureGrowthPct ?? 20}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    className="mt-2 w-full accent-[var(--primary-action)]"
                    value={bill.futureGrowthPct ?? 20}
                    onChange={(e) =>
                      setBill((prev) => ({
                        ...prev,
                        futureGrowthPct: Number(e.target.value),
                      }))
                    }
                  />
                </div>

                <div className="grid gap-3 rounded-xl border border-[var(--border)] bg-white p-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase text-[var(--text-muted)]">
                      Derived Monthly Usage
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-[var(--text)]">
                      {sizing.derivedMonthlyKwh ?? Math.round(sizing.currentDailyKwh * 30)} kWh/mo
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase text-[var(--text-muted)]">
                      Daily Solar Target
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-[#1e63d6]">
                      {sizing.currentDailyKwh} kWh/day
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase text-[var(--text-muted)]">
                      With +{bill.futureGrowthPct ?? 20}% Expansion
                    </p>
                    <p className="mt-1 font-mono text-lg font-bold text-[var(--text)]">
                      {sizing.futureDailyKwh} kWh/day
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-[var(--text)]">
                        Recommended Solar Systems for Your Bill
                      </h4>
                      <p className="text-xs text-[var(--text-muted)]">
                        Select a system below to compare options—final sizing is confirmed during your site visit.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="text-xs font-bold text-[#1e63d6] underline hover:text-[#174b9b]"
                    >
                      Jump to full comparison &amp; book visit →
                    </button>
                  </div>

                  <div className="grid gap-3 md:grid-cols-3">
                    {sizing.packages.map((pkg, idx) => {
                      const chosen = pkg.tier === selectedTier;
                      return (
                        <button
                          key={pkg.tier}
                          type="button"
                          onClick={() => {
                            setSelectedTier(pkg.tier);
                            setCapacitySlider(idx + 1);
                          }}
                          className={`rounded-xl border p-4 text-left transition ${
                            chosen
                              ? "border-2 border-[var(--primary-action)] bg-white shadow-sm ring-2 ring-[#1e63d6]/15"
                              : "border-[var(--border)] bg-white hover:border-[#9bb9e8]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                pkg.recommended
                                  ? "bg-[#fff0c7] text-[#75500a]"
                                  : "bg-[#edf4ff] text-[#174b9b]"
                              }`}
                            >
                              {pkg.recommended ? "Recommended" : `~${pkg.coveragePct}% Bill Offset`}
                            </span>
                            {chosen && (
                              <CheckCircle2 size={16} className="shrink-0 text-[var(--primary-action)]" />
                            )}
                          </div>
                          <p className="mt-2 text-sm font-bold text-[var(--text)]">{pkg.label}</p>
                          <p className="mt-1 font-mono text-lg font-bold text-[#10213a]">
                            {formatJmd(pkg.totalJmd)}
                          </p>
                          <div className="mt-2.5 space-y-1 border-t border-[var(--border)] pt-2.5 text-xs text-[var(--text-muted)]">
                            <p>
                              <strong className="text-[var(--text)]">{pkg.inverterKw} kW</strong> inverter ·{" "}
                              <strong className="text-[var(--text)]">{pkg.batteryKwh} kWh</strong> battery
                            </p>
                            <p>
                              <strong className="text-[var(--text)]">{pkg.solarKw} kW</strong> solar ({pkg.panelCount} panels)
                            </p>
                            <p>
                              Backup: <strong className="text-[var(--text)]">~{pkg.estimatedBackupHours} hrs</strong> · Offset:{" "}
                              <strong className="text-[var(--text)]">{pkg.coveragePct}%</strong>
                            </p>
                            <p className="pt-1 font-semibold text-[#174b9b]">
                              Saves ~{formatJmd(pkg.monthlySavingsJmd)}/mo
                              {pkg.estimatedPaybackYears ? ` · ~${pkg.estimatedPaybackYears} yr payback` : ""}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 grid gap-3">
              {APPLIANCE_CATALOG.map((template) => {
                const current = appliances.find((a) => a.id === template.id);
                const qty = current?.quantity ?? 0;
                return (
                  <div
                    key={template.id}
                    className={`rounded-2xl border p-4 transition ${
                      qty > 0 ? "border-[#8ea89c] bg-[#f8faf4]" : "border-[var(--border)] bg-white"
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{template.name}</span>
                          <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs font-medium text-[var(--text-muted)]">
                            {current?.customWatts || template.defaultWatts} W typical
                          </span>
                          {template.essential && (
                            <span className="rounded-full bg-[#fff0c7] px-2.5 py-0.5 text-xs font-semibold text-[#75500a]">
                              Essential
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          {template.plainExplanation}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={`Decrease ${template.name}`}
                          onClick={() =>
                            updateAppliance(template.id, (ex) =>
                              ex ? { ...ex, quantity: ex.quantity - 1 } : null
                            )
                          }
                          className="grid size-9 place-items-center rounded-full border border-[var(--border)] bg-white hover:bg-black/5"
                        >
                          <Minus size={15} />
                        </button>
                        <span className="w-7 text-center font-mono text-sm font-bold">{qty}</span>
                        <button
                          type="button"
                          aria-label={`Increase ${template.name}`}
                          onClick={() =>
                            updateAppliance(template.id, (ex) =>
                              ex
                                ? { ...ex, quantity: ex.quantity + 1 }
                                : {
                                    id: template.id,
                                    quantity: 1,
                                    hoursPerDay: template.defaultHoursPerDay,
                                    plannedForFuture: false,
                                  }
                            )
                          }
                          className="grid size-9 place-items-center rounded-full bg-[var(--primary-action)] text-white hover:bg-[#0e302d]"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>

                    {qty > 0 && current && (
                      <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-black/5 pt-3 text-xs">
                        <label className="flex items-center gap-2 font-medium text-[var(--text-muted)]">
                          Hours/day:
                          <input
                            type="number"
                            min={0.5}
                            max={24}
                            step={0.5}
                            value={current.hoursPerDay}
                            onChange={(e) =>
                              updateAppliance(template.id, (ex) =>
                                ex ? { ...ex, hoursPerDay: Math.max(0.5, Number(e.target.value) || 1) } : null
                              )
                            }
                            className="w-16 rounded-lg border border-[var(--border)] bg-white px-2 py-1 font-mono text-[var(--text)]"
                          />
                        </label>
                        <label className="flex items-center gap-2 font-medium text-[var(--text-muted)]">
                          Exact watts (optional):
                          <input
                            type="number"
                            min={50}
                            max={12000}
                            placeholder={String(template.defaultWatts)}
                            value={current.customWatts ?? ""}
                            onChange={(e) =>
                              updateAppliance(template.id, (ex) =>
                                ex
                                  ? {
                                      ...ex,
                                      customWatts: e.target.value ? Number(e.target.value) : undefined,
                                    }
                                  : null
                              )
                            }
                            className="w-20 rounded-lg border border-[var(--border)] bg-white px-2 py-1 font-mono text-[var(--text)]"
                          />
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[#174b9b]">
                          <input
                            type="checkbox"
                            checked={Boolean(current.plannedForFuture)}
                            onChange={(e) =>
                              updateAppliance(template.id, (ex) =>
                                ex ? { ...ex, plannedForFuture: e.target.checked } : null
                              )
                            }
                          />
                          Planned future addition
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => setStep(2)} className="button-primary">
                Next: Roof & weather <ArrowRight size={17} />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="card p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[#1e63d6]">
              <CloudSun size={20} />
              <span className="text-xs font-bold uppercase tracking-wider">Site & climate conditions</span>
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
              Roof layout, shade and parish weather
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              We adjust expected solar production for parish rainfall, cloud cover, tree shading, and roof pitch. Upload a roof photo if you have one.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                Parish / Location
                <select
                  className="input"
                  value={roof.parish}
                  onChange={(e) => setRoof({ ...roof, parish: e.target.value })}
                >
                  {PARISH_PROFILES.map((p) => (
                    <option key={p.parish} value={p.parish}>
                      {p.parish} ({p.peakSunHours} sun hrs, {p.rainfallLevel} rain)
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Roof structure
                <select
                  className="input"
                  value={roof.roofType}
                  onChange={(e) =>
                    setRoof({ ...roof, roofType: e.target.value as RoofAssessmentInput["roofType"] })
                  }
                >
                  <option>Concrete Slab</option>
                  <option>Zinc / Metal Seam</option>
                  <option>Shingle</option>
                  <option>Tile</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Tree coverage / shading
                <select
                  className="input"
                  value={roof.shadeLevel}
                  onChange={(e) =>
                    setRoof({
                      ...roof,
                      shadeLevel: e.target.value as RoofAssessmentInput["shadeLevel"],
                    })
                  }
                >
                  <option>Clear</option>
                  <option>Partial Tree Shade</option>
                  <option>Heavy Shade</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Roof slope
                <select
                  className="input"
                  value={roof.slope}
                  onChange={(e) =>
                    setRoof({ ...roof, slope: e.target.value as RoofAssessmentInput["slope"] })
                  }
                >
                  <option>Flat</option>
                  <option>Optimal (10°-20°)</option>
                  <option>Steep (&gt;25°)</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Estimated usable roof area (sq ft)
                <input
                  type="number"
                  min={150}
                  max={10000}
                  className="input font-mono"
                  value={roof.roofAreaSqFt}
                  onChange={(e) =>
                    setRoof({ ...roof, roofAreaSqFt: Math.max(150, Number(e.target.value) || 400) })
                  }
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Roof photo (optional, raises confidence)
                <div className="flex items-center gap-2 rounded-xl border border-dashed border-[var(--border)] bg-[#f9faf6] px-3 py-2.5">
                  <Upload size={16} className="shrink-0 text-[#1e63d6]" />
                  <input
                    type="file"
                    accept="image/*"
                    className="w-full text-xs"
                    onChange={(e) =>
                      setRoof({ ...roof, roofPhotoName: e.target.files?.[0]?.name || "" })
                    }
                  />
                </div>
              </label>
            </div>

            <div className="mt-5 rounded-2xl bg-[#f4f6f0] p-4 text-xs leading-6 text-[var(--text-muted)]">
              <p className="font-bold text-[var(--text)]">
                Preliminary roof confidence: {sizing.roofConfidencePct}%
              </p>
              {sizing.roofNotes.map((note) => (
                <p key={note}>• {note}</p>
              ))}
            </div>

            <div className="mt-6 flex justify-between">
              <button type="button" onClick={() => setStep(1)} className="button-secondary">
                <ArrowLeft size={16} /> Back
              </button>
              <button type="button" onClick={() => setStep(3)} className="button-primary">
                Next: Electrical panels <ArrowRight size={17} />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="card p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[#1e63d6]">
              <HousePlug size={20} />
              <span className="text-xs font-bold uppercase tracking-wider">Electrical & multi-unit layout</span>
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
              Meters, distribution panels and critical circuits
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Tell us if this is a one-family or multi-family property requiring separate power feeds or energizing 2–3 panels.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">
                Building type
                <select
                  className="input"
                  value={electrical.buildingType}
                  onChange={(e) => {
                    const bt = e.target.value as ElectricalSetupInput["buildingType"];
                    setElectrical({
                      ...electrical,
                      buildingType: bt,
                      panelsCount: bt === "Two-Family" ? 2 : bt === "Multi-Unit (3+)" ? 3 : 1,
                      metersCount: bt === "Two-Family" ? 2 : bt === "Multi-Unit (3+)" ? 3 : 1,
                    });
                  }}
                >
                  <option>Single-Family</option>
                  <option>Two-Family</option>
                  <option>Multi-Unit (3+)</option>
                  <option>Commercial</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Service phase
                <select
                  className="input"
                  value={electrical.phaseType}
                  onChange={(e) =>
                    setElectrical({
                      ...electrical,
                      phaseType: e.target.value as ElectricalSetupInput["phaseType"],
                    })
                  }
                >
                  <option>Single-Phase (120/240V)</option>
                  <option>Three-Phase (208/415V)</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Number of utility meters
                <input
                  type="number"
                  min={1}
                  max={10}
                  className="input font-mono"
                  value={electrical.metersCount}
                  onChange={(e) =>
                    setElectrical({
                      ...electrical,
                      metersCount: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Distribution panels to energize
                <input
                  type="number"
                  min={1}
                  max={10}
                  className="input font-mono"
                  value={electrical.panelsCount}
                  onChange={(e) =>
                    setElectrical({
                      ...electrical,
                      panelsCount: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                />
              </label>

              <label className="grid gap-1.5 text-sm font-medium">
                Main breaker rating (Amps)
                <select
                  className="input font-mono"
                  value={electrical.mainBreakerAmps}
                  onChange={(e) =>
                    setElectrical({ ...electrical, mainBreakerAmps: Number(e.target.value) })
                  }
                >
                  <option value={100}>100 A</option>
                  <option value={150}>150 A</option>
                  <option value={200}>200 A</option>
                  <option value={400}>400 A</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
                Critical circuits per unit / panel
                <textarea
                  rows={2}
                  className="input"
                  value={electrical.criticalCircuitsPerPanel}
                  onChange={(e) =>
                    setElectrical({ ...electrical, criticalCircuitsPerPanel: e.target.value })
                  }
                  placeholder="e.g., Panel A: Kitchen, Master AC, Wi-Fi; Panel B: Downstairs tenant fridge & lights"
                />
              </label>
            </div>

            <div className="mt-5 rounded-2xl bg-[#f4f6f0] p-4 text-xs leading-6 text-[var(--text-muted)]">
              {sizing.electricalNotes.map((note) => (
                <p key={note}>• {note}</p>
              ))}
            </div>

            <div className="mt-6 flex justify-between">
              <button type="button" onClick={() => setStep(2)} className="button-secondary">
                <ArrowLeft size={16} /> Back
              </button>
              <button type="button" onClick={() => setStep(4)} className="button-primary">
                Compare 3 smart packages <ArrowRight size={17} />
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <div className="flex items-start gap-3">
                <ShieldAlert size={19} className="mt-0.5 shrink-0 text-amber-700" />
                <div>
                  <p className="font-bold">Provisional Instant Estimate — Subject to Site Review</p>
                  <p className="mt-0.5 text-amber-900/80">
                    No deposit is collected now. Schedule your site visit first so a SPAARK electrician verifies your roof, shade, and breaker panels before issuing the final quote.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {sizing.packages.map((pkg) => {
                const chosen = pkg.tier === selectedTier;
                return (
                  <article
                    key={pkg.tier}
                    onClick={() => setSelectedTier(pkg.tier)}
                    className={`card cursor-pointer p-5 transition ${
                      chosen
                        ? "border-2 border-[var(--primary-action)] bg-[#f0f6ff] shadow-md"
                        : "hover:border-[#9bb9e8]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#3d6861]">
                        {pkg.recommended ? "Recommended" : pkg.tier.replace("_", " ")}
                      </span>
                      {chosen && <CheckCircle2 size={18} className="text-[var(--primary-action)]" />}
                    </div>
                    <h3 className="mt-2 text-xl font-bold tracking-[-0.03em]">{pkg.label}</h3>
                    <p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">{pkg.tagline}</p>

                    <p className="mt-4 font-mono text-2xl font-bold tracking-tight">
                      {formatJmd(pkg.totalJmd)}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Includes equipment, {electrical.panelsCount} panel kit(s) &amp; install
                    </p>

                    <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-[var(--border)] pt-3 text-xs">
                      <div>
                        <dt className="text-[var(--text-muted)]">Inverter</dt>
                        <dd className="font-mono font-bold">{pkg.inverterKw} kW</dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)]">Battery</dt>
                        <dd className="font-mono font-bold">{pkg.batteryKwh} kWh</dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)]">Solar Array</dt>
                        <dd className="font-mono font-bold">
                          {pkg.solarKw} kW ({pkg.panelCount} panels)
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)]">Backup</dt>
                        <dd className="font-mono font-bold">~{pkg.estimatedBackupHours} hrs</dd>
                      </div>
                    </dl>

                    <div className="mt-4 border-t border-[var(--border)] pt-3">
                      <p className="text-xs font-semibold text-[#174b9b]">
                        Est. savings: {formatJmd(pkg.monthlySavingsJmd)}/mo
                        {pkg.estimatedPaybackYears ? ` · ~${pkg.estimatedPaybackYears} yr payback` : ""}
                      </p>
                      <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        Phased upgrade path
                      </p>
                      {pkg.expansionPlan.map((phase) => (
                        <div key={phase.phase} className="mt-1.5 text-xs">
                          <span className="font-semibold">{phase.phase}:</span> {phase.addition}
                          {phase.estimatedCostJmd > 0 && (
                            <span className="ml-1 font-mono text-[#1e63d6]">
                              ({formatJmd(phase.estimatedCostJmd)})
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>

            {savedRef ? (
              <div className="card border-[#9bb9e8] bg-[#edf4ff] p-6">
                <div className="flex items-start gap-3">
                  <CalendarCheck2 size={24} className="mt-0.5 text-[var(--primary-action)]" />
                  <div>
                    <h3 className="text-xl font-bold">
                      Estimate saved &amp; site visit requested ({savedRef})
                    </h3>
                    <p className="mt-1 text-sm text-[#35534c]">
                      Your provisional quote for the <strong>{activePackage.label}</strong> is ready. Site visit queued for {visitDate} ({visitWindow}) and synced with Lyfelynk scheduling.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Link href={`/customer?ref=${savedRef}`} className="button-primary">
                        Open Customer Portal <ArrowRight size={16} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setSavedRef(null)}
                        className="button-secondary"
                      >
                        Create another quote
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveAndSchedule} className="card p-6 sm:p-8">
                <h3 className="text-xl font-semibold tracking-[-0.03em]">
                  Book your pre-deposit site visit &amp; save {activePackage.label}
                </h3>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  We will send a save-and-resume SPAARK portal link so you can review this estimate with family or approve after the technician&apos;s inspection.
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm font-medium">
                    Full name
                    <input
                      required
                      className="input"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Marcia Campbell"
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-medium">
                    Email address
                    <input
                      required
                      type="email"
                      className="input"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="name@example.com"
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-medium">
                    Phone / WhatsApp
                    <input
                      required
                      className="input"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="876-555-0100"
                    />
                  </label>
                  {assistedMode && (
                    <label className="grid gap-1 text-sm font-medium">
                      Sales advisor
                      <input
                        className="input"
                        value={advisorName}
                        onChange={(e) => setAdvisorName(e.target.value)}
                      />
                    </label>
                  )}
                  <label className="grid gap-1 text-sm font-medium">
                    Preferred site visit date
                    <input
                      required
                      type="date"
                      className="input font-mono"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                    />
                  </label>
                  <label className="grid gap-1 text-sm font-medium">
                    Time window
                    <select
                      className="input"
                      value={visitWindow}
                      onChange={(e) => setVisitWindow(e.target.value)}
                    >
                      <option>09:00 AM – 11:00 AM</option>
                      <option>11:30 AM – 01:30 PM</option>
                      <option>02:00 PM – 04:00 PM</option>
                    </select>
                  </label>
                </div>

                {error && <p className="mt-4 text-sm font-semibold text-red-700">{error}</p>}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <button type="button" onClick={() => setStep(3)} className="button-secondary">
                    <ArrowLeft size={16} /> Back
                  </button>
                  <button type="submit" disabled={saving} className="button-primary">
                    {saving ? "Saving & scheduling..." : "Save estimate & book site visit"}
                    <CalendarCheck2 size={17} />
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Live Sticky Sizing & Capacity Slider Panel */}
      <aside className="sticky top-24 space-y-4">
        <div className="rounded-[1.75rem] bg-[var(--surface-strong)] p-6 text-white shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
              Live load &amp; sizing
            </span>
            <Sun size={20} className="text-[var(--accent)]" />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-[11px] text-white/60">Current daily use</p>
              <p className="mt-1 font-mono text-2xl font-bold">{sizing.currentDailyKwh} kWh</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-[11px] text-white/60">With future loads</p>
              <p className="mt-1 font-mono text-2xl font-bold text-[var(--accent)]">
                {sizing.futureDailyKwh} kWh
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-[11px] text-white/60">Peak demand</p>
              <p className="mt-1 font-mono text-lg font-bold">
                {sizing.currentPeakKw} → {sizing.futurePeakKw} kW
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-3.5">
              <p className="text-[11px] text-white/60">Roof confidence</p>
              <p className="mt-1 font-mono text-lg font-bold">{sizing.roofConfidencePct}%</p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-white p-4 text-[var(--text)]">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#3d6861]">
              <span>Capacity slider</span>
              <span>{sliderPackage.label}</span>
            </div>
            <input
              type="range"
              min={1}
              max={3}
              step={1}
              value={capacitySlider}
              onChange={(e) => {
                const val = Number(e.target.value);
                setCapacitySlider(val);
                const mapped = sizing.packages[val - 1];
                if (mapped) setSelectedTier(mapped.tier);
              }}
              aria-label="System capacity slider"
              className="mt-3 w-full accent-[var(--primary-action)]"
            />
            <div className="flex justify-between text-[11px] font-semibold text-[var(--text-muted)]">
              <span>Starter</span>
              <span>Future-Ready</span>
              <span>Full Target</span>
            </div>

            <div className="mt-4 border-t border-[var(--border)] pt-3">
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-xl font-bold">
                  {formatJmd(sliderPackage.totalJmd)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1e63d6]">
                  <BatteryCharging size={14} /> ~{sliderPackage.estimatedBackupHours}h backup
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Est. savings: {formatJmd(sliderPackage.monthlySavingsJmd)}/month •{" "}
                {sliderPackage.inverterKw} kW inverter
              </p>
              <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Comfortably powers:
              </p>
              <ul className="mt-1.5 space-y-1 text-xs">
                {sliderPackage.supportedAppliances.slice(0, 5).map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <Sparkles size={12} className="shrink-0 text-[#4c7b30]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
