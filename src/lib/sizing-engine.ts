export type ServiceType = "solar" | "electrical" | "ac";

export interface ApplianceTemplate {
  id: string;
  name: string;
  category: "Cooling" | "Kitchen" | "Water & Laundry" | "Living & Work" | "Future & Heavy";
  defaultWatts: number;
  surgeFactor: number;
  defaultHoursPerDay: number;
  essential: boolean;
  plainExplanation: string;
}

export interface SelectedAppliance {
  id: string;
  quantity: number;
  hoursPerDay: number;
  customWatts?: number;
  plannedForFuture?: boolean;
}

export interface ParishClimateProfile {
  parish: string;
  peakSunHours: number;
  rainfallLevel: "Low" | "Moderate" | "High";
  weatherDerate: number;
  note: string;
}

export interface RoofAssessmentInput {
  parish: string;
  roofType: "Concrete Slab" | "Zinc / Metal Seam" | "Shingle" | "Tile";
  roofAreaSqFt: number;
  shadeLevel: "Clear" | "Partial Tree Shade" | "Heavy Shade";
  slope: "Flat" | "Optimal (10°-20°)" | "Steep (>25°)";
  roofPhotoName?: string;
}

export interface ElectricalSetupInput {
  buildingType: "Single-Family" | "Two-Family" | "Multi-Unit (3+)" | "Commercial";
  metersCount: number;
  panelsCount: number;
  phaseType: "Single-Phase (120/240V)" | "Three-Phase (208/415V)";
  mainBreakerAmps: number;
  criticalCircuitsPerPanel: string;
}

export type FulfillmentType = "stock" | "special_order";

export interface SupplierOffer {
  supplierId: string;
  supplierName: string;
  unitCostJmd: number;
  leadTimeDays: number;
  warrantyYears: number;
  inStockQty: number;
  volumeDiscountThreshold: number;
  volumeDiscountPct: number;
}

export interface CatalogItem {
  sku: string;
  name: string;
  category: "Inverters" | "Batteries" | "Solar Panels" | "Electrical & Protection" | "Air Conditioning" | "Mounting & Labor";
  fulfillment: FulfillmentType;
  stockOnHand: number;
  reservedQty: number;
  alreadyOrderedQty: number;
  unitPriceJmd: number;
  preferredSupplierId: string;
  offers: SupplierOffer[];
}

export interface PackageLineItem {
  sku: string;
  name: string;
  category: CatalogItem["category"];
  quantity: number;
  unitPriceJmd: number;
  lineTotalJmd: number;
  fulfillment: FulfillmentType;
  preferredSupplierId: string;
}

export interface ExpansionPhase {
  phase: string;
  addition: string;
  estimatedCostJmd: number;
  benefit: string;
}

export interface ElectricityBillInput {
  enabled: boolean;
  monthlyBillJmd?: number;
  monthlyKwh?: number;
  billingDays?: number;
  jmdPerKwh?: number;
  futureGrowthPct?: number;
  billFileName?: string;
}

export interface SizedPackage {
  tier: "starter" | "future_ready" | "full";
  label: string;
  tagline: string;
  recommended?: boolean;
  inverterKw: number;
  batteryKwh: number;
  solarKw: number;
  panelCount: number;
  estimatedBackupHours: number;
  coveragePct: number;
  monthlySavingsJmd: number;
  estimatedPaybackYears?: number;
  equipmentTotalJmd: number;
  electricalAndInstallJmd: number;
  totalJmd: number;
  supportedAppliances: string[];
  expansionPlan: ExpansionPhase[];
  items: PackageLineItem[];
}

export interface SizingResult {
  inputMode: "appliances" | "electricity_bill";
  derivedMonthlyKwh?: number;
  derivedRateJmd?: number;
  currentPeakKw: number;
  futurePeakKw: number;
  currentDailyKwh: number;
  futureDailyKwh: number;
  effectiveSunHours: number;
  roofConfidencePct: number;
  roofNotes: string[];
  electricalNotes: string[];
  packages: SizedPackage[];
}

