import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { EmailMessage, EmailThread, readDatabase, writeDatabase } from "@/lib/store";
import { SSO_COOKIE_NAME, verifySessionToken } from "@/lib/sso";

function getActorEmail(request: NextRequest): string {
  const token = request.cookies.get(SSO_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  return session?.email || "amunsie@spaarklights.com";
}

export async function GET(request: NextRequest) {
  const db = readDatabase();
  const mailboxFilter = request.nextUrl.searchParams.get("mailbox");

  const activeMailboxes = db.teamMembers.filter(
    (m) => m.status !== "deactivated" && m.permissions.canAccessInbox
  );

  const threads = mailboxFilter
    ? db.emailThreads.filter(
        (t) => t.assignedMemberEmail?.toLowerCase() === mailboxFilter.toLowerCase()
      )
    : db.emailThreads;

  return NextResponse.json({
    threads,
    mailboxes: activeMailboxes,
    quotes: db.quotes.map((q) => ({
      id: q.id,
      referenceCode: q.referenceCode,
      customerName: q.customerName,
      customerEmail: q.customerEmail,
      status: q.status,
    })),
    smtpConnected: Boolean(process.env.SPAARK_SMTP_HOST && process.env.SPAARK_SMTP_USER),
  });
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    subject?: string;
    customerName?: string;
    customerEmail?: string;
    linkedQuoteRef?: string;
    assignedMemberId?: string;
    messageBody?: string;
    direction?: "outbound" | "inbound";
  };

  if (!body.subject?.trim() || !body.customerEmail?.trim() || !body.messageBody?.trim()) {
    return NextResponse.json(
      { error: "Subject, customer email, and message body are required." },
      { status: 400 }
    );
  }

  const db = readDatabase();
  const assignee =
    db.teamMembers.find(
      (m) => m.id === body.assignedMemberId && m.status !== "deactivated" && m.permissions.canAccessInbox
    ) || db.teamMembers.find((m) => m.status === "active" && m.permissions.canAccessInbox);

  if (!assignee) {
    return NextResponse.json({ error: "No active staff mailbox is available." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const direction = body.direction === "inbound" ? "inbound" : "outbound";
  const customerName = body.customerName?.trim() || body.customerEmail.trim();

  const message: EmailMessage = {
    id: `msg_${crypto.randomBytes(4).toString("hex")}`,
    direction,
    fromName: direction === "inbound" ? customerName : assignee.fullName,
    fromEmail: direction === "inbound" ? body.customerEmail.trim() : assignee.email,
    toEmail: direction === "inbound" ? assignee.email : body.customerEmail.trim(),
    body: body.messageBody.trim(),
    sentAt: now,
    sentByMemberId: direction === "outbound" ? assignee.id : undefined,
    deliveryStatus:
      direction === "inbound"
        ? "received"
        : process.env.SPAARK_SMTP_HOST
          ? "sent_logged"
          : "queued_smtp",
  };

  const thread: EmailThread = {
    id: `thr_${crypto.randomBytes(4).toString("hex")}`,
    subject: body.subject.trim(),
    customerName,
    customerEmail: body.customerEmail.trim(),
    linkedQuoteRef: body.linkedQuoteRef?.trim() || undefined,
    assignedMemberId: assignee.id,
    assignedMemberEmail: assignee.email,
    status: direction === "inbound" ? "open" : "waiting_customer",
    updatedAt: now,
    messages: [message],
  };

  db.emailThreads.unshift(thread);
  db.auditLog.unshift({
    id: `aud_${crypto.randomBytes(4).toString("hex")}`,
    timestamp: now,
    actorEmail: getActorEmail(request),
    action: direction === "inbound" ? "inbox.inbound_logged" : "inbox.thread_created",
    target: thread.linkedQuoteRef || thread.customerEmail,
    detail: `${direction === "inbound" ? "Logged inbound email from" : "Started email thread to"} ${thread.customerEmail} (${assignee.email}).`,
  });

  writeDatabase(db);
  return NextResponse.json({ thread }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const body = (await request.json()) as {
    threadId?: string;
    action?: "reply" | "assign" | "link_quote" | "set_status";
    replyBody?: string;
    isInternalNote?: boolean;
    senderMemberId?: string;
    assignedMemberId?: string;
    linkedQuoteRef?: string;
    status?: "open" | "waiting_customer" | "resolved";
  };

  if (!body.threadId || !body.action) {
    return NextResponse.json({ error: "threadId and action are required." }, { status: 400 });
  }

  const db = readDatabase();
  const thread = db.emailThreads.find((t) => t.id === body.threadId);
  if (!thread) {
    return NextResponse.json({ error: "Email thread not found." }, { status: 404 });
  }

  const now = new Date().toISOString();
  const actorEmail = getActorEmail(request);
  let auditDetail = "";

  if (body.action === "reply") {
    if (!body.replyBody?.trim()) {
      return NextResponse.json({ error: "Reply body cannot be empty." }, { status: 400 });
    }
    const sender =
      db.teamMembers.find(
        (m) =>
          m.id === (body.senderMemberId || thread.assignedMemberId) &&
          m.status !== "deactivated" &&
          m.permissions.canAccessInbox
      ) || db.teamMembers.find((m) => m.status === "active" && m.permissions.canAccessInbox);

    if (!sender) {
      return NextResponse.json(
        { error: "Selected sender does not have active inbox access." },
        { status: 403 }
      );
    }

    const msg: EmailMessage = {
      id: `msg_${crypto.randomBytes(4).toString("hex")}`,
      direction: body.isInternalNote ? "internal_note" : "outbound",
      fromName: sender.fullName,
      fromEmail: sender.email,
      toEmail: body.isInternalNote ? "internal@spaarklights.com" : thread.customerEmail,
      body: body.replyBody.trim(),
      sentAt: now,
      sentByMemberId: sender.id,
      deliveryStatus: body.isInternalNote
        ? "sent_logged"
        : process.env.SPAARK_SMTP_HOST
          ? "sent_logged"
          : "queued_smtp",
    };

    thread.messages.push(msg);
    thread.updatedAt = now;
    if (!body.isInternalNote) {
      thread.status = "waiting_customer";
    }
    auditDetail = body.isInternalNote
      ? `Added internal note on ${thread.id} as ${sender.email}.`
      : `Replied to ${thread.customerEmail} from ${sender.email} on ${thread.id}.`;
  } else if (body.action === "assign") {
    const assignee = db.teamMembers.find(
      (m) => m.id === body.assignedMemberId && m.status !== "deactivated" && m.permissions.canAccessInbox
    );
    if (!assignee) {
      return NextResponse.json(
        { error: "Target team member does not have active inbox access." },
        { status: 400 }
      );
    }
    thread.assignedMemberId = assignee.id;
    thread.assignedMemberEmail = assignee.email;
    thread.updatedAt = now;
    auditDetail = `Assigned thread ${thread.id} to ${assignee.email}.`;
  } else if (body.action === "link_quote") {
    thread.linkedQuoteRef = body.linkedQuoteRef?.trim() || undefined;
    thread.updatedAt = now;
    auditDetail = thread.linkedQuoteRef
      ? `Linked thread ${thread.id} to quote ${thread.linkedQuoteRef}.`
      : `Unlinked quote from thread ${thread.id}.`;
  } else if (body.action === "set_status" && body.status) {
    thread.status = body.status;
    thread.updatedAt = now;
    auditDetail = `Marked thread ${thread.id} as ${body.status}.`;
  } else {
    return NextResponse.json({ error: "Unsupported inbox action." }, { status: 400 });
  }

  db.auditLog.unshift({
    id: `aud_${crypto.randomBytes(4).toString("hex")}`,
    timestamp: now,
    actorEmail,
    action: `inbox.${body.action}`,
    target: thread.linkedQuoteRef || thread.customerEmail,
    detail: auditDetail,
  });

  writeDatabase(db);
  return NextResponse.json({ thread });
}
