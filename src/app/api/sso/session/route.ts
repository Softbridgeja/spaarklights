import { NextRequest, NextResponse } from "next/server";
import {
  getDemoIdentity,
  listDemoIdentities,
  signSessionToken,
  SoftbridgeIdentity,
  SSO_COOKIE_NAME,
  UserRole,
  verifySessionToken,
} from "@/lib/sso";
import { readDatabase } from "@/lib/store";

const VALID_ROLES: UserRole[] = [
  "admin",
  "customer",
  "sales",
  "technician",
  "purchasing",
  "supplier",
];

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SSO_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const db = readDatabase();

  return NextResponse.json({
    authenticated: Boolean(session),
    session,
    availableRoles: listDemoIdentities(),
    teamAccounts: db.teamMembers.map((m) => ({
      id: m.id,
      globalUserId: m.globalUserId,
      fullName: m.fullName,
      email: m.email,
      role: m.role,
      status: m.status,
      emailVerified: m.emailVerified,
      mailboxStatus: m.mailboxStatus,
      linkedApps: m.linkedApps,
    })),
  });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { role?: UserRole; memberId?: string };
  let identity: SoftbridgeIdentity;

  if (body.memberId) {
    const db = readDatabase();
    const member = db.teamMembers.find((m) => m.id === body.memberId);
    if (!member) {
      return NextResponse.json({ error: "Team account not found." }, { status: 404 });
    }
    if (member.status === "deactivated") {
      return NextResponse.json(
        { error: "This SPAARK team account has been deactivated and cannot sign in." },
        { status: 403 }
      );
    }
    const mappedRole: UserRole =
      member.role === "supplier_manager" ? "purchasing" : member.role;
    const scopes = ["openid", "profile", "email"];
    if (member.permissions.canManageTeam) scopes.push("spaark:admin");
    if (member.permissions.canAccessInbox) scopes.push("spaark:inbox");
    if (member.permissions.canManageQuotes) scopes.push("spaark:sales");
    if (member.permissions.canVerifySiteSurveys) scopes.push("spaark:survey");
    if (member.permissions.canConsolidatePurchasing) scopes.push("spaark:purchasing");
    if (member.linkedApps.lyfelynk) scopes.push("lyfelynk:provider");
    if (member.linkedApps.softbooks) scopes.push("softbooks:sync");

    identity = {
      globalCustomerId: member.globalUserId,
      email: member.email,
      fullName: member.fullName,
      role: mappedRole,
      emailVerified: member.emailVerified,
      accountStatus: member.status,
      linkedApps: member.linkedApps,
      consentScopes: scopes,
      issuedAt: new Date().toISOString(),
    };
  } else {
    const role: UserRole =
      body.role && VALID_ROLES.includes(body.role) ? body.role : "customer";
    identity = getDemoIdentity(role);
  }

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