export const APPLIANCE_CATALOG: ApplianceTemplate[] = [
  {
    id: "ac-12k",
    name: "12,000 BTU Inverter AC",
    category: "Cooling",
    defaultWatts: 950,
    surgeFactor: 1.2,
    defaultHoursPerDay: 8,
    essential: false,
    plainExplanation: "Bedroom-sized inverter unit; runs efficiently after initial cooldown.",
  },
  {
    id: "ac-18k",
    name: "18,000 BTU Inverter AC",
    category: "Cooling",
    defaultWatts: 1450,
    surgeFactor: 1.2,
    defaultHoursPerDay: 6,
    essential: false,
    plainExplanation: "Living room or large master bedroom cooling unit.",
  },
  {
    id: "ac-24k",
    name: "24,000 BTU Inverter AC",
    category: "Cooling",
    defaultWatts: 1950,
    surgeFactor: 1.25,
    defaultHoursPerDay: 5,
    essential: false,
    plainExplanation: "Open-plan living area or small commercial space cooling.",
  },
  {
    id: "fridge",
    name: "Refrigerator / Freezer",
    category: "Kitchen",
    defaultWatts: 180,
    surgeFactor: 2.2,
    defaultHoursPerDay: 14,
    essential: true,
    plainExplanation: "Cycles on and off through the day to keep food cold continuously.",
  },
  {
    id: "electric-stove",
    name: "Electric Stove / Oven",
    category: "Kitchen",
    defaultWatts: 2800,
    surgeFactor: 1.0,
    defaultHoursPerDay: 1.5,
    essential: false,
    plainExplanation: "High peak power draw while cooking; important for inverter sizing.",
  },
  {
    id: "microwave",
    name: "Microwave / Kettle",
    category: "Kitchen",
    defaultWatts: 1200,
    surgeFactor: 1.0,
    defaultHoursPerDay: 0.5,
    essential: false,
    plainExplanation: "Short bursts of power during meal preparation.",
  },
  {
    id: "water-pump",
    name: "Water Pressure Pump (0.75 HP)",
    category: "Water & Laundry",
    defaultWatts: 750,
    surgeFactor: 2.4,
    defaultHoursPerDay: 1.5,
    essential: true,
    plainExplanation: "Keeps household water flowing during grid outages.",
  },
  {
    id: "washer",
    name: "Washing Machine",
    category: "Water & Laundry",
    defaultWatts: 650,
    surgeFactor: 1.5,
    defaultHoursPerDay: 1,
    essential: false,
    plainExplanation: "Best run during peak daylight hours when solar panels produce most.",
  },
  {
    id: "lights-wifi",
    name: "LED Lights, Wi-Fi & Security",
    category: "Living & Work",
    defaultWatts: 250,
    surgeFactor: 1.0,
    defaultHoursPerDay: 12,
    essential: true,
    plainExplanation: "Core lighting, internet router, cameras, and phone charging.",
  },
  {
    id: "tv-office",
    name: "TVs & Home Office",
    category: "Living & Work",
    defaultWatts: 380,
    surgeFactor: 1.1,
    defaultHoursPerDay: 8,
    essential: true,
    plainExplanation: "Computers, monitors, smart TVs, and fans.",
  },
  {
    id: "water-heater",
    name: "Electric Water Heater",
    category: "Future & Heavy",
    defaultWatts: 3000,
    surgeFactor: 1.0,
    defaultHoursPerDay: 1.5,
    essential: false,
    plainExplanation: "Heavy resistive load; often put on a timer or solar-only schedule.",
  },
  {
    id: "ev-charger",
    name: "EV Home Charger (Level 2)",
    category: "Future & Heavy",
    defaultWatts: 3600,
    surgeFactor: 1.0,
    defaultHoursPerDay: 3,
    essential: false,
    plainExplanation: "Future-proofing for electric vehicles; benefits from a 10 kW+ inverter.",
  },
];

