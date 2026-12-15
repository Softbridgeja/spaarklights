import { NextRequest, NextResponse } from "next/server";
import { readDatabase, writeDatabase, ProjectQuote, ConfirmationPath } from "@/lib/store";
import {
  calculateSystemSizing,
  ElectricityBillInput,
  SelectedAppliance,
  ServiceType,
  RoofAssessmentInput,
  ElectricalSetupInput,
  SizedPackage,
} from "@/lib/sizing-engine";
import { SSO_COOKIE_NAME, verifySessionToken } from "@/lib/sso";

export async function GET(request: NextRequest) {
  const db = readDatabase();
  const ref = request.nextUrl.searchParams.get("ref");
  if (ref) {
    const match = db.quotes.find(
      (q) => q.referenceCode.toLowerCase() === ref.trim().toLowerCase() || q.id === ref.trim()
    );
    if (!match) {
      return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    }
    return NextResponse.json({ quote: match });
  }
  return NextResponse.json({
    quotes: db.quotes,
    purchaseOrders: db.purchaseOrders,
    lyfelynkEvents: db.lyfelynkEvents,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      channel?: "self_service" | "assisted_sales";
      advisorName?: string;
      services: ServiceType[];
      appliances: SelectedAppliance[];
      bill?: ElectricityBillInput;
      roof: RoofAssessmentInput;
      electrical: ElectricalSetupInput;
      selectedTier: SizedPackage["tier"];
      preferredVisitDate?: string;
      preferredVisitWindow?: string;
    };

    if (!body.customerName?.trim() || !body.customerEmail?.trim()) {
      return NextResponse.json({ error: "Customer name and email are required." }, { status: 400 });
    }

    const sizing = calculateSystemSizing({
      services: body.services?.length ? body.services : ["solar", "electrical"],
      appliances: body.appliances ?? [],
      bill: body.bill,
      roof: body.roof,
      electrical: body.electrical,
    });

    const chosen =
      sizing.packages.find((p) => p.tier === body.selectedTier) ?? sizing.packages[1];

    const session = verifySessionToken(request.cookies.get(SSO_COOKIE_NAME)?.value);
    const db = readDatabase();
    const nextNum = 1001 + db.quotes.length;
    const referenceCode = `SPK-2026-${nextNum}`;
    const hasVisit = Boolean(body.preferredVisitDate);

    const newQuote: ProjectQuote = {
      id: `qt_${nextNum}`,
      referenceCode,
      globalCustomerId: session?.globalCustomerId || `sb_usr_guest_${nextNum}`,
      customerName: body.customerName.trim(),
      customerEmail: body.customerEmail.trim(),
      customerPhone: body.customerPhone?.trim() || "876-555-0100",
      channel: body.channel || "self_service",
      advisorName: body.advisorName,
      createdAt: new Date().toISOString(),
      status: hasVisit ? "site_visit_scheduled" : "provisional_estimate",
      selectedTier: chosen.tier,
      selectedPackage: chosen,
      roof: body.roof,
      electrical: body.electrical,
      siteSurvey: hasVisit
        ? {
            scheduledDate: body.preferredVisitDate,
            scheduledWindow: body.preferredVisitWindow || "09:00 AM – 11:00 AM",
            technicianName: "Andre Reid",
            lyfelynkBookingRef: `LYF-SCH-${4430 + db.quotes.length}`,
          }
        : {},
      predictedDailyKwh: Number((chosen.solarKw * sizing.effectiveSunHours).toFixed(1)),
      warrantyStatus: "Pending site verification",
      consolidatedIntoPoIds: [],
    };

    db.quotes.unshift(newQuote);
    if (hasVisit) {
      db.lyfelynkEvents.unshift({
        id: `evt_${Date.now()}`,
        eventType: "schedule.requested",
        receivedAt: new Date().toISOString(),
        summary: `Site visit ${newQuote.siteSurvey.lyfelynkBookingRef} queued in Lyfelynk for ${newQuote.referenceCode} (${body.preferredVisitDate}).`,
      });
    }
    writeDatabase(db);

    return NextResponse.json({ quote: newQuote }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save quote" },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      id: string;
      action: "schedule_visit" | "verify_site" | "send_final_quote" | "confirm_project";
      scheduledDate?: string;
      scheduledWindow?: string;
      measuredRoofAreaSqFt?: number;
      actualShadePct?: number;
      panelBreakerNotes?: string;
      confirmationPath?: ConfirmationPath;
      confirmationNote?: string;
    };

    const db = readDatabase();
    const quote = db.quotes.find((q) => q.id === body.id);
    if (!quote) {
      return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    }

    if (body.action === "schedule_visit") {
      quote.status = "site_visit_scheduled";
      quote.siteSurvey = {
        ...quote.siteSurvey,
        scheduledDate: body.scheduledDate || new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
        scheduledWindow: body.scheduledWindow || "09:00 AM – 11:00 AM",
        technicianName: "Andre Reid",
        lyfelynkBookingRef: quote.siteSurvey.lyfelynkBookingRef || `LYF-SCH-${Math.floor(4500 + Math.random() * 400)}`,
      };
    } else if (body.action === "verify_site") {
      quote.status = "site_verified";
      quote.siteSurvey = {
        ...quote.siteSurvey,
        verifiedAt: new Date().toISOString(),
        measuredRoofAreaSqFt: body.measuredRoofAreaSqFt ?? quote.roof.roofAreaSqFt,
        actualShadePct: body.actualShadePct ?? 5,
        panelBreakerNotes:
          body.panelBreakerNotes || "Roof structure and electrical panels verified on site.",
        technicalSignOff: true,
      };
    } else if (body.action === "send_final_quote") {
      quote.status = "final_quote_sent";
    } else if (body.action === "confirm_project") {
      if (!quote.siteSurvey.technicalSignOff) {
        return NextResponse.json(
          { error: "Site visit and technical verification must be completed before confirming." },
          { status: 409 }
        );
      }
      quote.status = "confirmed";
      quote.confirmationPath = body.confirmationPath || "deposit_paid";
      quote.confirmationNote = body.confirmationNote || "Confirmed via portal";
      quote.confirmedAt = new Date().toISOString();
      quote.warrantyStatus = "10-yr Inverter / 10-yr Battery / 25-yr Panels (Active upon commissioning)";
    }

    writeDatabase(db);
    return NextResponse.json({ quote });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update quote" },
      { status: 400 }
    );
  }
}
