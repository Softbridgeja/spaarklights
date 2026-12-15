import { NextRequest, NextResponse } from "next/server";
import { CATALOG_ITEMS } from "@/lib/sizing-engine";
import {
  ConsolidatedPoLine,
  ConsolidatedPurchaseOrder,
  readDatabase,
  writeDatabase,
} from "@/lib/store";

interface ConsolidateRequest {
  quoteIds: string[];
  supplierOverrides?: Record<string, string>;
  quantityOverrides?: Record<string, number>;
  createOrders?: boolean;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ConsolidateRequest;
    const db = readDatabase();

    const selectedQuotes = db.quotes.filter(
      (q) => body.quoteIds?.includes(q.id) && q.status === "confirmed"
    );

    if (selectedQuotes.length === 0) {
      return NextResponse.json(
        { error: "Select at least one confirmed project to consolidate." },
        { status: 400 }
      );
    }

    const aggregated = new Map<
      string,
      {
        sku: string;
        totalRequired: number;
        allocations: { quoteId: string; referenceCode: string; customerName: string; quantity: number }[];
      }
    >();

    for (const quote of selectedQuotes) {
      for (const item of quote.selectedPackage.items) {
        const current = aggregated.get(item.sku) || {
          sku: item.sku,
          totalRequired: 0,
          allocations: [],
        };
        current.totalRequired += item.quantity;
        current.allocations.push({
          quoteId: quote.id,
          referenceCode: quote.referenceCode,
          customerName: quote.customerName,
          quantity: item.quantity,
        });
        aggregated.set(item.sku, current);
      }
    }

    const summaryLines = Array.from(aggregated.values()).map((entry) => {
      const catalog = CATALOG_ITEMS.find((c) => c.sku === entry.sku)!;
      const availableStock = Math.max(0, catalog.stockOnHand - catalog.reservedQty);
      const stockToReserve =
        catalog.fulfillment === "stock" ? Math.min(availableStock, entry.totalRequired) : 0;
      const defaultRemaining = Math.max(
        0,
        entry.totalRequired - stockToReserve - catalog.alreadyOrderedQty
      );
      const quantityToBuy =
        body.quantityOverrides && typeof body.quantityOverrides[entry.sku] === "number"
          ? Math.max(0, body.quantityOverrides[entry.sku])
          : defaultRemaining;

      const selectedSupplierId =
        body.supplierOverrides?.[entry.sku] || catalog.preferredSupplierId;
      const offer =
        catalog.offers.find((o) => o.supplierId === selectedSupplierId) ?? catalog.offers[0];

      const discountPct =
        quantityToBuy >= offer.volumeDiscountThreshold ? offer.volumeDiscountPct : 0;
      const effectiveUnitCost = Math.round(offer.unitCostJmd * (1 - discountPct / 100));

      return {
        sku: catalog.sku,
        name: catalog.name,
        category: catalog.category,
        fulfillment: catalog.fulfillment,
        totalRequired: entry.totalRequired,
        stockOnHand: catalog.stockOnHand,
        reservedQty: catalog.reservedQty,
        alreadyOrderedQty: catalog.alreadyOrderedQty,
        stockToReserve,
        quantityToBuy,
        selectedSupplierId: offer.supplierId,
        selectedSupplierName: offer.supplierName,
        unitCostJmd: effectiveUnitCost,
        discountPct,
        leadTimeDays: offer.leadTimeDays,
        warrantyYears: offer.warrantyYears,
        lineTotalJmd: effectiveUnitCost * quantityToBuy,
        offers: catalog.offers,
        projectAllocations: entry.allocations,
      };
    });

    if (!body.createOrders) {
      return NextResponse.json({
        selectedProjects: selectedQuotes.map((q) => ({
          id: q.id,
          referenceCode: q.referenceCode,
          customerName: q.customerName,
          confirmationPath: q.confirmationPath,
        })),
        lines: summaryLines,
      });
    }

    const bySupplier = new Map<string, typeof summaryLines>();
    for (const line of summaryLines) {
      if (line.quantityToBuy <= 0) continue;
      const group = bySupplier.get(line.selectedSupplierId) || [];
      group.push(line);
      bySupplier.set(line.selectedSupplierId, group);
    }

    const createdOrders: ConsolidatedPurchaseOrder[] = [];
    for (const [supplierId, lines] of bySupplier.entries()) {
      const poSeq = 500 + db.purchaseOrders.length + createdOrders.length + 1;
      const poId = `po_${poSeq}`;
      const poLines: ConsolidatedPoLine[] = lines.map((l) => ({
        sku: l.sku,
        name: l.name,
        category: l.category,
        quantityToBuy: l.quantityToBuy,
        unitCostJmd: l.unitCostJmd,
        discountPct: l.discountPct,
        lineTotalJmd: l.lineTotalJmd,
        projectAllocations: l.projectAllocations,
      }));
      const order: ConsolidatedPurchaseOrder = {
        id: poId,
        poNumber: `PO-SPK-2026-${poSeq}`,
        supplierId,
        supplierName: lines[0].selectedSupplierName,
        createdAt: new Date().toISOString(),
        status: "sent_to_supplier",
        leadTimeDays: Math.max(...lines.map((l) => l.leadTimeDays)),
        totalCostJmd: poLines.reduce((sum, l) => sum + l.lineTotalJmd, 0),
        sourceQuoteIds: selectedQuotes.map((q) => q.id),
        lines: poLines,
      };
      createdOrders.push(order);
      db.purchaseOrders.unshift(order);
    }

    for (const quote of selectedQuotes) {
      for (const po of createdOrders) {
        if (!quote.consolidatedIntoPoIds.includes(po.poNumber)) {
          quote.consolidatedIntoPoIds.push(po.poNumber);
        }
      }
    }

    writeDatabase(db);
    return NextResponse.json({
      createdOrders,
      lines: summaryLines,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to consolidate materials" },
      { status: 400 }
    );
  }
}
