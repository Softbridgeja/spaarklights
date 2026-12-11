import { NextRequest, NextResponse } from "next/server";
import { exchangeAuthorizationCode, signSessionToken } from "@/lib/sso";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      grant_type?: string;
      code?: string;
      client_id?: string;
      redirect_uri?: string;
      code_verifier?: string;
    };

    if (body.grant_type !== "authorization_code" || !body.code || !body.client_id || !body.redirect_uri) {
      return NextResponse.json(
        { error: "invalid_request", error_description: "Missing required OAuth2 authorization_code fields." },
        { status: 400 }
      );
    }

    const identity = exchangeAuthorizationCode({
      code: body.code,
      clientId: body.client_id,
      redirectUri: body.redirect_uri,
      codeVerifier: body.code_verifier,
    });

    if (!identity) {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "Authorization code is invalid, expired, or PKCE mismatch." },
        { status: 400 }
      );
    }

    const accessToken = signSessionToken(identity);
    return NextResponse.json({
      token_type: "Bearer",
      expires_in: 43200,
      access_token: accessToken,
      id_token: accessToken,
      scope: identity.consentScopes.join(" "),
      global_customer_id: identity.globalCustomerId,
    });
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
}
