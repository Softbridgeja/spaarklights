import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getDefaultPermissionsForRole,
  readDatabase,
  TeamMember,
  TeamPermissions,
  TeamRole,
  writeDatabase,
} from "@/lib/store";
import { SSO_COOKIE_NAME, verifySessionToken } from "@/lib/sso";
import {
  isCpanelConfigured,
  provisionOrangehostMailbox,
  suspendOrangehostMailbox,
  unsuspendOrangehostMailbox,
} from "@/lib/orangehost-mail";

const VALID_ROLES: TeamRole[] = [
  "admin",
  "sales",
  "technician",
  "purchasing",
  "supplier_manager",
];

function buildEmailLocalPart(fullName: string, requestedPrefix?: string): string {
  const source = (requestedPrefix || fullName).trim().toLowerCase();
  const slug = source
    .replace(/@spaarklights\.com$/i, "")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");
  return slug || "team.member";
}

function getActorEmail(request: NextRequest): string {
  const token = request.cookies.get(SSO_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  return session?.email || "amunsie@spaarklights.com";
}

export async function GET() {
  const db = readDatabase();
  return NextResponse.json({
    teamMembers: db.teamMembers,
    auditLog: db.auditLog.slice(0, 30),
    orangehostConfig: {
      domain: "spaarklights.com",
      mailHost: "mail.spaarklights.com",
      autoProvisionMode: isCpanelConfigured()
        ? "cpanel_api_connected"
        : "queued_for_orangehost_cpanel",
    },
  });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    fullName?: string;
    emailPrefix?: string;
    role?: TeamRole;
    mailboxQuotaMb?: number;
    linkLyfelynk?: boolean;
  };

  const fullName = body.fullName?.trim();
  if (!fullName) {
    return NextResponse.json({ error: "Full name is required." }, { status: 400 });
  }

  const role: TeamRole =
    body.role && VALID_ROLES.includes(body.role) ? body.role : "sales";

  const db = readDatabase();
  const baseLocal = buildEmailLocalPart(fullName, body.emailPrefix);
  let candidateEmail = `${baseLocal}@spaarklights.com`;
  let suffix = 2;
  while (db.teamMembers.some((m) => m.email.toLowerCase() === candidateEmail.toLowerCase())) {
    candidateEmail = `${baseLocal}${suffix}@spaarklights.com`;
    suffix += 1;
  }

  const now = new Date().toISOString();
  const quotaMb = Math.max(250, Math.min(10240, Number(body.mailboxQuotaMb) || 1024));
  let mailboxStatus: TeamMember["mailboxStatus"] = "pending_orangehost_provision";
  let provisionNote = `queued ${candidateEmail} for OrangeHost mailbox provisioning`;

  if (isCpanelConfigured()) {
    const prov = await provisionOrangehostMailbox(candidateEmail, quotaMb);
    if (prov.ok) {
      mailboxStatus = "active_orangehost";
      provisionNote = prov.alreadyExisted
        ? `linked existing OrangeHost mailbox ${candidateEmail}`
        : `auto-provisioned live OrangeHost mailbox ${candidateEmail}`;
    } else {
      provisionNote = `OrangeHost auto-provision failed (${prov.error}); left queued`;
    }
  }

  const member: TeamMember = {
    id: `tm_${crypto.randomBytes(4).toString("hex")}`,
    globalUserId: `sb_usr_${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
    fullName,
    email: candidateEmail,
    role,
    status: "active",
    emailVerified: false,
    mailboxStatus,
    mailboxQuotaMb: quotaMb,
    permissions: getDefaultPermissionsForRole(role),
    linkedApps: {
      spaark: true,
      lyfelynk: body.linkLyfelynk !== false,
      softbooks: role === "admin" || role === "purchasing",
    },
    createdAt: now,
    lastUpdatedAt: now,
  };

  db.teamMembers.unshift(member);
  db.auditLog.unshift({
    id: `aud_${crypto.randomBytes(4).toString("hex")}`,
    timestamp: now,
    actorEmail: getActorEmail(request),
    action: "team.member_created",
    target: member.email,
    detail: `Created ${role} account (${member.globalUserId}); ${provisionNote}.`,
  });

  writeDatabase(db);
  return NextResponse.json({ member, auditLog: db.auditLog.slice(0, 30) }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const body = (await request.json()) as {
    memberId?: string;
    action?:
      | "update_role"
      | "update_permissions"
      | "set_status"
      | "mark_mailbox_provisioned"
      | "verify_email"
      | "toggle_linked_app";
    role?: TeamRole;
    permissions?: Partial<TeamPermissions>;
    status?: "active" | "invited" | "deactivated";
    app?: "lyfelynk" | "softbooks";
  };

  if (!body.memberId || !body.action) {
    return NextResponse.json({ error: "memberId and action are required." }, { status: 400 });
  }

  const db = readDatabase();
  const member = db.teamMembers.find((m) => m.id === body.memberId);
  if (!member) {
    return NextResponse.json({ error: "Team member not found." }, { status: 404 });
  }

  const now = new Date().toISOString();
  const actorEmail = getActorEmail(request);
  let auditAction = `team.${body.action}`;
  let auditDetail = "";

  if (body.action === "update_role" && body.role && VALID_ROLES.includes(body.role)) {
    member.role = body.role;
    member.permissions = getDefaultPermissionsForRole(body.role);
    auditDetail = `Changed role to ${body.role} and reset permission defaults.`;
  } else if (body.action === "update_permissions" && body.permissions) {
    member.permissions = {
      ...member.permissions,
      ...body.permissions,
    };
    const enabled = Object.entries(member.permissions)
      .filter(([, value]) => value)
      .map(([key]) => key)
      .join(", ");
    auditDetail = `Updated permissions (${enabled || "none"}).`;
  } else if (body.action === "set_status" && body.status) {
    member.status = body.status;
    if (body.status === "deactivated") {
      member.mailboxStatus = "revoked";
      member.permissions.canAccessInbox = false;
      const susp = isCpanelConfigured()
        ? await suspendOrangehostMailbox(member.email)
        : { ok: false };
      auditAction = "team.access_revoked";
      auditDetail = susp.ok
        ? `Deactivated account, revoked SPAARK inbox, and suspended OrangeHost mailbox ${member.email}.`
        : `Deactivated account and revoked SPAARK inbox & mailbox access for ${member.email}.`;
    } else if (body.status === "active" && member.mailboxStatus === "revoked") {
      const unsusp = isCpanelConfigured()
        ? await unsuspendOrangehostMailbox(member.email)
        : { ok: false };
      member.mailboxStatus = unsusp.ok ? "active_orangehost" : "pending_orangehost_provision";
      member.permissions.canAccessInbox = true;
      auditDetail = unsusp.ok
        ? `Reactivated account and unsuspended OrangeHost mailbox ${member.email}.`
        : `Reactivated account and queued mailbox restoration for ${member.email}.`;
    } else {
      auditDetail = `Changed status to ${body.status}.`;
    }
  } else if (body.action === "mark_mailbox_provisioned") {
    if (member.status === "deactivated") {
      return NextResponse.json(
        { error: "Cannot provision mailbox for a deactivated team member." },
        { status: 400 }
      );
    }
    if (isCpanelConfigured()) {
      const prov = await provisionOrangehostMailbox(member.email, member.mailboxQuotaMb);
      if (!prov.ok) {
        return NextResponse.json(
          { error: `OrangeHost cPanel provisioning failed: ${prov.error}` },
          { status: 502 }
        );
      }
    }
    member.mailboxStatus = "active_orangehost";
    auditAction = "mailbox.provisioned";
    auditDetail = `Provisioned & verified active OrangeHost mailbox ${member.email} (${member.mailboxQuotaMb} MB quota).`;
  } else if (body.action === "verify_email") {
    member.emailVerified = true;
    auditAction = "sso.email_verified";
    auditDetail = `Marked Softbridge Account email ${member.email} as verified.`;
  } else if (body.action === "toggle_linked_app" && body.app) {
    member.linkedApps[body.app] = !member.linkedApps[body.app];
    auditAction = "sso.app_link_updated";
    auditDetail = `${member.linkedApps[body.app] ? "Linked" : "Unlinked"} ${body.app} for ${member.globalUserId}.`;
  } else {
    return NextResponse.json({ error: "Unsupported action or missing payload." }, { status: 400 });
  }

  member.lastUpdatedAt = now;
  db.auditLog.unshift({
    id: `aud_${crypto.randomBytes(4).toString("hex")}`,
    timestamp: now,
    actorEmail,
    action: auditAction,
    target: member.email,
    detail: auditDetail,
  });

  writeDatabase(db);
  return NextResponse.json({ member, auditLog: db.auditLog.slice(0, 30) });
}
