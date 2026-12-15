import { NextResponse } from "next/server";

export async function GET() {
  const issuer = process.env.NEXT_PUBLIC_APP_URL || "https://spaarklights.com";
  return NextResponse.json({
    issuer,
    authorization_endpoint: `${issuer}/api/sso/authorize`,
    token_endpoint: `${issuer}/api/sso/token`,
    userinfo_endpoint: `${issuer}/api/sso/userinfo`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code"],
    code_challenge_methods_supported: ["S256"],
    scopes_supported: [
      "openid",
      "profile",
      "email",
      "spaark:quotes",
      "spaark:sales",
      "spaark:survey",
      "spaark:purchasing",
      "lyfelynk:schedule",
      "lyfelynk:provider",
      "softbooks:sync",
    ],
    claims_supported: ["sub", "global_customer_id", "email", "name", "role", "linked_apps"],
  });
}