export const PARISH_PROFILES: ParishClimateProfile[] = [
  {
    parish: "Kingston & St. Andrew",
    peakSunHours: 5.4,
    rainfallLevel: "Low",
    weatherDerate: 0.96,
    note: "Strong solar irradiance year-round with dry coastal microclimates.",
  },
  {
    parish: "St. Catherine",
    peakSunHours: 5.5,
    rainfallLevel: "Low",
    weatherDerate: 0.97,
    note: "High sun hours across Portmore, Spanish Town, and Old Harbour.",
  },
  {
    parish: "St. James (Montego Bay)",
    peakSunHours: 5.3,
    rainfallLevel: "Moderate",
    weatherDerate: 0.94,
    note: "Good solar yield; coastal salt-mist protection recommended for mounting.",
  },
  {
    parish: "Manchester (Mandeville)",
    peakSunHours: 4.8,
    rainfallLevel: "Moderate",
    weatherDerate: 0.9,
    note: "Cooler hills improve panel efficiency but afternoon cloud cover lowers peak hours.",
  },
  {
    parish: "St. Ann (Ocho Rios)",
    peakSunHours: 5.0,
    rainfallLevel: "Moderate",
    weatherDerate: 0.92,
    note: "Balanced irradiance with seasonal tropical showers.",
  },
  {
    parish: "Portland",
    peakSunHours: 4.3,
    rainfallLevel: "High",
    weatherDerate: 0.84,
    note: "Higher rainfall and cloud cover; extra panel capacity and battery buffer recommended.",
  },
  {
    parish: "Clarendon",
    peakSunHours: 5.5,
    rainfallLevel: "Low",
    weatherDerate: 0.97,
    note: "Excellent dry-plain irradiance ideal for solar generation.",
  },
];

