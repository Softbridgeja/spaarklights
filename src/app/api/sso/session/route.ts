import { NextRequest, NextResponse } from "next/server";
import {
  getDemoIdentity,
  listDemoIdentities,
  signSessionToken,
  SSO_COOKIE_NAME,
  UserRole,
  verifySessionToken,
} from "@/lib/sso";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SSO_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  return NextResponse.json({
    authenticated: Boolean(session),
    session,
    availableRoles: listDemoIdentities(),
  });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { role?: UserRole };
  const role: UserRole =
    body.role && ["customer", "sales", "technician", "purchasing", "supplier"].includes(body.role)
      ? body.role
      : "customer";

  const identity = getDemoIdentity(role);
  const token = signSessionToken(identity);
  const response = NextResponse.json({ authenticated: true, session: identity });
  response.cookies.set(SSO_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false, session: null });
  response.cookies.set(SSO_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
