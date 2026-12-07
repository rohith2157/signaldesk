"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Forward,
  Inbox as InboxIcon,
  Loader2,
  Mail,
  MailOpen,
  Paperclip,
  RefreshCw,
  Reply,
  Search,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";

export interface LiveMailItem {
  ID: string;
  MessageID: string;
  Read: boolean;
  From: { Name: string; Address: string };
  To: Array<{ Name: string; Address: string }>;
  Cc?: Array<{ Name: string; Address: string }> | null;
  Subject: string;
  Created: string;
  Size: number;
  Attachments: number;
  Snippet: string;
  direction: "inbound" | "outbound";
  threadKey: string;
  threadCount: number;
  matchContext?: {
    matchId: string;
    founderId: string;
    founderName: string;
    roleTitle: string;
    startupName: string;
    sector: string;
    pipelineStage: string;
  } | null;
}

interface FullMailMessage {
  ID: string;
  MessageID: string;
  From: { Name: string; Address: string };
  To: Array<{ Name: string; Address: string }>;
  Cc?: Array<{ Name: string; Address: string }> | null;
  Subject: string;
  Date: string;
  Text: string;
  HTML: string;
  Size: number;
  Attachments?: Array<{
    PartID: string;
    FileName: string;
    ContentType: string;
    Size: number;
  }>;
}

function sanitizeEmailHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object\b[\s\S]*?<\/object>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function LiveMailboxPane({
  folder,
  messages,
  online,
  cloudSandbox = false,
  loading,
  userEmail,
  onRefresh,
  onToast,
}: {
  folder: "LIVE" | "REPLIES" | "SENT";
  messages: LiveMailItem[];
  online: boolean;
  cloudSandbox?: boolean;
  loading: boolean;
  userEmail: string;
  onRefresh: () => Promise<void>;
  onToast: (t: { kind: "ok" | "err"; text: string }) => void;
}) {
  const [search, setSearch] = useState("");
  const [selectedMailId, setSelectedMailId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [fullMsg, setFullMsg] = useState<FullMailMessage | null>(null);
  const [headers, setHeaders] = useState<Record<string, string[]>>({});
  const [loadingMsg, setLoadingMsg] = useState(false);
  const [showHeaders, setShowHeaders] = useState(false);

  // Inline Reply / Forward state
  const [replyMode, setReplyMode] = useState<"reply" | "forward" | null>(null);
  const [replyToEmail, setReplyToEmail] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [replyAttachResume, setReplyAttachResume] = useState(false);
  const [sendingAction, setSendingAction] = useState<string | null>(null);

  const visibleMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (folder === "REPLIES" && m.direction !== "inbound") return false;
      if (folder === "SENT" && m.direction !== "outbound") return false;
      if (!q) return true;
      const hay = [
        m.Subject,
        m.Snippet,
        m.From?.Name,
        m.From?.Address,
        m.To?.map((t) => t.Address).join(" "),
        m.matchContext?.founderName || "",
        m.matchContext?.startupName || "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [messages, folder, search]);

  const activeSummary = useMemo(
    () =>
      visibleMessages.find((m) => m.ID === selectedMailId) ?? visibleMessages[0] ?? null,
    [visibleMessages, selectedMailId]
  );

  const threadSiblings = useMemo(() => {
    if (!activeSummary) return [];
    return messages
      .filter((m) => m.threadKey === activeSummary.threadKey)
      .sort((a, b) => new Date(a.Created).getTime() - new Date(b.Created).getTime());
  }, [messages, activeSummary]);

  const openMessage = useCallback(
    async (id: string) => {
      setSelectedMailId(id);
      setLoadingMsg(true);
      setReplyMode(null);
      try {
        const res = await fetch(`/api/mailpit?id=${encodeURIComponent(id)}`);
        const data = (await res.json()) as {
          ok?: boolean;
          message?: FullMailMessage;
          headers?: Record<string, string[]>;
        };
        if (data.ok && data.message) {
          setFullMsg(data.message);
          setHeaders(data.headers || {});
          void onRefresh();
        }
      } finally {
        setLoadingMsg(false);
      }
    },
    [onRefresh]
  );

  // Auto-open first message when switching folder / initially loading
  useEffect(() => {
    if (!activeSummary) {
      setFullMsg(null);
      return;
    }
    if (fullMsg?.ID !== activeSummary.ID) {
      void openMessage(activeSummary.ID);
    }
  }, [activeSummary, fullMsg?.ID, openMessage]);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runBatchAction = async (
    action: "mark_read" | "mark_unread" | "delete",
    targetIds?: string[]
  ) => {
    const ids = targetIds ?? Array.from(checkedIds);
    if (ids.length === 0) return;
    setSendingAction(action);
    try {
      const res = await fetch("/api/mailpit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ids }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        if (action === "delete") {
          setCheckedIds(new Set());
          if (fullMsg && ids.includes(fullMsg.ID)) setFullMsg(null);
        }
        await onRefresh();
        onToast({
          kind: "ok",
          text:
            action === "delete"
              ? `Deleted ${ids.length} message(s).`
              : action === "mark_read"
                ? `Marked ${ids.length} as read.`
                : `Marked ${ids.length} as unread.`,
        });
      } else {
        onToast({ kind: "err", text: data.error || "Action failed." });
      }
    } finally {
      setSendingAction(null);
    }
  };

  const openReplyComposer = (mode: "reply" | "forward") => {
    if (!activeSummary) return;
    setReplyMode(mode);
    if (mode === "reply") {
      const replyTarget =
        activeSummary.direction === "inbound"
          ? activeSummary.From.Address
          : activeSummary.To?.[0]?.Address || "";
      setReplyToEmail(replyTarget);
      setReplyBody(
        `Hi ${(activeSummary.matchContext?.founderName || activeSummary.To?.[0]?.Name || "there").split(" ")[0]},\n\n`
      );
      setReplyAttachResume(false);
    } else {
      setReplyToEmail("");
      setReplyBody(
        `\n\n---------- Forwarded message ----------\nFrom: ${activeSummary.From.Name} <${activeSummary.From.Address}>\nSubject: ${activeSummary.Subject}\n\n${fullMsg?.Text || activeSummary.Snippet}`
      );
      setReplyAttachResume(false);
    }
  };

  const handleSendReplyOrForward = async () => {
    if (!activeSummary || !replyToEmail.trim() || !replyBody.trim()) return;
    setSendingAction("send_reply");
    try {
      const prefix = replyMode === "forward" ? "Fwd:" : "Re:";
      const cleanSubj = activeSummary.Subject.replace(/^(re|fwd|fw)\s*:\s*/gi, "").trim();
      const subject = `${prefix} ${cleanSubj}`;
      const formattedMsgId = fullMsg?.MessageID
        ? fullMsg.MessageID.startsWith("<")
          ? fullMsg.MessageID
          : `<${fullMsg.MessageID}>`
        : undefined;

      const res = await fetch("/api/mailpit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_compose",
          toEmail: replyToEmail.trim(),
          subject,
          bodyText: replyBody.trim(),
          inReplyTo: replyMode === "reply" ? formattedMsgId : undefined,
          references: replyMode === "reply" && formattedMsgId ? [formattedMsgId] : [],
          attachResume: replyAttachResume,
          founderId: activeSummary.matchContext?.founderId ?? null,
          matchId: activeSummary.matchContext?.matchId ?? null,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        setReplyMode(null);
        setReplyBody("");
        await onRefresh();
        onToast({ kind: "ok", text: `Sent ${replyMode === "forward" ? "forward" : "reply"} to ${replyToEmail}.` });
      } else {
        onToast({ kind: "err", text: data.error || "Failed to send message." });
      }
    } finally {
      setSendingAction(null);
    }
  };

  const handleSimulateFounderReply = async () => {
    if (!activeSummary) return;
    setSendingAction("sim_reply");
    try {
      const recipientAddr =
        activeSummary.direction === "outbound"
          ? activeSummary.To?.[0]?.Address || "founder@startup.in"
          : activeSummary.From.Address;
      const founderName =
        activeSummary.matchContext?.founderName ||
        recipientAddr.split("@")[0].replace(/[._]/g, " ");

      const formattedMsgId = fullMsg?.MessageID
        ? fullMsg.MessageID.startsWith("<")
          ? fullMsg.MessageID
          : `<${fullMsg.MessageID}>`
        : undefined;

      const res = await fetch("/api/mailpit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "simulate_founder_reply",
          founderEmail: recipientAddr,
          founderName,
          subject: activeSummary.Subject,
          inReplyTo: formattedMsgId,
          founderId: activeSummary.matchContext?.founderId ?? null,
          matchId: activeSummary.matchContext?.matchId ?? null,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        await onRefresh();
        onToast({
          kind: "ok",
          text: `Simulated live reply from ${founderName} (${recipientAddr})! Pipeline updated to REPLIED.`,
        });
      } else {
        onToast({ kind: "err", text: data.error || "Failed to simulate reply." });
      }
    } finally {
      setSendingAction(null);
    }
  };

  if (!online) {
    return (
      <div className="rounded-[14px] border border-[#b34752]/30 bg-[#fbecef] p-8 text-center dark:border-[#b34752]/40 dark:bg-[#391f22]">
        <AlertCircle className="mx-auto mb-2 h-6 w-6 text-[#b34752] dark:text-[#ff8b94]" />
        <div className="text-[15px] font-semibold text-[#14171c] dark:text-white">
          Local Mailpit Sandbox (:8025) is unreachable
        </div>
        <p className="mt-1 text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
          Ensure Mailpit is running on 127.0.0.1:1025 / :8025 and click Sync.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
      {/* Left Gmail Thread List (4 cols) */}
      <div className="lg:col-span-4 rounded-[14px] border border-[#e6e9ee] bg-white overflow-hidden shadow-xs dark:border-[#2a2a2a] dark:bg-[#111111]">
        {/* Search + Batch Actions */}
        <div className="border-b border-[#e6e9ee] p-2.5 space-y-2 dark:border-[#2a2a2a]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#99a0ab]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${folder === "REPLIES" ? "replies" : folder === "SENT" ? "sent mail" : "mailbox"}...`}
              className="w-full rounded-[8px] border border-[#e6e9ee] bg-[#f3f5f8]/70 pl-8 pr-3 py-1.5 text-[12.5px] text-[#14171c] focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (checkedIds.size === visibleMessages.length) {
                    setCheckedIds(new Set());
                  } else {
                    setCheckedIds(new Set(visibleMessages.map((m) => m.ID)));
                  }
                }}
                className="rounded px-2 py-1 font-medium text-[#5f6672] hover:bg-[#eef1f5] dark:text-[#a8a8a8] dark:hover:bg-[#1b1f2a] cursor-pointer"
              >
                {checkedIds.size > 0 ? `${checkedIds.size} selected` : "Select all"}
              </button>

              {checkedIds.size > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => void runBatchAction("mark_read")}
                    disabled={sendingAction !== null}
                    title="Mark read"
                    className="rounded p-1.5 text-[#5f6672] hover:bg-[#eef1f5] hover:text-[#14171c] dark:hover:bg-[#1b1f2a] cursor-pointer"
                  >
                    <MailOpen className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void runBatchAction("mark_unread")}
                    disabled={sendingAction !== null}
                    title="Mark unread"
                    className="rounded p-1.5 text-[#5f6672] hover:bg-[#eef1f5] hover:text-[#14171c] dark:hover:bg-[#1b1f2a] cursor-pointer"
                  >
                    <Mail className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void runBatchAction("delete")}
                    disabled={sendingAction !== null}
                    title="Delete selected"
                    className="rounded p-1.5 text-[#b34752] hover:bg-[#fbecef] dark:hover:bg-[#391f22] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded px-2 py-1 font-medium text-[#5f6672] hover:bg-[#eef1f5] dark:text-[#a8a8a8] dark:hover:bg-[#1b1f2a] cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
              <span>{visibleMessages.length}</span>
            </button>
          </div>
        </div>

        {/* Message List */}
        <div className="max-h-[650px] overflow-y-auto divide-y divide-[#e6e9ee] dark:divide-[#2a2a2a]">
          {visibleMessages.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
              <InboxIcon className="mx-auto mb-2 h-6 w-6 opacity-50" />
              {folder === "REPLIES"
                ? "No founder replies yet. Open any sent email and click Simulate Founder Reply or wait for real SMTP replies."
                : "No messages match your search."}
            </div>
          ) : (
            visibleMessages.map((m) => {
              const isSelected = activeSummary?.ID === m.ID;
              const isChecked = checkedIds.has(m.ID);
              const counterparty =
                m.direction === "inbound"
                  ? m.From.Name || m.From.Address
                  : m.To?.[0]?.Address || "Founder";
              return (
                <div
                  key={m.ID}
                  className={`flex items-start gap-2.5 p-3 transition-colors ${
                    isSelected
                      ? "bg-[#e9edff]/75 border-l-[3px] border-l-[#0032ff] dark:bg-[#172452]/75"
                      : !m.Read
                        ? "bg-white hover:bg-[#f3f5f8] dark:bg-[#14171c]/50 dark:hover:bg-[#1b1f2a]/70"
                        : "bg-white/70 hover:bg-[#f3f5f8] dark:bg-[#111111] dark:hover:bg-[#1b1f2a]/50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleCheck(m.ID)}
                    aria-label={`Select ${m.Subject}`}
                    className="mt-1 accent-[#0032ff] cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => void openMessage(m.ID)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-[13px] ${
                          !m.Read
                            ? "font-bold text-[#14171c] dark:text-white"
                            : "font-medium text-[#14171c] dark:text-[#f5f5f5]"
                        }`}
                      >
                        {m.direction === "inbound" ? (
                          <span className="inline-flex items-center gap-1 text-[#059669] dark:text-[#34d399]">
                            {!m.Read && <span className="h-2 w-2 rounded-full bg-[#0032ff]" />}
                            {counterparty}
                          </span>
                        ) : (
                          <span>
                            <span className="text-[#5f6672] font-normal">To: </span>
                            {counterparty}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 font-mono text-[10.5px] text-[#99a0ab]">
                        {formatRelativeTime(m.Created)}
                      </span>
                    </div>

                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span
                        className={`truncate text-[12.5px] ${
                          !m.Read
                            ? "font-semibold text-[#14171c] dark:text-white"
                            : "text-[#14171c] dark:text-[#e2e8f0]"
                        }`}
                      >
                        {m.Subject}
                      </span>
                      {m.threadCount > 1 && (
                        <span className="shrink-0 rounded bg-[#eef1f5] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5f6672] dark:bg-[#1b1f2a] dark:text-[#a8a8a8]">
                          {m.threadCount}
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 truncate text-[11.5px] text-[#5f6672] dark:text-[#a8a8a8]">
                      {m.Snippet}
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {m.direction === "inbound" && (
                        <span className="rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-semibold text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
                          Reply
                        </span>
                      )}
                      {m.matchContext && (
                        <span className="rounded-full bg-[#e9edff] px-2 py-0.5 text-[10px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
                          {m.matchContext.startupName}
                        </span>
                      )}
                      {m.Attachments > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#eef1f5] px-2 py-0.5 text-[10px] font-semibold text-[#5f6672] dark:bg-[#1b1f2a] dark:text-[#a8a8a8]">
                          <Paperclip className="h-2.5 w-2.5" />
                          PDF
                        </span>
                      )}
                    </div>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Full Gmail Thread Reader & Inline Reply Composer (8 cols) */}
      <div className="lg:col-span-8 rounded-[14px] border border-[#e6e9ee] bg-white p-5 sm:p-6 shadow-xs dark:border-[#2a2a2a] dark:bg-[#111111]">
        {!activeSummary ? (
          <div className="py-24 text-center text-[14px] text-[#5f6672] dark:text-[#a8a8a8]">
            Select an email thread on the left or click Compose to start an outreach thread.
          </div>
        ) : (
          <div className="space-y-4">
            {/* Subject + Action Strip */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e6e9ee] pb-4 dark:border-[#2a2a2a]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-[23px] font-semibold leading-tight text-[#14171c] dark:text-white">
                    {activeSummary.Subject}
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      activeSummary.direction === "inbound"
                        ? "bg-[#ecfdf5] text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]"
                        : "bg-[#e9edff] text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]"
                    }`}
                  >
                    {activeSummary.direction === "inbound" ? "Inbound Reply" : "Sent via Safe-Send"}
                  </span>
                </div>
                {threadSiblings.length > 1 && (
                  <p className="mt-1 text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
                    {threadSiblings.length} messages in this conversation thread
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    void runBatchAction(activeSummary.Read ? "mark_unread" : "mark_read", [
                      activeSummary.ID,
                    ])
                  }
                  disabled={sendingAction !== null}
                  className="inline-flex items-center gap-1 rounded-[8px] border border-[#e6e9ee] px-2.5 py-1.5 text-[12px] font-medium text-[#5f6672] hover:text-[#14171c] dark:border-[#2a2a2a] dark:text-[#a8a8a8] cursor-pointer"
                >
                  {activeSummary.Read ? (
                    <>
                      <Mail className="h-3.5 w-3.5" />
                      <span>Unread</span>
                    </>
                  ) : (
                    <>
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Read</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void runBatchAction("delete", [activeSummary.ID])}
                  disabled={sendingAction !== null}
                  className="inline-flex items-center gap-1 rounded-[8px] border border-[#b34752]/30 px-2.5 py-1.5 text-[12px] font-medium text-[#b34752] hover:bg-[#fbecef] dark:hover:bg-[#391f22] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
                {!cloudSandbox && (
                  <a
                    href="http://127.0.0.1:8025"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-[8px] border border-[#e6e9ee] px-2.5 py-1.5 text-[12px] font-medium text-[#5f6672] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:text-[#a8a8a8]"
                  >
                    <span>Raw :8025</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Conversation Thread Switcher Chips (if multi-message thread) */}
            {threadSiblings.length > 1 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6672]">
                  Thread History (click any message to inspect)
                </div>
                <div className="flex flex-col gap-1.5">
                  {threadSiblings.map((sib, idx) => {
                    const isCurrent = sib.ID === activeSummary.ID;
                    return (
                      <button
                        key={sib.ID}
                        type="button"
                        onClick={() => void openMessage(sib.ID)}
                        className={`flex items-center justify-between rounded-[9px] border px-3 py-2 text-left text-[12px] transition-colors cursor-pointer ${
                          isCurrent
                            ? "border-[#0032ff] bg-[#e9edff]/60 dark:border-[#9db1ff] dark:bg-[#172452]/60"
                            : "border-[#e6e9ee] bg-[#f3f5f8]/50 hover:bg-[#eef1f5] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]/60"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[10.5px] font-semibold text-[#0032ff] dark:text-[#9db1ff]">
                            #{idx + 1}
                          </span>
                          <span className="font-semibold text-[#14171c] dark:text-white truncate">
                            {sib.From.Name || sib.From.Address}
                          </span>
                          <span className="truncate text-[#5f6672] dark:text-[#a8a8a8]">
                            — {sib.Snippet}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[10.5px] text-[#99a0ab] ml-2">
                          {formatRelativeTime(sib.Created)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Selected Email Card */}
            {loadingMsg && fullMsg?.ID !== activeSummary.ID ? (
              <div className="py-12 flex items-center justify-center gap-2 text-[13px] text-[#5f6672]">
                <Loader2 className="h-4 w-4 animate-spin text-[#0032ff]" />
                <span>Loading email body &amp; headers...</span>
              </div>
            ) : (
              fullMsg && (
                <div className="rounded-[12px] border border-[#e6e9ee] bg-[#f3f5f8]/40 p-4 sm:p-5 dark:border-[#2a2a2a] dark:bg-[#1b1f2a]/40 space-y-4">
                  {/* Envelope Header */}
                  <div className="flex flex-wrap items-start justify-between gap-2 text-[12.5px]">
                    <div className="space-y-0.5">
                      <div>
                        <span className="font-semibold text-[#14171c] dark:text-white">
                          {fullMsg.From?.Name || fullMsg.From?.Address}
                        </span>{" "}
                        <span className="font-mono text-[11.5px] text-[#5f6672] dark:text-[#a8a8a8]">
                          &lt;{fullMsg.From?.Address}&gt;
                        </span>
                      </div>
                      <div className="text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
                        to{" "}
                        <span className="font-mono text-[#14171c] dark:text-[#e2e8f0]">
                          {fullMsg.To?.map((t) => t.Address).join(", ")}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[#5f6672] dark:text-[#a8a8a8]">
                        {new Date(fullMsg.Date).toLocaleString("en-IN", {
                          timeZone: "Asia/Kolkata",
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowHeaders((v) => !v)}
                        className="inline-flex items-center gap-1 rounded border border-[#e6e9ee] bg-white px-2 py-1 text-[11px] font-medium text-[#5f6672] dark:border-[#2a2a2a] dark:bg-[#111111] cursor-pointer"
                      >
                        <span>Headers</span>
                        {showHeaders ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>

                  {/* RFC 2822 Headers Accordion */}
                  {showHeaders && (
                    <div className="rounded-[9px] border border-[#e6e9ee] bg-white p-3 font-mono text-[11px] space-y-1 text-[#5f6672] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#a8a8a8] overflow-x-auto">
                      <div>Message-ID: {fullMsg.MessageID}</div>
                      {headers["In-Reply-To"] && <div>In-Reply-To: {headers["In-Reply-To"].join(" ")}</div>}
                      {headers["References"] && <div>References: {headers["References"].join(" ")}</div>}
                      {headers["X-Mapped-Original-To"] && (
                        <div>X-Mapped-Original-To: {headers["X-Mapped-Original-To"].join(" ")}</div>
                      )}
                      {headers["X-Mapped-Safe-Mode"] && (
                        <div>X-Mapped-Safe-Mode: {headers["X-Mapped-Safe-Mode"].join(" ")}</div>
                      )}
                    </div>
                  )}

                  {/* Aptos 12pt Email Body */}
                  <div className="rounded-[10px] border border-[#e6e9ee] bg-white p-5 text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#0d1117] dark:text-[#f5f5f5] ns-email-typography">
                    {fullMsg.HTML ? (
                      <div
                        className="prose prose-sm max-w-none dark:prose-invert"
                        dangerouslySetInnerHTML={{ __html: sanitizeEmailHtml(fullMsg.HTML) }}
                      />
                    ) : (
                      <pre className="whitespace-pre-wrap font-sans text-[14px] leading-relaxed">
                        {fullMsg.Text}
                      </pre>
                    )}
                  </div>

                  {/* Attachments */}
                  {fullMsg.Attachments && fullMsg.Attachments.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {fullMsg.Attachments.map((att) => (
                        <a
                          key={att.PartID}
                          href={`/api/mailpit?id=${encodeURIComponent(fullMsg.ID)}&part=${encodeURIComponent(
                            att.PartID
                          )}&filename=${encodeURIComponent(att.FileName)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-[9px] border border-[#e6e9ee] bg-white px-3 py-2 text-[12px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-white"
                        >
                          <Paperclip className="h-3.5 w-3.5 text-[#0032ff]" />
                          <span>{att.FileName}</span>
                          <span className="font-mono text-[10.5px] text-[#99a0ab]">
                            ({Math.max(1, Math.round(att.Size / 1024))} KB)
                          </span>
                          <Download className="h-3.5 w-3.5 text-[#5f6672]" />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Gmail Bottom Actions: Reply / Forward / Simulate Founder Reply */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#e6e9ee] dark:border-[#2a2a2a]">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openReplyComposer("reply")}
                        className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ee] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-white cursor-pointer"
                      >
                        <Reply className="h-3.5 w-3.5" />
                        <span>Reply</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openReplyComposer("forward")}
                        className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ee] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-white cursor-pointer"
                      >
                        <Forward className="h-3.5 w-3.5" />
                        <span>Forward</span>
                      </button>
                    </div>

                    {activeSummary.direction === "outbound" && (
                      <button
                        type="button"
                        onClick={() => void handleSimulateFounderReply()}
                        disabled={sendingAction !== null}
                        title="Inject an inbound founder reply into Mailpit and update Pipeline + Inbox live"
                        className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#059669]/35 bg-[#ecfdf5] px-3 py-2 text-[12px] font-semibold text-[#059669] hover:bg-[#d1fae5] disabled:opacity-60 dark:bg-[#06281e] dark:text-[#34d399] cursor-pointer"
                      >
                        {sendingAction === "sim_reply" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        <span>Simulate Founder Reply</span>
                      </button>
                    )}
                  </div>

                  {/* Inline Reply / Forward Box */}
                  {replyMode && (
                    <div className="mt-3 rounded-[12px] border border-[#0032ff]/35 bg-white p-4 space-y-3 dark:bg-[#111111]">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <span className="font-semibold text-[#0032ff] dark:text-[#9db1ff]">
                          {replyMode === "reply" ? "Reply in thread (RFC 2822)" : "Forward message"} · From{" "}
                          {userEmail}
                        </span>
                        <button
                          type="button"
                          onClick={() => setReplyMode(null)}
                          className="text-[#5f6672] hover:text-[#b34752] cursor-pointer"
                        >
                          Discard
                        </button>
                      </div>

                      <input
                        type="email"
                        value={replyToEmail}
                        onChange={(e) => setReplyToEmail(e.target.value)}
                        placeholder="Recipient email..."
                        className="w-full rounded-[8px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3 py-1.5 text-[13px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
                      />

                      <textarea
                        rows={5}
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder="Write your reply..."
                        className="w-full rounded-[8px] border border-[#e6e9ee] bg-[#f3f5f8]/50 p-3 text-[13.5px] leading-relaxed focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-[12px] text-[#5f6672] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={replyAttachResume}
                            onChange={(e) => setReplyAttachResume(e.target.checked)}
                            className="accent-[#0032ff]"
                          />
                          <span>Attach Resume PDF</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => void handleSendReplyOrForward()}
                          disabled={sendingAction !== null || !replyToEmail.trim() || !replyBody.trim()}
                          className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#0032ff] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0028cc] disabled:opacity-60 cursor-pointer"
                        >
                          {sendingAction === "send_reply" ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Send className="h-3.5 w-3.5" />
                          )}
                          <span>Send {replyMode === "forward" ? "Forward" : "Reply"}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