export const CATALOG_ITEMS: CatalogItem[] = [
  {
    sku: "INV-6KW-HYB",
    name: "6 kW Hybrid Split-Phase Inverter",
    category: "Inverters",
    fulfillment: "stock",
    stockOnHand: 4,
    reservedQty: 1,
    alreadyOrderedQty: 0,
    unitPriceJmd: 315000,
    preferredSupplierId: "sup-solaris",
    offers: [
      {
        supplierId: "sup-solaris",
        supplierName: "Solaris Caribbean Distributors",
        unitCostJmd: 245000,
        leadTimeDays: 3,
        warrantyYears: 5,
        inStockQty: 14,
        volumeDiscountThreshold: 5,
        volumeDiscountPct: 6,
      },
      {
        supplierId: "sup-apex-energy",
        supplierName: "Apex Energy Imports",
        unitCostJmd: 238000,
        leadTimeDays: 10,
        warrantyYears: 5,
        inStockQty: 8,
        volumeDiscountThreshold: 4,
        volumeDiscountPct: 8,
      },
    ],
  },
  {
    sku: "INV-10KW-HYB",
    name: "10 kW Hybrid Expandable Inverter",
    category: "Inverters",
    fulfillment: "special_order",
    stockOnHand: 2,
    reservedQty: 1,
    alreadyOrderedQty: 1,
    unitPriceJmd: 465000,
    preferredSupplierId: "sup-solaris",
    offers: [
      {
        supplierId: "sup-solaris",
        supplierName: "Solaris Caribbean Distributors",
        unitCostJmd: 368000,
        leadTimeDays: 5,
        warrantyYears: 10,
        inStockQty: 9,
        volumeDiscountThreshold: 3,
        volumeDiscountPct: 7,
      },
      {
        supplierId: "sup-apex-energy",
        supplierName: "Apex Energy Imports",
        unitCostJmd: 352000,
        leadTimeDays: 12,
        warrantyYears: 7,
        inStockQty: 6,
        volumeDiscountThreshold: 3,
        volumeDiscountPct: 9,
      },
    ],
  },
  {
    sku: "INV-15KW-3PH",
    name: "15 kW High-Capacity Hybrid Inverter",
    category: "Inverters",
    fulfillment: "special_order",
    stockOnHand: 1,
    reservedQty: 0,
    alreadyOrderedQty: 0,
    unitPriceJmd: 685000,
    preferredSupplierId: "sup-apex-energy",
    offers: [
      {
        supplierId: "sup-apex-energy",
        supplierName: "Apex Energy Imports",
        unitCostJmd: 540000,
        leadTimeDays: 9,
        warrantyYears: 10,
        inStockQty: 5,
        volumeDiscountThreshold: 2,
        volumeDiscountPct: 6,
      },
      {
        supplierId: "sup-solaris",
        supplierName: "Solaris Caribbean Distributors",
        unitCostJmd: 565000,
        leadTimeDays: 4,
        warrantyYears: 10,
        inStockQty: 3,
        volumeDiscountThreshold: 2,
        volumeDiscountPct: 5,
      },
    ],
  },
  {
    sku: "BAT-5KWH-LFP",
    name: "5.12 kWh LiFePO4 Wall Battery",
    category: "Batteries",
    fulfillment: "special_order",
    stockOnHand: 5,
    reservedQty: 2,
    alreadyOrderedQty: 2,
    unitPriceJmd: 275000,
    preferredSupplierId: "sup-voltpack",
    offers: [
      {
        supplierId: "sup-voltpack",
        supplierName: "VoltPack Storage JA",
        unitCostJmd: 212000,
        leadTimeDays: 4,
        warrantyYears: 10,
        inStockQty: 28,
        volumeDiscountThreshold: 6,
        volumeDiscountPct: 8,
      },
      {
        supplierId: "sup-solaris",
        supplierName: "Solaris Caribbean Distributors",
        unitCostJmd: 224000,
        leadTimeDays: 3,
        warrantyYears: 10,
        inStockQty: 12,
        volumeDiscountThreshold: 6,
        volumeDiscountPct: 5,
      },
    ],
  },
  {
    sku: "PAN-550W-MONO",
    name: "550W Tier-1 Bifacial Solar Panel",
    category: "Solar Panels",
    fulfillment: "special_order",
    stockOnHand: 24,
    reservedQty: 12,
    alreadyOrderedQty: 10,
    unitPriceJmd: 42000,
    preferredSupplierId: "sup-sungrid",
    offers: [
      {
        supplierId: "sup-sungrid",
        supplierName: "SunGrid Wholesale",
        unitCostJmd: 31500,
        leadTimeDays: 5,
        warrantyYears: 25,
        inStockQty: 180,
        volumeDiscountThreshold: 20,
        volumeDiscountPct: 9,
      },
      {
        supplierId: "sup-solaris",
        supplierName: "Solaris Caribbean Distributors",
        unitCostJmd: 33200,
        leadTimeDays: 2,
        warrantyYears: 25,
        inStockQty: 90,
        volumeDiscountThreshold: 20,
        volumeDiscountPct: 6,
      },
    ],
  },
  {
    sku: "ELC-PANEL-KIT",
    name: "Distribution Panel Transfer & Surge Kit (Per Panel)",
    category: "Electrical & Protection",
    fulfillment: "stock",
    stockOnHand: 9,
    reservedQty: 2,
    alreadyOrderedQty: 0,
    unitPriceJmd: 92000,
    preferredSupplierId: "sup-kingston-elec",
    offers: [
      {
        supplierId: "sup-kingston-elec",
        supplierName: "Kingston Electrical Supply House",
        unitCostJmd: 68000,
        leadTimeDays: 1,
        warrantyYears: 2,
        inStockQty: 35,
        volumeDiscountThreshold: 5,
        volumeDiscountPct: 7,
      },
      {
        supplierId: "sup-island-wire",
        supplierName: "Island Wire & Switchgear",
        unitCostJmd: 71000,
        leadTimeDays: 2,
        warrantyYears: 3,
        inStockQty: 20,
        volumeDiscountThreshold: 4,
        volumeDiscountPct: 5,
      },
    ],
  },
  {
    sku: "AC-12K-INV",
    name: "12,000 BTU High-SEER Inverter AC Package",
    category: "Air Conditioning",
    fulfillment: "stock",
    stockOnHand: 6,
    reservedQty: 1,
    alreadyOrderedQty: 0,
    unitPriceJmd: 148000,
    preferredSupplierId: "sup-coolbreeze",
    offers: [
      {
        supplierId: "sup-coolbreeze",
        supplierName: "CoolBreeze HVAC Supply",
        unitCostJmd: 112000,
        leadTimeDays: 2,
        warrantyYears: 5,
        inStockQty: 22,
        volumeDiscountThreshold: 4,
        volumeDiscountPct: 6,
      },
    ],
  },
  {
    sku: "MNT-BOS-KIT",
    name: "Roof Racking, DC Cabling & Weatherproofing Kit",
    category: "Mounting & Labor",
    fulfillment: "stock",
    stockOnHand: 15,
    reservedQty: 3,
    alreadyOrderedQty: 0,
    unitPriceJmd: 125000,
    preferredSupplierId: "sup-kingston-elec",
    offers: [
      {
        supplierId: "sup-kingston-elec",
        supplierName: "Kingston Electrical Supply House",
        unitCostJmd: 92000,
        leadTimeDays: 1,
        warrantyYears: 10,
        inStockQty: 40,
        volumeDiscountThreshold: 5,
        volumeDiscountPct: 6,
      },
    ],
  },
];

export function formatJmd(amount: number): string {
  return `J$${Math.round(amount).toLocaleString("en-US")}`;
}

