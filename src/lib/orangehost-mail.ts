import crypto from "crypto";
import nodemailer from "nodemailer";
import { ImapFlow } from "imapflow";

export function isCpanelConfigured(): boolean {
  return Boolean(
    process.env.ORANGEHOST_CPANEL_HOST &&
      process.env.ORANGEHOST_CPANEL_USER &&
      process.env.ORANGEHOST_CPANEL_API_TOKEN
  );
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SPAARK_SMTP_HOST &&
      process.env.SPAARK_SMTP_USER &&
      process.env.SPAARK_SMTP_PASS
  );
}

async function callCpanelUapi(
  moduleName: string,
  funcName: string,
  params: Record<string, string> = {}
): Promise<{ status: number; data?: unknown; errors?: string[] | null }> {
  const host = (process.env.ORANGEHOST_CPANEL_HOST || "").replace(/\/+$/, "");
  const user = process.env.ORANGEHOST_CPANEL_USER || "";
  const token = process.env.ORANGEHOST_CPANEL_API_TOKEN || "";

  const qs = new URLSearchParams(params).toString();
  const url = `${host}/execute/${moduleName}/${funcName}${qs ? `?${qs}` : ""}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `cpanel ${user}:${token}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    return { status: 0, errors: [`cPanel HTTP ${res.status}`] };
  }
  return (await res.json()) as { status: number; data?: unknown; errors?: string[] | null };
}

export async function provisionOrangehostMailbox(
  email: string,
  quotaMb = 1024
): Promise<{ ok: boolean; alreadyExisted?: boolean; error?: string }> {
  if (!isCpanelConfigured()) {
    return { ok: false, error: "OrangeHost cPanel API token is not configured." };
  }
  const [localPart, domain] = email.split("@");
  if (!localPart || !domain) {
    return { ok: false, error: "Invalid email address." };
  }

  try {
    const listRes = await callCpanelUapi("Email", "list_pops");
    const existing = Array.isArray(listRes.data)
      ? (listRes.data as { email?: string }[]).some(
          (p) => p.email?.toLowerCase() === email.toLowerCase()
        )
      : false;
    if (existing) {
      return { ok: true, alreadyExisted: true };
    }

    const randomPassword = `Spk!${crypto.randomBytes(14).toString("base64url")}9a`;
    const addRes = await callCpanelUapi("Email", "add_pop", {
      email: localPart,
      domain,
      password: randomPassword,
      quota: String(Math.max(250, Math.min(10240, quotaMb))),
    });
    if (addRes.status === 1) {
      return { ok: true, alreadyExisted: false };
    }
    return {
      ok: false,
      error: addRes.errors?.join("; ") || "cPanel add_pop returned status 0.",
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "cPanel request failed." };
  }
}

export async function suspendOrangehostMailbox(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isCpanelConfigured()) {
    return { ok: false, error: "OrangeHost cPanel API token is not configured." };
  }
  try {
    await callCpanelUapi("Email", "suspend_login", { email });
    await callCpanelUapi("Email", "suspend_incoming", { email });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to suspend mailbox." };
  }
}

export async function unsuspendOrangehostMailbox(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isCpanelConfigured()) {
    return { ok: false, error: "OrangeHost cPanel API token is not configured." };
  }
  try {
    await callCpanelUapi("Email", "unsuspend_login", { email });
    await callCpanelUapi("Email", "unsuspend_incoming", { email });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to restore mailbox." };
  }
}

export async function sendSpaarkEmail(params: {
  fromName: string;
  replyToEmail: string;
  toEmail: string;
  subject: string;
  body: string;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  if (!isSmtpConfigured()) {
    return { ok: false, error: "SMTP credentials are not configured." };
  }

  const host = process.env.SPAARK_SMTP_HOST!;
  const port = Number(process.env.SPAARK_SMTP_PORT || "465");
  const user = process.env.SPAARK_SMTP_USER!;
  const pass = process.env.SPAARK_SMTP_PASS!;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const info = await transporter.sendMail({
      from: `"${params.fromName} — SPAARK Lights Electric" <${user}>`,
      replyTo: params.replyToEmail,
      to: params.toEmail,
      subject: params.subject,
      text: params.body,
    });

    return { ok: true, messageId: info.messageId };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "SMTP delivery failed." };
  }
}

export interface SyncedInboundMessage {
  messageId: string;
  fromName: string;
  fromEmail: string;
  toEmail: string;
  subject: string;
  body: string;
  sentAt: string;
}

function extractPlainTextFromRaw(raw: string): string {
  const splitIdx = raw.indexOf("\r\n\r\n");
  const bodyPart = splitIdx >= 0 ? raw.slice(splitIdx + 4) : raw;
  const cleaned = bodyPart
    .replace(/=\r?\n/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+\n/g, "\n")
    .trim();
  return cleaned.slice(0, 3000) || "(Empty email body)";
}

export async function fetchRecentIncomingEmails(
  limit = 15
): Promise<{ ok: boolean; messages: SyncedInboundMessage[]; error?: string }> {
  if (!isSmtpConfigured()) {
    return { ok: false, messages: [], error: "IMAP credentials are not configured." };
  }

  const host = process.env.SPAARK_IMAP_HOST || process.env.SPAARK_SMTP_HOST!;
  const port = Number(process.env.SPAARK_IMAP_PORT || "993");
  const user = process.env.SPAARK_SMTP_USER!;
  const pass = process.env.SPAARK_SMTP_PASS!;

  const client = new ImapFlow({
    host,
    port,
    secure: port === 993,
    auth: { user, pass },
    logger: false,
  });

  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    const messages: SyncedInboundMessage[] = [];
    try {
      const total = client.mailbox ? client.mailbox.exists : 0;
      if (total > 0) {
        const startSeq = Math.max(1, total - limit + 1);
        for await (const msg of client.fetch(`${startSeq}:${total}`, {
          envelope: true,
          source: true,
        })) {
          const env = msg.envelope;
          const fromEntry = env?.from?.[0];
          const toEntry = env?.to?.[0];
          const fromEmail = fromEntry?.address || "unknown@sender";
          const fromName = fromEntry?.name || fromEmail;
          const toEmail = toEntry?.address || user;
          const subject = env?.subject || "(No subject)";
          const messageId = env?.messageId || `imap-${msg.uid}`;
          const sentAt = env?.date ? new Date(env.date).toISOString() : new Date().toISOString();
          const rawText = msg.source ? msg.source.toString("utf8") : "";

          messages.push({
            messageId,
            fromName,
            fromEmail,
            toEmail,
            subject,
            body: extractPlainTextFromRaw(rawText),
            sentAt,
          });
        }
      }
    } finally {
      lock.release();
    }
    await client.logout();
    return { ok: true, messages };
  } catch (err) {
    try {
      await client.logout();
    } catch {
      // ignore
    }
    return {
      ok: false,
      messages: [],
      error: err instanceof Error ? err.message : "IMAP sync failed.",
    };
  }
}
