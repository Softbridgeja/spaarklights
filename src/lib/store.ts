import fs from "fs";
import path from "path";
import {
  CATALOG_ITEMS,
  PackageLineItem,
  RoofAssessmentInput,
  ElectricalSetupInput,
  SizedPackage,
} from "./sizing-engine";

export type QuoteStatus =
  | "provisional_estimate"
  | "site_visit_scheduled"
  | "site_verified"
  | "final_quote_sent"
  | "confirmed";

export type ConfirmationPath =
  | "deposit_paid"
  | "customer_po_credit"
  | "staff_override";

export interface SiteSurveyRecord {
  scheduledDate?: string;
  scheduledWindow?: string;
  technicianName?: string;
  lyfelynkBookingRef?: string;
  verifiedAt?: string;
  measuredRoofAreaSqFt?: number;
  actualShadePct?: number;
  panelBreakerNotes?: string;
  technicalSignOff?: boolean;
}

export interface ProjectQuote {
  id: string;
  referenceCode: string;
  globalCustomerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  channel: "self_service" | "assisted_sales";
  advisorName?: string;
  createdAt: string;
  status: QuoteStatus;
  confirmationPath?: ConfirmationPath;
  confirmationNote?: string;
  confirmedAt?: string;
  selectedTier: SizedPackage["tier"];
  selectedPackage: SizedPackage;
  roof: RoofAssessmentInput;
  electrical: ElectricalSetupInput;
  siteSurvey: SiteSurveyRecord;
  predictedDailyKwh: number;
  actualDailyKwh?: number;
  warrantyStatus: string;
  consolidatedIntoPoIds: string[];
}

export interface ConsolidatedPoLine {
  sku: string;
  name: string;
  category: string;
  quantityToBuy: number;
  unitCostJmd: number;
  discountPct: number;
  lineTotalJmd: number;
  projectAllocations: { quoteId: string; referenceCode: string; customerName: string; quantity: number }[];
}

export interface ConsolidatedPurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  createdAt: string;
  status: "draft" | "sent_to_supplier" | "partially_received" | "received";
  leadTimeDays: number;
  totalCostJmd: number;
  sourceQuoteIds: string[];
  lines: ConsolidatedPoLine[];
}

export interface SpaarkDatabase {
  quotes: ProjectQuote[];
  purchaseOrders: ConsolidatedPurchaseOrder[];
  lyfelynkEvents: {
    id: string;
    eventType: string;
    receivedAt: string;
    summary: string;
  }[];
}

const DATA_DIR = process.env.SPAARK_DATA_DIR || path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "spaark-store.json");

function makeSeedLine(sku: string, quantity: number): PackageLineItem {
  const item = CATALOG_ITEMS.find((c) => c.sku === sku)!;
  return {
    sku: item.sku,
    name: item.name,
    category: item.category,
    quantity,
    unitPriceJmd: item.unitPriceJmd,
    lineTotalJmd: item.unitPriceJmd * quantity,
    fulfillment: item.fulfillment,
    preferredSupplierId: item.preferredSupplierId,
  };
}

