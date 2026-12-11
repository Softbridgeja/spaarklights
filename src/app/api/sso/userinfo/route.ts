import { NextRequest, NextResponse } from "next/server";
import { SSO_COOKIE_NAME, verifySessionToken } from "@/lib/sso";

export async function GET(request: NextRequest) {
  const auth = request.headers.get("authorization");
  const bearer = auth?.startsWith("Bearer ") ? auth.slice(7).trim() : undefined;
  const cookieToken = request.cookies.get(SSO_COOKIE_NAME)?.value;
  const identity = verifySessionToken(bearer || cookieToken);

  if (!identity) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    sub: identity.globalCustomerId,
    global_customer_id: identity.globalCustomerId,
    email: identity.email,
    name: identity.fullName,
    role: identity.role,
    linked_apps: identity.linkedApps,
    consent_scopes: identity.consentScopes,
  });
}
