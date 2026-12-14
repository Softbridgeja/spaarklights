import { NextResponse } from "next/server";
import pdf from "pdf-parse/lib/pdf-parse.js";
import { recognize } from "tesseract.js";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

function numberFrom(value?: string): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value.replace(/[$,\s]/g, ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function firstNumber(text: string, patterns: RegExp[]): number | undefined {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    const value = numberFrom(match?.[1]);
    if (value) return value;
  }
}

function extractBillFields(text: string) {
  const normalized = text.replace(/\r/g, "\n").replace(/[ \t]+/g, " ");

  const monthlyKwh = firstNumber(normalized, [
    /(?:total\s+)?(?:billed\s+)?(?:energy\s+)?(?:usage|consumption|units?\s+used|kwh\s+used|total\s+kwh)[^\d]{0,35}([\d,]+(?:\.\d+)?)\s*(?:kwh)?/i,
    /([\d,]+(?:\.\d+)?)\s*kwh\b/i,
  ]);
  const monthlyBillJmd = firstNumber(normalized, [
    /(?:total\s+amount\s+due|amount\s+due|amount\s+payable|total\s+current\s+charges|current\s+charges|current\s+bill|total\s+due)[^\d]{0,35}(?:j\$|jmd|\$)?\s*([\d,]+(?:\.\d{1,2})?)/i,
    /(?:j\$|jmd)\s*([\d,]+(?:\.\d{1,2})?)/i,
  ]);
  let billingDays = firstNumber(normalized, [
    /(?:billing\s+(?:period|cycle)|days\s+billed|no\.?\s*of\s*days|number\s+of\s+days)[^\d]{0,25}(\d{2})\s*(?:days?)?/i,
    /(\d{2})\s*days?\b/i,
  ]);
  if (billingDays && (billingDays < 15 || billingDays > 65)) billingDays = undefined;

  const explicitRate = firstNumber(normalized, [
    /(?:energy|electricity|utility)\s+rate[^\d]{0,20}(?:j\$|jmd|\$)?\s*([\d,.]+)\s*(?:\/|per)?\s*kwh/i,
    /(?:j\$|jmd|\$)\s*([\d,.]+)\s*(?:\/|per)\s*kwh/i,
  ]);
  const jmdPerKwh =
    explicitRate && explicitRate >= 20 && explicitRate <= 150
      ? explicitRate
      : monthlyBillJmd && monthlyKwh
        ? Number((monthlyBillJmd / monthlyKwh).toFixed(2))
        : undefined;

  const found = [monthlyKwh, monthlyBillJmd, billingDays].filter(Boolean).length;
  return {
    monthlyKwh,
    monthlyBillJmd,
    billingDays: billingDays ?? 30,
    jmdPerKwh:
      jmdPerKwh && jmdPerKwh >= 20 && jmdPerKwh <= 150 ? jmdPerKwh : undefined,
    confidence: found >= 3 ? "high" : found === 2 ? "medium" : "low",
  };
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("bill");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a PDF, JPG, or PNG electricity bill." }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "The bill must be 10 MB or smaller." }, { status: 413 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let text = "";
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      text = (await pdf(buffer)).text;
      if (text.trim().length < 30) {
        return NextResponse.json(
          { error: "This PDF appears to be scanned. Upload a clear JPG or PNG photo instead." },
          { status: 422 }
        );
      }
    } else if (file.type.startsWith("image/")) {
      const result = await recognize(buffer, "eng");
      text = result.data.text;
    } else {
      return NextResponse.json({ error: "Only PDF, JPG, and PNG bills are supported." }, { status: 415 });
    }

    const extracted = extractBillFields(text);
    if (!extracted.monthlyKwh && !extracted.monthlyBillJmd) {
      return NextResponse.json(
        { error: "SPAARK could not find the bill amount or kWh usage. Enter them manually or try a clearer image." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      extracted,
      message: "Bill read successfully. Confirm the extracted values before continuing.",
    });
  } catch {
    return NextResponse.json(
      { error: "SPAARK could not read this bill. Try a clearer image or enter the values manually." },
      { status: 500 }
    );
  }
}