function createSeedData(): SpaarkDatabase {
  const q1Items = [
    makeSeedLine("INV-10KW-HYB", 1),
    makeSeedLine("BAT-5KWH-LFP", 2),
    makeSeedLine("PAN-550W-MONO", 12),
    makeSeedLine("ELC-PANEL-KIT", 2),
    makeSeedLine("MNT-BOS-KIT", 2),
  ];
  const q2Items = [
    makeSeedLine("INV-10KW-HYB", 1),
    makeSeedLine("BAT-5KWH-LFP", 3),
    makeSeedLine("PAN-550W-MONO", 16),
    makeSeedLine("ELC-PANEL-KIT", 1),
    makeSeedLine("MNT-BOS-KIT", 2),
    makeSeedLine("AC-12K-INV", 2),
  ];
  const q3Items = [
    makeSeedLine("INV-6KW-HYB", 1),
    makeSeedLine("BAT-5KWH-LFP", 1),
    makeSeedLine("PAN-550W-MONO", 8),
    makeSeedLine("ELC-PANEL-KIT", 1),
    makeSeedLine("MNT-BOS-KIT", 1),
  ];

  return {
    quotes: [
      {
        id: "qt_1001",
        referenceCode: "SPK-2026-1001",
        globalCustomerId: "sb_usr_01J9M4K8C2R7A1",
        customerName: "Marcia Campbell",
        customerEmail: "marcia.campbell@example.com",
        customerPhone: "876-555-0142",
        channel: "self_service",
        createdAt: "2026-12-08T14:20:00Z",
        status: "confirmed",
        confirmationPath: "deposit_paid",
        confirmationNote: "50% deposit confirmed via bank transfer (Ref #NCB-88241).",
        confirmedAt: "2026-12-09T16:10:00Z",
        selectedTier: "future_ready",
        selectedPackage: {
          tier: "future_ready",
          label: "Future-Ready Expandable",
          tagline: "Oversized 10 kW inverter now, with phased battery and panel room later.",
          recommended: true,
          inverterKw: 10,
          batteryKwh: 10.2,
          solarKw: 6.6,
          panelCount: 12,
          estimatedBackupHours: 14,
          coveragePct: 92,
          monthlySavingsJmd: 58400,
          equipmentTotalJmd: q1Items.reduce((s, i) => s + i.lineTotalJmd, 0),
          electricalAndInstallJmd: 373000,
          totalJmd: q1Items.reduce((s, i) => s + i.lineTotalJmd, 0) + 373000,
          supportedAppliances: ["2× 12,000 BTU Inverter AC", "1× Refrigerator / Freezer", "1× Water Pressure Pump", "LED Lights, Wi-Fi & Security"],
          expansionPlan: [
            {
              phase: "Phase 2 (Year 1–2)",
              addition: "Add 1× 5.12 kWh battery module",
              estimatedCostJmd: 293000,
              benefit: "Covers second family flat AC overnight.",
            },
          ],
          items: q1Items,
        },
        roof: {
          parish: "Kingston & St. Andrew",
          roofType: "Concrete Slab",
          roofAreaSqFt: 820,
          shadeLevel: "Clear",
          slope: "Flat",
          roofPhotoName: "campbell-roof-north.jpg",
        },
        electrical: {
          buildingType: "Two-Family",
          metersCount: 2,
          panelsCount: 2,
          phaseType: "Single-Phase (120/240V)",
          mainBreakerAmps: 200,
          criticalCircuitsPerPanel: "Panel A: Kitchen, Master AC, Wi-Fi; Panel B: Downstairs Flat essentials",
        },
        siteSurvey: {
          scheduledDate: "2026-12-09",
          scheduledWindow: "09:00 AM – 11:00 AM",
          technicianName: "Andre Reid",
          lyfelynkBookingRef: "LYF-SCH-4410",
          verifiedAt: "2026-12-09T11:30:00Z",
          measuredRoofAreaSqFt: 845,
          actualShadePct: 4,
          panelBreakerNotes: "Both 100A sub-panels healthy; space available for dual ATS isolation.",
          technicalSignOff: true,
        },
        predictedDailyKwh: 31.4,
        actualDailyKwh: 30.8,
        warrantyStatus: "10-yr Inverter / 10-yr Battery / 25-yr Panels (Active upon commissioning)",
        consolidatedIntoPoIds: [],
      },
      {
        id: "qt_1002",
        referenceCode: "SPK-2026-1002",
        globalCustomerId: "sb_usr_01J9M4K8BIZ002",
        customerName: "Blue Mountain Dental Clinic",
        customerEmail: "ops@bmdental.example.com",
        customerPhone: "876-555-0198",
        channel: "assisted_sales",
        advisorName: "Devon Grant",
        createdAt: "2026-12-09T10:05:00Z",
        status: "confirmed",
        confirmationPath: "customer_po_credit",
        confirmationNote: "Approved corporate PO #BMD-2026-091 under 30-day credit terms.",
        confirmedAt: "2026-12-10T09:40:00Z",
        selectedTier: "full",
        selectedPackage: {
          tier: "full",
          label: "Full Target System",
          tagline: "Complete current + planned load coverage with maximum backup autonomy.",
          inverterKw: 10,
          batteryKwh: 15.4,
          solarKw: 8.8,
          panelCount: 16,
          estimatedBackupHours: 18,
          coveragePct: 100,
          monthlySavingsJmd: 79200,
          equipmentTotalJmd: q2Items.reduce((s, i) => s + i.lineTotalJmd, 0),
          electricalAndInstallJmd: 406000,
          totalJmd: q2Items.reduce((s, i) => s + i.lineTotalJmd, 0) + 406000,
          supportedAppliances: ["2× 12,000 BTU Inverter AC", "Clinic compressor & autoclave backup", "Reception & IT"],
          expansionPlan: [],
          items: q2Items,
        },
        roof: {
          parish: "St. Catherine",
          roofType: "Zinc / Metal Seam",
          roofAreaSqFt: 1100,
          shadeLevel: "Clear",
          slope: "Optimal (10°-20°)",
          roofPhotoName: "clinic-roof-drone.jpg",
        },
        electrical: {
          buildingType: "Commercial",
          metersCount: 1,
          panelsCount: 1,
          phaseType: "Single-Phase (120/240V)",
          mainBreakerAmps: 200,
          criticalCircuitsPerPanel: "Treatment rooms 1-3, sterilization bay, server rack, 2x AC",
        },
        siteSurvey: {
          scheduledDate: "2026-12-09",
          scheduledWindow: "02:00 PM – 04:00 PM",
          technicianName: "Andre Reid",
          lyfelynkBookingRef: "LYF-SCH-4418",
          verifiedAt: "2026-12-09T15:45:00Z",
          measuredRoofAreaSqFt: 1140,
          actualShadePct: 2,
          panelBreakerNotes: "Clean 200A commercial panel; surge arrestor upgrade included.",
          technicalSignOff: true,
        },
        predictedDailyKwh: 43.2,
        warrantyStatus: "Pending installation",
        consolidatedIntoPoIds: [],
      },
      {
        id: "qt_1003",
        referenceCode: "SPK-2026-1003",
        globalCustomerId: "sb_usr_01J9M4K8VIP003",
        customerName: "Winston & Evelyn Thomas",
        customerEmail: "w.thomas@example.com",
        customerPhone: "876-555-0115",
        channel: "assisted_sales",
        advisorName: "Devon Grant",
        createdAt: "2026-12-10T11:30:00Z",
        status: "confirmed",
        confirmationPath: "staff_override",
        confirmationNote: "Trusted returning client — authorized override by Monische; pay on delivery.",
        confirmedAt: "2026-12-10T13:15:00Z",
        selectedTier: "starter",
        selectedPackage: {
          tier: "starter",
          label: "Starter System",
          tagline: "Lower upfront cost for essential circuits and daytime savings.",
          inverterKw: 6,
          batteryKwh: 5.1,
          solarKw: 4.4,
          panelCount: 8,
          estimatedBackupHours: 11,
          coveragePct: 72,
          monthlySavingsJmd: 36500,
          equipmentTotalJmd: q3Items.reduce((s, i) => s + i.lineTotalJmd, 0),
          electricalAndInstallJmd: 239000,
          totalJmd: q3Items.reduce((s, i) => s + i.lineTotalJmd, 0) + 239000,
          supportedAppliances: ["1× Refrigerator / Freezer", "1× Water Pressure Pump", "LED Lights, Wi-Fi & Security"],
          expansionPlan: [
            {
              phase: "Phase 2",
              addition: "Add 1× 5.12 kWh battery",
              estimatedCostJmd: 295000,
              benefit: "Extra overnight backup for bedroom AC.",
            },
          ],
          items: q3Items,
        },
        roof: {
          parish: "Manchester (Mandeville)",
          roofType: "Shingle",
          roofAreaSqFt: 640,
          shadeLevel: "Partial Tree Shade",
          slope: "Optimal (10°-20°)",
        },
        electrical: {
          buildingType: "Single-Family",
          metersCount: 1,
          panelsCount: 1,
          phaseType: "Single-Phase (120/240V)",
          mainBreakerAmps: 100,
          criticalCircuitsPerPanel: "Fridge, pump, living room lights, Wi-Fi, medical CPAP outlet",
        },
        siteSurvey: {
          scheduledDate: "2026-12-10",
          scheduledWindow: "10:00 AM – 12:00 PM",
          technicianName: "Andre Reid",
          lyfelynkBookingRef: "LYF-SCH-4425",
          verifiedAt: "2026-12-10T11:50:00Z",
          measuredRoofAreaSqFt: 660,
          actualShadePct: 12,
          panelBreakerNotes: "South-facing roof clears mango tree by 10am; 100A panel verified.",
          technicalSignOff: true,
        },
        predictedDailyKwh: 17.8,
        warrantyStatus: "Pending installation",
        consolidatedIntoPoIds: [],
      },
      {
        id: "qt_1004",
        referenceCode: "SPK-2026-1004",
        globalCustomerId: "sb_usr_01J9M4K8NEW004",
        customerName: "Keisha Brown",
        customerEmail: "keisha.brown@example.com",
        customerPhone: "876-555-0177",
        channel: "self_service",
        createdAt: "2026-12-11T08:45:00Z",
        status: "site_visit_scheduled",
        selectedTier: "future_ready",
        selectedPackage: {
          tier: "future_ready",
          label: "Future-Ready Expandable",
          tagline: "Oversized 10 kW inverter now, with phased battery and panel room later.",
          recommended: true,
          inverterKw: 10,
          batteryKwh: 10.2,
          solarKw: 6.6,
          panelCount: 12,
          estimatedBackupHours: 13,
          coveragePct: 89,
          monthlySavingsJmd: 54900,
          equipmentTotalJmd: q1Items.reduce((s, i) => s + i.lineTotalJmd, 0),
          electricalAndInstallJmd: 373000,
          totalJmd: q1Items.reduce((s, i) => s + i.lineTotalJmd, 0) + 373000,
          supportedAppliances: ["1× 18,000 BTU Inverter AC", "1× Refrigerator / Freezer", "Home office & security"],
          expansionPlan: [],
          items: q1Items,
        },
        roof: {
          parish: "Portland",
          roofType: "Concrete Slab",
          roofAreaSqFt: 760,
          shadeLevel: "Partial Tree Shade",
          slope: "Flat",
          roofPhotoName: "port-antonio-roof.jpg",
        },
        electrical: {
          buildingType: "Single-Family",
          metersCount: 1,
          panelsCount: 1,
          phaseType: "Single-Phase (120/240V)",
          mainBreakerAmps: 150,
          criticalCircuitsPerPanel: "Kitchen, office, master AC, security cameras",
        },
        siteSurvey: {
          scheduledDate: "2026-12-13",
          scheduledWindow: "09:00 AM – 11:00 AM",
          technicianName: "Andre Reid",
          lyfelynkBookingRef: "LYF-SCH-4431",
        },
        predictedDailyKwh: 26.5,
        warrantyStatus: "Awaiting site verification",
        consolidatedIntoPoIds: [],
      },
    ],
    purchaseOrders: [],
    lyfelynkEvents: [
      {
        id: "evt_01",
        eventType: "schedule.confirmed",
        receivedAt: "2026-12-11T09:10:00Z",
        summary: "Lyfelynk confirmed technician Andre Reid for site visit SPK-2026-1004 (LYF-SCH-4431).",
      },
    ],
  };
}

function ensureStore(): SpaarkDatabase {
  if (!fs.existsSync(/*turbopackIgnore: true*/ DATA_DIR)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(/*turbopackIgnore: true*/ STORE_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(/*turbopackIgnore: true*/ STORE_PATH, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
  try {
    const raw = fs.readFileSync(/*turbopackIgnore: true*/ STORE_PATH, "utf8");
    return JSON.parse(raw) as SpaarkDatabase;
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(/*turbopackIgnore: true*/ STORE_PATH, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
}

export function readDatabase(): SpaarkDatabase {
  return ensureStore();
}

export function writeDatabase(db: SpaarkDatabase): void {
  if (!fs.existsSync(/*turbopackIgnore: true*/ DATA_DIR)) {
    fs.mkdirSync(/*turbopackIgnore: true*/ DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(/*turbopackIgnore: true*/ STORE_PATH, JSON.stringify(db, null, 2), "utf8");
}
