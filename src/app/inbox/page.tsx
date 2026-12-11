"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  FileText,
  Inbox,
  Mail,
  Plus,
  RefreshCw,
  Send,
  StickyNote,
  UserCheck,
} from "lucide-react";
import type { EmailThread, TeamMember } from "@/lib/store";

interface QuoteSummary {
  id: string;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  status: string;
}

export default function StaffInboxPage() {
  const [threads, setThreads] = useState<EmailThread[]>([]);
  const [mailboxes, setMailboxes] = useState<TeamMember[]>([]);
  const [quotes, setQuotes] = useState<QuoteSummary[]>([]);
  const [smtpConnected, setSmtpConnected] = useState(false);
  const [relayMailbox, setRelayMailbox] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const [selectedMailbox, setSelectedMailbox] = useState<string>("all");
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [senderMemberId, setSenderMemberId] = useState<string>("");

  const [composeOpen, setComposeOpen] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerEmail, setNewCustomerEmail] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [newQuoteRef, setNewQuoteRef] = useState("");
  const [newMessageBody, setNewMessageBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  async function refresh(keepThreadId?: string | null) {
    const query =
      selectedMailbox !== "all" ? `?mailbox=${encodeURIComponent(selectedMailbox)}` : "";
    const res = await fetch(`/api/inbox${query}`);
    const data = await res.json();
    const list: EmailThread[] = data.threads || [];
    const boxes: TeamMember[] = data.mailboxes || [];
    setThreads(list);
    setMailboxes(boxes);
    setQuotes(data.quotes || []);
    setSmtpConnected(Boolean(data.smtpConnected));
    setRelayMailbox(data.relayMailbox || null);
    if (!senderMemberId && boxes.length > 0) {
      setSenderMemberId(boxes[0].id);
    }
    const targetId = keepThreadId ?? selectedThreadId;
    if (targetId && list.some((t) => t.id === targetId)) {
      setSelectedThreadId(targetId);
    } else {
      setSelectedThreadId(list[0]?.id || null);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const query =
        selectedMailbox !== "all" ? `?mailbox=${encodeURIComponent(selectedMailbox)}` : "";
      const res = await fetch(`/api/inbox${query}`);
      const data = await res.json();
      if (!cancelled) {
        const list: EmailThread[] = data.threads || [];
        const boxes: TeamMember[] = data.mailboxes || [];
        setThreads(list);
        setMailboxes(boxes);
        setQuotes(data.quotes || []);
        setSmtpConnected(Boolean(data.smtpConnected));
    setRelayMailbox(data.relayMailbox || null);
        setSenderMemberId((prev) => prev || boxes[0]?.id || "");
        setSelectedThreadId((prev) =>
          prev && list.some((t) => t.id === prev) ? prev : list[0]?.id || null
        );
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [selectedMailbox]);

  const activeThread = threads.find((t) => t.id === selectedThreadId) || null;

  async function handleSyncInbox() {
    setSyncing(true);
    setBanner(null);
    try {
      const query = new URLSearchParams({ sync: "1" });
      if (selectedMailbox !== "all") query.set("mailbox", selectedMailbox);
      const res = await fetch(`/api/inbox?${query.toString()}`);
      const data = await res.json();
      setThreads(data.threads || []);
      setMailboxes(data.mailboxes || []);
      setQuotes(data.quotes || []);
      setSmtpConnected(Boolean(data.smtpConnected));
      setRelayMailbox(data.relayMailbox || null);
      if (data.syncSummary?.error) {
        setBanner(`IMAP sync warning: ${data.syncSummary.error}`);
      } else {
        const count = data.syncSummary?.syncedCount ?? 0;
        setBanner(
          count > 0
            ? `Synced ${count} new customer email(s) from OrangeHost.`
            : "OrangeHost inbox is up to date (0 new messages)."
        );
      }
    } finally {
      setSyncing(false);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeThread || !replyBody.trim()) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/inbox", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId: activeThread.id,
          action: "reply",
          replyBody,
          isInternalNote,
          senderMemberId: senderMemberId || activeThread.assignedMemberId,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setReplyBody("");
        setBanner(
          isInternalNote
            ? "Internal team note added to conversation."
            : data.smtpError
              ? `Reply saved in SPAARK, but SMTP reported: ${data.smtpError}`
              : smtpConnected
                ? "Reply sent live via OrangeHost SMTP and saved to thread."
                : "Reply logged in customer thread."
        );
        await refresh(activeThread.id);
      } else {
        setBanner(data.error || "Could not send reply.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleThreadPatch(payload: Record<string, unknown>, message: string) {
    if (!activeThread) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/inbox", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId: activeThread.id, ...payload }),
      });
      if (res.ok) {
        setBanner(message);
        await refresh(activeThread.id);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCompose(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubject.trim() || !newCustomerEmail.trim() || !newMessageBody.trim()) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: newSubject,
          customerName: newCustomerName,
          customerEmail: newCustomerEmail,
          linkedQuoteRef: newQuoteRef || undefined,
          assignedMemberId: senderMemberId,
          messageBody: newMessageBody,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setComposeOpen(false);
        setNewCustomerName("");
        setNewCustomerEmail("");
        setNewSubject("");
        setNewQuoteRef("");
        setNewMessageBody("");
        setBanner(`Started new customer thread with ${data.thread.customerEmail}.`);
        await refresh(data.thread.id);
      } else {
        setBanner(data.error || "Could not create thread.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-page">
      <div className="page-shell">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">Built-In Team Email</span>
            <h1 className="section-title !text-4xl sm:!text-5xl">
              SPAARK Customer Inbox.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--text-muted)]">
              Receive, assign, and reply to customer emails directly from your `@spaarklights.com` team address, with every thread linked to the customer’s quote and site-visit record.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="input !min-h-10 !w-auto text-xs font-semibold"
              value={selectedMailbox}
              onChange={(e) => setSelectedMailbox(e.target.value)}
            >
              <option value="all">All team mailboxes</option>
              {mailboxes.map((box) => (
                <option key={box.id} value={box.email}>
                  {box.fullName} ({box.email})
                </option>
              ))}
            </select>
            {smtpConnected && (
              <button
                type="button"
                disabled={syncing}
                onClick={handleSyncInbox}
                className="button-secondary !min-h-10 !px-4 text-sm"
              >
                <RefreshCw size={15} className={syncing ? "animate-spin" : ""} />{" "}
                {syncing ? "Syncing..." : "Sync OrangeHost"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setComposeOpen((v) => !v)}
              className="button-primary !min-h-10 !px-4 text-sm"
            >
              <Plus size={16} /> New customer email
            </button>
          </div>
        </div>

        <div
          className={`mt-5 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-xs ${
            smtpConnected
              ? "border-[#9bb9e8] bg-[#edf4ff] text-[#174b9b]"
              : "border-[#f0d28b] bg-[#fff8e6] text-[#6a4808]"
          }`}
        >
          <Mail size={16} className="shrink-0" />
          <span>
            <strong>OrangeHost SMTP/IMAP relay:</strong>{" "}
            {smtpConnected
              ? `Live on mail.spaarklights.com via ${relayMailbox || "inbox@spaarklights.com"} — outbound replies deliver directly and incoming mail syncs via IMAP.`
              : "Conversations, assignments, and quote linking are live in SPAARK. Add OrangeHost SMTP/IMAP credentials to send/receive live external mail."}
          </span>
        </div>

        {banner && (
          <div className="mt-4 rounded-2xl border border-[#9bb9e8] bg-[#edf4ff] px-4 py-3 text-sm font-semibold text-[#174b9b]">
            {banner}
          </div>
        )}

        {composeOpen && (
          <form onSubmit={handleCompose} className="card mt-6 p-6">
            <h2 className="text-base font-bold">Start New Customer Conversation</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <input
                className="input"
                placeholder="Customer name"
                value={newCustomerName}
                onChange={(e) => setNewCustomerName(e.target.value)}
              />
              <input
                className="input"
                type="email"
                placeholder="Customer email *"
                value={newCustomerEmail}
                onChange={(e) => setNewCustomerEmail(e.target.value)}
                required
              />
              <select
                className="input"
                value={newQuoteRef}
                onChange={(e) => setNewQuoteRef(e.target.value)}
              >
                <option value="">Link to quote (optional)</option>
                {quotes.map((q) => (
                  <option key={q.id} value={q.referenceCode}>
                    {q.referenceCode} — {q.customerName}
                  </option>
                ))}
              </select>
              <select
                className="input"
                value={senderMemberId}
                onChange={(e) => setSenderMemberId(e.target.value)}
              >
                {mailboxes.map((box) => (
                  <option key={box.id} value={box.id}>
                    From: {box.email}
                  </option>
                ))}
              </select>
            </div>
            <input
              className="input mt-3"
              placeholder="Subject *"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              required
            />
            <textarea
              className="input mt-3 min-h-[100px] py-3"
              placeholder="Write your message to the customer..."
              value={newMessageBody}
              onChange={(e) => setNewMessageBody(e.target.value)}
              required
            />
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="button-secondary !min-h-10 !px-4 text-sm"
              >
                Cancel
              </button>
              <button type="submit" disabled={busy} className="button-primary !min-h-10 !px-5 text-sm">
                <Send size={15} /> Send email
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[0.85fr_1.45fr]">
          <section className="card p-4">
            <div className="flex items-center justify-between px-2 pb-3">
              <h2 className="flex items-center gap-2 text-sm font-bold">
                <Inbox size={16} className="text-[#1e63d6]" /> Conversations ({threads.length})
              </h2>
            </div>
            <div className="space-y-2">
              {threads.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setSelectedThreadId(thread.id)}
                  className={`w-full rounded-2xl border p-3.5 text-left transition ${
                    activeThread?.id === thread.id
                      ? "border-[var(--primary-action)] bg-[#f0f6ff]"
                      : "border-[var(--border)] bg-white hover:border-[#9bb9e8]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[var(--text)]">{thread.customerName}</p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        thread.status === "open"
                          ? "bg-[#fff0c7] text-[#75500a]"
                          : thread.status === "resolved"
                            ? "bg-[#e7f0ff] text-[#174b9b]"
                            : "bg-[#f1f3f7] text-[#647188]"
                      }`}
                    >
                      {thread.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs font-semibold text-[var(--text)]">
                    {thread.subject}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    {thread.linkedQuoteRef && (
                      <span className="rounded-md bg-[#e7f0ff] px-1.5 py-0.5 font-mono font-bold text-[#174b9b]">
                        {thread.linkedQuoteRef}
                      </span>
                    )}
                    <span className="truncate font-mono">{thread.assignedMemberEmail}</span>
                  </div>
                </button>
              ))}
              {threads.length === 0 && (
                <p className="p-4 text-center text-xs text-[var(--text-muted)]">
                  No conversations in this mailbox yet.
                </p>
              )}
            </div>
          </section>

          <section className="card flex flex-col p-6">
            {activeThread ? (
              <>
                <div className="border-b border-[var(--border)] pb-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-[var(--text)]">
                        {activeThread.subject}
                      </h2>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        Customer: <strong>{activeThread.customerName}</strong> ({activeThread.customerEmail})
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        className="input !min-h-9 !w-auto !py-1 text-xs"
                        value={activeThread.assignedMemberId || ""}
                        disabled={busy}
                        onChange={(e) =>
                          handleThreadPatch(
                            { action: "assign", assignedMemberId: e.target.value },
                            "Reassigned conversation."
                          )
                        }
                      >
                        {mailboxes.map((box) => (
                          <option key={box.id} value={box.id}>
                            Assigned: {box.email}
                          </option>
                        ))}
                      </select>
                      <select
                        className="input !min-h-9 !w-auto !py-1 text-xs"
                        value={activeThread.status}
                        disabled={busy}
                        onChange={(e) =>
                          handleThreadPatch(
                            { action: "set_status", status: e.target.value },
                            `Marked thread as ${e.target.value.replace("_", " ")}.`
                          )
                        }
                      >
                        <option value="open">Open</option>
                        <option value="waiting_customer">Waiting on customer</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <FileText size={14} className="text-[#1e63d6]" />
                    <select
                      className="input !min-h-8 !w-auto !py-1 text-xs"
                      value={activeThread.linkedQuoteRef || ""}
                      disabled={busy}
                      onChange={(e) =>
                        handleThreadPatch(
                          { action: "link_quote", linkedQuoteRef: e.target.value },
                          e.target.value
                            ? `Linked thread to ${e.target.value}.`
                            : "Unlinked quote from thread."
                        )
                      }
                    >
                      <option value="">No quote linked</option>
                      {quotes.map((q) => (
                        <option key={q.id} value={q.referenceCode}>
                          {q.referenceCode} — {q.customerName}
                        </option>
                      ))}
                    </select>
                    {activeThread.linkedQuoteRef && (
                      <Link
                        href="/sales"
                        className="font-semibold text-[#1e63d6] underline"
                      >
                        Open in Sales &amp; Surveys
                      </Link>
                    )}
                  </div>
                </div>

                <div className="my-5 space-y-3">
                  {activeThread.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl border p-4 text-sm ${
                        msg.direction === "internal_note"
                          ? "border-[#f0d28b] bg-[#fff8e6]"
                          : msg.direction === "outbound"
                            ? "border-[#9bb9e8] bg-[#edf4ff]"
                            : "border-[var(--border)] bg-[#f8f9fc]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[var(--text)]">
                          {msg.direction === "internal_note" ? "Internal Note · " : ""}
                          {msg.fromName}{" "}
                          <span className="font-mono font-normal text-[var(--text-muted)]">
                            &lt;{msg.fromEmail}&gt;
                          </span>
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {new Date(msg.sentAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap leading-6 text-[var(--text)]">
                        {msg.body}
                      </p>
                      {msg.direction === "outbound" && (
                        <p className="mt-2 text-[11px] font-semibold text-[#174b9b]">
                          {msg.deliveryStatus === "queued_smtp"
                            ? "Logged in SPAARK (awaiting OrangeHost SMTP relay credentials)"
                            : "Sent via SPAARK mailbox"}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendReply} className="mt-auto border-t border-[var(--border)] pt-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <UserCheck size={14} className="text-[#1e63d6]" />
                      <select
                        className="input !min-h-8 !w-auto !py-1 text-xs"
                        value={senderMemberId || activeThread.assignedMemberId || ""}
                        onChange={(e) => setSenderMemberId(e.target.value)}
                      >
                        {mailboxes.map((box) => (
                          <option key={box.id} value={box.id}>
                            Reply as {box.fullName} ({box.email})
                          </option>
                        ))}
                      </select>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
                      <input
                        type="checkbox"
                        checked={isInternalNote}
                        onChange={(e) => setIsInternalNote(e.target.checked)}
                      />
                      <StickyNote size={13} /> Internal note only
                    </label>
                  </div>
                  <textarea
                    className="input min-h-[96px] py-3"
                    placeholder={
                      isInternalNote
                        ? "Add an internal note for the SPAARK team..."
                        : `Reply to ${activeThread.customerName} (${activeThread.customerEmail})...`
                    }
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    required
                  />
                  <div className="mt-3 flex justify-end">
                    <button type="submit" disabled={busy} className="button-primary !min-h-10 !px-5 text-sm">
                      <Send size={15} /> {isInternalNote ? "Save internal note" : "Send reply"}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <p className="py-12 text-center text-sm text-[var(--text-muted)]">
                Select a conversation on the left or start a new customer email.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