function getCatalogItem(sku: string): CatalogItem {
  const found = CATALOG_ITEMS.find((item) => item.sku === sku);
  if (!found) {
    throw new Error(`Missing catalog item ${sku}`);
  }
  return found;
}

function makeLine(sku: string, quantity: number): PackageLineItem {
  const item = getCatalogItem(sku);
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

export function calculateSystemSizing(params: {
  services: ServiceType[];
  appliances: SelectedAppliance[];
  roof: RoofAssessmentInput;
  electrical: ElectricalSetupInput;
  bill?: ElectricityBillInput;
}): SizingResult {
  const { services, appliances, roof, electrical, bill } = params;

  const climate =
    PARISH_PROFILES.find((p) => p.parish === roof.parish) ?? PARISH_PROFILES[0];

  const shadeFactor =
    roof.shadeLevel === "Clear"
      ? 1.0
      : roof.shadeLevel === "Partial Tree Shade"
        ? 0.86
        : 0.7;

  const slopeFactor =
    roof.slope === "Optimal (10°-20°)"
      ? 1.0
      : roof.slope === "Flat"
        ? 0.94
        : 0.9;

  const effectiveSunHours = Number(
    (climate.peakSunHours * climate.weatherDerate * shadeFactor * slopeFactor).toFixed(2)
  );

  let currentPeakWatts = 0;
  let futurePeakWatts = 0;
  let currentDailyWh = 0;
  let futureDailyWh = 0;

  const activeDetails = appliances
    .filter((entry) => entry.quantity > 0)
    .map((entry) => {
      const template = APPLIANCE_CATALOG.find((a) => a.id === entry.id);
      if (!template) return null;
      const watts = entry.customWatts && entry.customWatts > 0 ? entry.customWatts : template.defaultWatts;
      const dailyWh = watts * entry.quantity * entry.hoursPerDay;
      const peakW = watts * entry.quantity * 0.78;
      if (entry.plannedForFuture) {
        futurePeakWatts += peakW;
        futureDailyWh += dailyWh;
      } else {
        currentPeakWatts += peakW;
        currentDailyWh += dailyWh;
      }
      return { template, entry, watts, dailyWh, peakW };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  let currentPeakKw = Math.max(1.8, Number((currentPeakWatts / 1000).toFixed(2)));
  let futurePeakKw = Number(((currentPeakWatts + futurePeakWatts) / 1000).toFixed(2));
  let currentDailyKwh = Math.max(5.5, Number((currentDailyWh / 1000).toFixed(1)));
  let futureDailyKwh = Number(((currentDailyWh + futureDailyWh) / 1000).toFixed(1));

  const usingBill = Boolean(bill?.enabled && ((bill.monthlyBillJmd ?? 0) > 0 || (bill.monthlyKwh ?? 0) > 0));
  const rateJmd = Math.max(25, bill?.jmdPerKwh || 58);
  let derivedMonthlyKwh: number | undefined;

  if (usingBill && bill) {
    const billingDays = Math.max(15, Math.min(65, bill.billingDays || 30));
    const monthlyKwh =
      bill.monthlyKwh && bill.monthlyKwh > 0
        ? bill.monthlyKwh
        : (bill.monthlyBillJmd || 0) / rateJmd;
    derivedMonthlyKwh = Math.round(monthlyKwh);
    const growthFactor = 1 + Math.max(0, Math.min(100, bill.futureGrowthPct ?? 20)) / 100;
    currentDailyKwh = Math.max(5.5, Number((monthlyKwh / billingDays).toFixed(1)));
    futureDailyKwh = Number((currentDailyKwh * growthFactor).toFixed(1));
    currentPeakKw = Math.max(2.2, Number((currentDailyKwh / 5.8).toFixed(2)));
    futurePeakKw = Math.max(currentPeakKw, Number((futureDailyKwh / 5.4).toFixed(2)));
  }

  const roofConfidencePct = Math.min(
    94,
    Math.max(
      62,
      (roof.roofPhotoName ? 84 : 72) +
        (roof.shadeLevel === "Clear" ? 8 : roof.shadeLevel === "Partial Tree Shade" ? 0 : -6) +
        (roof.roofAreaSqFt >= 450 ? 2 : -4)
    )
  );

  const roofNotes: string[] = [
    `${climate.parish}: ${climate.peakSunHours} base sun hrs/day (${climate.rainfallLevel.toLowerCase()} rainfall).`,
    `Adjusted yield is ${effectiveSunHours} effective sun hrs/day after ${roof.shadeLevel.toLowerCase()} and ${roof.slope.toLowerCase()} roof factors.`,
  ];
  if (roof.roofPhotoName) {
    roofNotes.push(`Uploaded roof photo "${roof.roofPhotoName}" queued for technician layout verification.`);
  } else {
    roofNotes.push("No roof photo attached yet — confidence increases once a photo or site visit is completed.");
  }

  const extraPanels = Math.max(1, electrical.panelsCount);
  const electricalNotes: string[] = [
    `${electrical.buildingType} with ${electrical.metersCount} meter(s) and ${extraPanels} distribution panel(s).`,
    `${electrical.phaseType} service (${electrical.mainBreakerAmps}A main breaker).`,
  ];
  if (extraPanels > 1) {
    electricalNotes.push(
      `Requires separate transfer protection, sub-feeds, and circuit isolation across ${extraPanels} panels.`
    );
  }
  if (electrical.phaseType.startsWith("Three-Phase")) {
    electricalNotes.push("Three-phase balance verification required during electrician site visit.");
  }

  const electricalBaseLabor =
    145000 +
    (extraPanels - 1) * 78000 +
    (electrical.phaseType.startsWith("Three-Phase") ? 95000 : 0) +
    (services.includes("ac") ? 55000 : 0);

  const acUnitsNeeded = services.includes("ac")
    ? Math.max(
        1,
        appliances
          .filter((a) => a.id.startsWith("ac-") && !a.plannedForFuture)
          .reduce((sum, a) => sum + a.quantity, 0)
      )
    : 0;

  const buildPackage = (
    tier: SizedPackage["tier"],
    label: string,
    tagline: string,
    inverterSku: string,
    inverterKw: number,
    batteryModules: number,
    panelCount: number,
    coveragePct: number,
    recommended: boolean,
    expansionPlan: ExpansionPhase[]
  ): SizedPackage => {
    const items: PackageLineItem[] = [
      makeLine(inverterSku, 1),
      makeLine("BAT-5KWH-LFP", batteryModules),
      makeLine("PAN-550W-MONO", panelCount),
      makeLine("ELC-PANEL-KIT", extraPanels),
      makeLine("MNT-BOS-KIT", Math.max(1, Math.ceil(panelCount / 10))),
    ];
    if (acUnitsNeeded > 0) {
      items.push(makeLine("AC-12K-INV", acUnitsNeeded));
    }

    const equipmentTotalJmd = items.reduce((sum, line) => sum + line.lineTotalJmd, 0);
    const installCost = electricalBaseLabor + panelCount * 9500 + batteryModules * 18000;
    const totalJmd = equipmentTotalJmd + installCost;
    const batteryKwh = Number((batteryModules * 5.12).toFixed(1));
    const solarKw = Number(((panelCount * 550) / 1000).toFixed(2));
    const hourlyAvgKw = Math.max(0.55, currentDailyKwh / 24);
    const estimatedBackupHours = Math.min(28, Math.round((batteryKwh * 0.85) / hourlyAvgKw));
    const rawSavings = Math.round(solarKw * effectiveSunHours * 30 * rateJmd * (coveragePct / 100));
    const monthlySavingsJmd =
      usingBill && bill?.monthlyBillJmd && bill.monthlyBillJmd > 0
        ? Math.min(Math.round(bill.monthlyBillJmd * (coveragePct / 100)), rawSavings)
        : rawSavings;
    const estimatedPaybackYears = Number(
      (totalJmd / Math.max(1, monthlySavingsJmd * 12)).toFixed(1)
    );

    const supportedAppliances = usingBill
      ? [
          `Offsets ~${coveragePct}% of your ${derivedMonthlyKwh ?? Math.round(currentDailyKwh * 30)} kWh/mo electricity bill`,
          `Daily target: ~${currentDailyKwh} kWh/day (${bill?.billingDays || 30}-day billing cycle)`,
          bill?.billFileName
            ? `Attached bill "${bill.billFileName}" queued for technician verification`
            : "Exact breaker & peak-surge check confirmed during site visit",
        ]
      : activeDetails
          .filter((d) => {
            if (tier === "starter") return d.template.essential || d.watts <= 1000;
            if (tier === "future_ready") return !d.entry.plannedForFuture || d.watts <= 2000;
            return true;
          })
          .map((d) => `${d.entry.quantity}× ${d.template.name}`);

    return {
      tier,
      label,
      tagline,
      recommended,
      inverterKw,
      batteryKwh,
      solarKw,
      panelCount,
      estimatedBackupHours,
      coveragePct,
      monthlySavingsJmd,
      estimatedPaybackYears,
      equipmentTotalJmd,
      electricalAndInstallJmd: installCost,
      totalJmd,
      supportedAppliances:
        supportedAppliances.length > 0
          ? supportedAppliances
          : ["Core lighting, Wi-Fi, fridge, and essential sockets"],
      expansionPlan,
      items,
    };
  };

  const starterPanels = Math.max(6, Math.min(12, Math.ceil((currentDailyKwh * 0.65) / (effectiveSunHours * 0.55))));
  const starterBatteries = Math.max(1, Math.min(2, Math.ceil((currentDailyKwh * 0.35) / 5.12)));

  const futureInverterSku =
    futurePeakKw > 9.5 || electrical.phaseType.startsWith("Three-Phase")
      ? "INV-15KW-3PH"
      : "INV-10KW-HYB";
  const futureInverterKw = futureInverterSku === "INV-15KW-3PH" ? 15 : 10;
  const futurePanels = Math.max(
    starterPanels + 4,
    Math.ceil((currentDailyKwh * 0.95) / (effectiveSunHours * 0.55))
  );
  const futureBatteries = Math.max(2, Math.ceil((currentDailyKwh * 0.55) / 5.12));

  const fullInverterSku =
    futurePeakKw > 8.5 || electrical.phaseType.startsWith("Three-Phase")
      ? "INV-15KW-3PH"
      : "INV-10KW-HYB";
  const fullInverterKw = fullInverterSku === "INV-15KW-3PH" ? 15 : 10;
  const fullPanels = Math.max(
    futurePanels + 4,
    Math.ceil((futureDailyKwh * 1.15) / (effectiveSunHours * 0.55))
  );
  const fullBatteries = Math.max(futureBatteries + 1, Math.ceil((futureDailyKwh * 0.8) / 5.12));

  const packages: SizedPackage[] = [
    buildPackage(
      "starter",
      "Starter System",
      "Lower upfront cost for essential circuits and daytime savings.",
      "INV-6KW-HYB",
      6,
      starterBatteries,
      starterPanels,
      68,
      false,
      [
        {
          phase: "Phase 2 (6–12 mos)",
          addition: "Add 1× 5.12 kWh LiFePO4 battery",
          estimatedCostJmd: 295000,
          benefit: "Extends overnight backup by ~6 hours.",
        },
        {
          phase: "Note",
          addition: "6 kW inverter limit",
          estimatedCostJmd: 0,
          benefit: "Adding heavy future loads later would require upgrading the inverter.",
        },
      ]
    ),
    buildPackage(
      "future_ready",
      "Future-Ready Expandable",
      `Oversized ${futureInverterKw} kW inverter now, with phased battery and panel room later.`,
      futureInverterSku,
      futureInverterKw,
      futureBatteries,
      futurePanels,
      91,
      true,
      [
        {
          phase: "Phase 2 (Year 1–2)",
          addition: "Add 1× 5.12 kWh battery module",
          estimatedCostJmd: 293000,
          benefit: "Covers overnight AC + planned future appliances without changing the inverter.",
        },
        {
          phase: "Phase 3 (Year 2–3)",
          addition: "Add 4× 550W panels (2.2 kW)",
          estimatedCostJmd: 206000,
          benefit: "Offsets additional ACs, water heater, or EV charging.",
        },
      ]
    ),
    buildPackage(
      "full",
      "Full Target System",
      "Complete current + planned load coverage with maximum backup autonomy.",
      fullInverterSku,
      fullInverterKw,
      fullBatteries,
      fullPanels,
      100,
      false,
      [
        {
          phase: "Included Today",
          addition: "All current & planned appliances sized upfront",
          estimatedCostJmd: 0,
          benefit: "Single installation visit, maximum bill offset, and highest overnight autonomy.",
        },
      ]
    ),
  ];

  return {
    inputMode: usingBill ? "electricity_bill" : "appliances",
    derivedMonthlyKwh,
    derivedRateJmd: rateJmd,
    currentPeakKw,
    futurePeakKw,
    currentDailyKwh,
    futureDailyKwh,
    effectiveSunHours,
    roofConfidencePct,
    roofNotes,
    electricalNotes,
    packages,
  };
}
