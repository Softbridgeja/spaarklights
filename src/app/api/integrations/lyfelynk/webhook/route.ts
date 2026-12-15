import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/sso";
import { readDatabase, writeDatabase } from "@/lib/store";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-softbridge-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as {
      eventType: string;
      referenceCode?: string;
      bookingRef?: string;
      summary?: string;
    };

    const db = readDatabase();
    db.lyfelynkEvents.unshift({
      id: `evt_${Date.now()}`,
      eventType: payload.eventType || "lyfelynk.event",
      receivedAt: new Date().toISOString(),
      summary:
        payload.summary ||
        `Received ${payload.eventType} for ${payload.referenceCode || "unlinked project"}.`,
    });

    if (payload.referenceCode && payload.bookingRef) {
      const quote = db.quotes.find((q) => q.referenceCode === payload.referenceCode);
      if (quote) {
        quote.siteSurvey.lyfelynkBookingRef = payload.bookingRef;
      }
    }

    writeDatabase(db);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Malformed JSON payload" }, { status: 400 });
  }
}
