import { NextRequest, NextResponse } from "next/server";
import {
  getDemoIdentity,
  issueAuthorizationCode,
  SSO_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/sso";

const ALLOWED_CLIENTS = new Set([
  "spaark-web",
  "lyfelynk-odoo",
  "lyfelynk-flutter",
  "softbooks-web",
]);

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const clientId = sp.get("client_id") || "";
  const redirectUri = sp.get("redirect_uri") || "";
  const state = sp.get("state") || "";
  const scope = sp.get("scope") || "openid profile email";
  const codeChallenge = sp.get("code_challenge") || undefined;

  if (!ALLOWED_CLIENTS.has(clientId) || !redirectUri) {
    return NextResponse.json(
      { error: "invalid_request", error_description: "Unknown client_id or missing redirect_uri." },
      { status: 400 }
    );
  }

  const identity =
    verifySessionToken(request.cookies.get(SSO_COOKIE_NAME)?.value) ||
    getDemoIdentity("customer");

  const code = issueAuthorizationCode({
    clientId,
    redirectUri,
    scope,
    codeChallenge,
    identity,
  });

  if (sp.get("mode") === "json") {
    return NextResponse.json({
      code,
      state,
      redirect_uri: redirectUri,
      global_customer_id: identity.globalCustomerId,
    });
  }

  const target = new URL(redirectUri);
  target.searchParams.set("code", code);
  if (state) target.searchParams.set("state", state);
  return NextResponse.redirect(target);
}
