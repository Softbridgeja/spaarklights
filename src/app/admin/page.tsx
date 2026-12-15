"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Link2,
  Mail,
  Shield,
  UserMinus,
  UserPlus,
  UserCheck,
} from "lucide-react";
import type { AuditEvent, TeamMember, TeamPermissions, TeamRole } from "@/lib/store";

const ROLE_LABELS: Record<TeamRole, string> = {
  admin: "Administrator",
  sales: "Sales Advisor",
  technician: "Field Technician",
  purchasing: "Purchasing",
  supplier_manager: "Supplier Manager",
};

const PERMISSION_LABELS: { key: keyof TeamPermissions; label: string }[] = [
  { key: "canAccessInbox", label: "Inbox access" },
  { key: "canViewAllCustomerEmails", label: "All customer emails" },
  { key: "canManageQuotes", label: "Quotes & sales" },
  { key: "canVerifySiteSurveys", label: "Site surveys" },
  { key: "canConfirmProjects", label: "Confirm projects" },
  { key: "canConsolidatePurchasing", label: "Purchasing POs" },
  { key: "canManageTeam", label: "Admin & team" },
];

export default function AdminPortalPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEvent[]>([]);
  const [autoProvisionMode, setAutoProvisionMode] = useState<string>("queued_for_orangehost_cpanel");
  const [fullName, setFullName] = useState("");
  const [emailPrefix, setEmailPrefix] = useState("");
  const [role, setRole] = useState<TeamRole>("sales");
  const [linkLyfelynk, setLinkLyfelynk] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/admin/team");
    const data = await res.json();
    setMembers(data.teamMembers || []);
    setAuditLog(data.auditLog || []);
    if (data.orangehostConfig?.autoProvisionMode) {
      setAutoProvisionMode(data.orangehostConfig.autoProvisionMode);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const res = await fetch("/api/admin/team");
      const data = await res.json();
      if (!cancelled) {
        setMembers(data.teamMembers || []);
        setAuditLog(data.auditLog || []);
        if (data.orangehostConfig?.autoProvisionMode) {
          setAutoProvisionMode(data.orangehostConfig.autoProvisionMode);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const previewSlug = (emailPrefix || fullName)
    .trim()
    .toLowerCase()
    .replace(/@spaarklights\.com$/i, "")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");

  async function handleCreateMember(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) return;
    setBusyId("create");
    setBanner(null);
    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          emailPrefix: emailPrefix || undefined,
          role,
          linkLyfelynk,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFullName("");
        setEmailPrefix("");
        setBanner(
          `Created ${data.member.fullName} (${data.member.email}). Mailbox is queued for OrangeHost provisioning and ready to verify.`
        );
        await refresh();
      } else {
        setBanner(data.error || "Could not create team member.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function patchMember(memberId: string, payload: Record<string, unknown>, message: string) {
    setBusyId(memberId);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId, ...payload }),
      });
      const data = await res.json();
      if (res.ok) {
        setBanner(message);
        await refresh();
      } else {
        setBanner(data.error || "Update failed.");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="app-page">
      <div className="page-shell">
        <span className="eyebrow">SPAARK Admin Portal</span>
        <h1 className="section-title !text-4xl sm:!text-5xl">
          Team accounts, `@spaarklights.com` mailboxes &amp; permissions.
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--text-muted)]">
          Onboard SPAARK team members with automatic `@spaarklights.com` addresses, control role and inbox permissions, manage Softbridge Account verification and Lyfelynk linking, and revoke access immediately when someone leaves.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-[#f0d28b] bg-[#fff8e6] px-4 py-3 text-xs text-[#6a4808]">
          <Mail size={16} className="shrink-0" />
          <span>
            <strong>OrangeHost mailbox bridge:</strong>{" "}
            {autoProvisionMode === "cpanel_api_connected"
              ? "Connected to OrangeHost cPanel API for automated mailbox provisioning."
              : "New @spaarklights.com addresses are auto-assigned and queued for OrangeHost cPanel creation (add ORANGEHOST_CPANEL_API_TOKEN to automate live creation)."}
          </span>
        </div>

        {banner && (
          <div className="mt-4 rounded-2xl border border-[#9bb9e8] bg-[#edf4ff] px-4 py-3 text-sm font-semibold text-[#174b9b]">
            {banner}
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_1.45fr]">
          <div className="space-y-6">
            <section className="card p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <UserPlus size={18} className="text-[#1e63d6]" /> Add SPAARK Team Member
              </h2>
              <form onSubmit={handleCreateMember} className="mt-4 space-y-4">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Full Name
                  </label>
                  <input
                    className="input mt-1"
                    placeholder="e.g. Danielle Morrison"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Mailbox Prefix (optional)
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      className="input"
                      placeholder="auto from name"
                      value={emailPrefix}
                      onChange={(e) => setEmailPrefix(e.target.value)}
                    />
                    <span className="shrink-0 font-mono text-xs font-semibold text-[var(--text-muted)]">
                      @spaarklights.com
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-xs text-[#1e63d6]">
                    Assigned address: {previewSlug || "team.member"}@spaarklights.com
                  </p>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Role
                  </label>
                  <select
                    className="input mt-1"
                    value={role}
                    onChange={(e) => setRole(e.target.value as TeamRole)}
                  >
                    {Object.entries(ROLE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[var(--text)]">
                  <input
                    type="checkbox"
                    checked={linkLyfelynk}
                    onChange={(e) => setLinkLyfelynk(e.target.checked)}
                  />
                  Link Softbridge Account to Lyfelynk provider workspace
                </label>
                <button
                  type="submit"
                  disabled={busyId === "create"}
                  className="button-primary w-full"
                >
                  {busyId === "create" ? "Creating account..." : "Create team account & queue mailbox"}
                </button>
              </form>
            </section>

            <section className="card p-6">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <ClipboardList size={17} className="text-[#1e63d6]" /> Permission &amp; Email Audit Trail
              </h2>
              <div className="mt-4 space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {auditLog.map((evt) => (
                  <div
                    key={evt.id}
                    className="rounded-xl border border-[var(--border)] bg-[#f8f9fc] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#1e63d6]">{evt.action}</span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {new Date(evt.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--text)]">{evt.detail}</p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      Actor: {evt.actorEmail} · Target: {evt.target}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Shield size={18} className="text-[#1e63d6]" /> Active &amp; Deactivated Team ({members.length})
              </h2>
            </div>

            {members.map((member) => {
              const isDeactivated = member.status === "deactivated";
              return (
                <article
                  key={member.id}
                  className={`card p-5 sm:p-6 ${isDeactivated ? "opacity-75" : ""}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-[var(--text)]">{member.fullName}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                            isDeactivated
                              ? "bg-[#fdecec] text-[#a32020]"
                              : "bg-[#e7f0ff] text-[#174b9b]"
                          }`}
                        >
                          {member.status}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            member.mailboxStatus === "active_orangehost"
                              ? "bg-[#e7f0ff] text-[#174b9b]"
                              : member.mailboxStatus === "pending_orangehost_provision"
                                ? "bg-[#fff0c7] text-[#75500a]"
                                : "bg-[#f1f3f7] text-[#647188]"
                          }`}
                        >
                          Mailbox:{" "}
                          {member.mailboxStatus === "active_orangehost"
                            ? "Active on OrangeHost"
                            : member.mailboxStatus === "pending_orangehost_provision"
                              ? "Pending OrangeHost Provision"
                              : "Revoked"}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs font-semibold text-[#1e63d6]">
                        {member.email} · {member.globalUserId}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        className="input !min-h-9 !w-auto !py-1 text-xs"
                        value={member.role}
                        disabled={busyId === member.id || isDeactivated}
                        onChange={(e) =>
                          patchMember(
                            member.id,
                            { action: "update_role", role: e.target.value },
                            `Updated ${member.fullName}'s role to ${ROLE_LABELS[e.target.value as TeamRole]}.`
                          )
                        }
                      >
                        {Object.entries(ROLE_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>

                      {isDeactivated ? (
                        <button
                          type="button"
                          disabled={busyId === member.id}
                          onClick={() =>
                            patchMember(
                              member.id,
                              { action: "set_status", status: "active" },
                              `Reactivated ${member.fullName} and queued mailbox restoration.`
                            )
                          }
                          className="button-secondary !min-h-9 !px-3 text-xs"
                        >
                          <UserCheck size={14} /> Reactivate
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === member.id}
                          onClick={() =>
                            patchMember(
                              member.id,
                              { action: "set_status", status: "deactivated" },
                              `Deactivated ${member.fullName} and revoked SPAARK inbox & mailbox access.`
                            )
                          }
                          className="button-secondary !min-h-9 !border-[#e4b4b4] !px-3 text-xs !text-[#9e2626]"
                        >
                          <UserMinus size={14} /> Deactivate &amp; revoke
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                    {member.emailVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#edf4ff] px-2.5 py-1 font-semibold text-[#174b9b]">
                        <CheckCircle2 size={13} /> SSO Email Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === member.id}
                        onClick={() =>
                          patchMember(
                            member.id,
                            { action: "verify_email" },
                            `Verified Softbridge Account email for ${member.email}.`
                          )
                        }
                        className="rounded-full border border-[#f0d28b] bg-[#fff8e6] px-2.5 py-1 font-semibold text-[#75500a]"
                      >
                        Mark SSO Email Verified
                      </button>
                    )}

                    {member.mailboxStatus === "pending_orangehost_provision" && !isDeactivated && (
                      <button
                        type="button"
                        disabled={busyId === member.id}
                        onClick={() =>
                          patchMember(
                            member.id,
                            { action: "mark_mailbox_provisioned" },
                            `Marked ${member.email} as active on OrangeHost.`
                          )
                        }
                        className="rounded-full border border-[#9bb9e8] bg-white px-2.5 py-1 font-semibold text-[#1e63d6]"
                      >
                        Mark OrangeHost Mailbox Active
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === member.id}
                      onClick={() =>
                        patchMember(
                          member.id,
                          { action: "toggle_linked_app", app: "lyfelynk" },
                          `Updated Lyfelynk link for ${member.fullName}.`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-white px-2.5 py-1 font-semibold text-[var(--text)]"
                    >
                      <Link2 size={12} /> Lyfelynk: {member.linkedApps.lyfelynk ? "Linked" : "Off"}
                    </button>

                    <button
                      type="button"
                      disabled={busyId === member.id}
                      onClick={() =>
                        patchMember(
                          member.id,
                          { action: "toggle_linked_app", app: "softbooks" },
                          `Updated Softbooks link for ${member.fullName}.`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-white px-2.5 py-1 font-semibold text-[var(--text)]"
                    >
                      <Link2 size={12} /> Softbooks: {member.linkedApps.softbooks ? "Linked" : "Phase 2"}
                    </button>
                  </div>

                  <div className="mt-4 border-t border-[var(--border)] pt-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Granular Workspace &amp; Inbox Permissions
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {PERMISSION_LABELS.map(({ key, label }) => {
                        const enabled = member.permissions[key];
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={busyId === member.id || isDeactivated}
                            onClick={() =>
                              patchMember(
                                member.id,
                                {
                                  action: "update_permissions",
                                  permissions: { [key]: !enabled },
                                },
                                `Updated "${label}" permission for ${member.fullName}.`
                              )
                            }
                            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                              enabled
                                ? "border-[var(--primary-action)] bg-[#edf4ff] text-[#174b9b]"
                                : "border-[var(--border)] bg-white text-[var(--text-muted)]"
                            }`}
                          >
                            {enabled ? "✓ " : "+ "}
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
}
