"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  Inbox,
  Loader2,
  Mail,
  Paperclip,
  PenSquare,
  Radio,
  RefreshCw,
  Reply,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { TiptapComposer } from "./TiptapComposer";
import { MailpitDrawer } from "./MailpitDrawer";
import { LiveMailboxPane, type LiveMailItem } from "./LiveMailboxPane";

export interface InboxDraftItem {
  id: string;
  matchId: string;
  founderId: string;
  followUpStep: number;
  subject: string;
  aiConnectionText: string;
  bodyMarkdown: string;
  bodyHtml: string;
  isManuallyEdited: boolean;
  attachResume: boolean;
  modelUsed: string;
  generationMode: string;
  groundingReportJson: {
    passed?: boolean;
    wordCount?: number;
    slopScore?: number;
    slopReasons?: string[];
    unverifiedEntities?: string[];
    verifiedEntities?: string[];
    reason?: string;
  };
  hallucinationPassed: boolean;
  usedFallback: boolean;
  slopScore: number;
  wordCount: number;
  status: string;
  scheduledSendAt: string | null;
  sentAt: string | null;
  smtpMessageId: string | null;
  threadMessageId: string | null;
  errorMessage: string | null;
  founder: {
    id: string;
    fullName: string;
    firstName: string;
    roleTitle: string;
    city: string | null;
    bioSummary: string;
    email: string | null;
    altEmails: string[];
    emailStatus: string;
    emailConfidence: number;
    experienceJson: Array<{ company: string; role: string; period: string }>;
    educationJson: Array<{ school: string; degree: string; year: string }>;
  };
  match: {
    id: string;
    rank: number;
    totalScore: number;
    primaryTie: string | null;
    tieCount: number;
    pipelineStage: string;
    matchedSignalsJson: Array<{ key: string; token: string; userEvidence: string; founderEvidence: string }>;
    startup: {
      name: string;
      domain: string;
      sector: string;
      stage: string;
      city: string;
      acceleratorBatch: string | null;
      tagline: string;
    };
  };
}

export function InboxWorkspaceClient({
  initialDrafts,
  userEmail,
}: {
  initialDrafts: InboxDraftItem[];
  userEmail: string;
}) {
  const [drafts, setDrafts] = useState<InboxDraftItem[]>(initialDrafts);
  const initialDraftsPending = useMemo(
    () =>
      initialDrafts.filter(
        (d) =>
          !["OUTBOX_SCHEDULED", "SCHEDULED", "DISPATCHED", "SENT", "TEST_SENT", "CANCELLED"].includes(
            d.status
          )
      ),
    [initialDrafts]
  );
  const [selectedId, setSelectedId] = useState<string | null>(initialDraftsPending[0]?.id ?? null);
  const [tab, setTab] = useState<"DRAFTS" | "OUTBOX" | "SENT" | "LIVE" | "REPLIES">(
    initialDraftsPending.length > 0 ? "DRAFTS" : "SENT"
  );

  // Real-time Mailpit live sync state (Gmail-style mailbox inside UI)
  const [liveMessages, setLiveMessages] = useState<LiveMailItem[]>([]);
  const [mailpitOnline, setMailpitOnline] = useState(true);
  const [cloudSandbox, setCloudSandbox] = useState(false);
  const [mailpitLoading, setMailpitLoading] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [liveSyncEnabled, setLiveSyncEnabled] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  // Gmail Compose Modal
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeTo, setComposeTo] = useState("");
  const [composeSubject, setComposeSubject] = useState("");
  const [composeBody, setComposeBody] = useState("");
  const [composeAttachResume, setComposeAttachResume] = useState(true);
  const [sendingCompose, setSendingCompose] = useState(false);

  // SSE generation progress
  const [sseProgress, setSseProgress] = useState<{
    active: boolean;
    queued: number;
    generating: number;
    ready: number;
  } | null>(null);

  // Editor working state
  const activeDraft = useMemo(
    () => drafts.find((d) => d.id === selectedId) ?? null,
    [drafts, selectedId]
  );

  const [subject, setSubject] = useState(activeDraft?.subject ?? "");
  const [bodyHtml, setBodyHtml] = useState(activeDraft?.bodyHtml ?? "");
  const [bodyText, setBodyText] = useState(activeDraft?.bodyMarkdown ?? "");
  const [attachResume, setAttachResume] = useState(activeDraft?.attachResume ?? true);

  const [saving, setSaving] = useState(false);
  const [enhancingAi, setEnhancingAi] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const lastProgressSigRef = useRef<string>("");
  const [toast, setToast] = useState<{
    kind: "ok" | "err";
    text: string;
    mailpitUrl?: string;
  } | null>(null);
  const [mailpitOpen, setMailpitOpen] = useState(false);

  const refreshDrafts = useCallback(async () => {
    const res = await fetch("/api/drafts/generate");
    const data = (await res.json()) as { ok?: boolean; drafts?: InboxDraftItem[] };
    if (data.ok && data.drafts) {
      setDrafts(data.drafts);
      if (!selectedId && data.drafts[0]) {
        setSelectedId(data.drafts[0].id);
      }
    }
  }, [selectedId]);

  // Sync editor fields when selected draft changes
  useEffect(() => {
    if (activeDraft) {
      setSubject(activeDraft.subject);
      setBodyHtml(activeDraft.bodyHtml || `<p>${activeDraft.bodyMarkdown.replace(/\n/g, "<br/>")}</p>`);
      setBodyText(activeDraft.bodyMarkdown);
      setAttachResume(activeDraft.attachResume);
    }
  }, [activeDraft?.id, activeDraft?.bodyHtml, activeDraft?.subject, activeDraft?.status]);

  const refreshMailbox = useCallback(async (silent = false) => {
    if (!silent) setMailpitLoading(true);
    try {
      const res = await fetch("/api/mailpit");
      const data = (await res.json()) as {
        ok?: boolean;
        online?: boolean;
        cloudSandbox?: boolean;
        unread?: number;
        messages?: LiveMailItem[];
      };
      setMailpitOnline(Boolean(data.online));
      setCloudSandbox(Boolean(data.cloudSandbox));
      if (Array.isArray(data.messages)) {
        setLiveMessages(data.messages);
        setUnreadCount(data.unread ?? data.messages.filter((m) => !m.Read).length);
      }
      setLastSyncedAt(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch {
      setMailpitOnline(false);
    } finally {
      if (!silent) setMailpitLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMailbox();
  }, [refreshMailbox]);

  // Real-time background mailbox sync every 3s while tab is visible
  useEffect(() => {
    if (!liveSyncEnabled) return;
    const timer = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        void refreshMailbox(true);
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [liveSyncEnabled, refreshMailbox]);

  const handleSendCompose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeTo.trim() || !composeSubject.trim() || !composeBody.trim()) return;
    setSendingCompose(true);
    setToast(null);
    try {
      const res = await fetch("/api/mailpit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_compose",
          toEmail: composeTo.trim(),
          subject: composeSubject.trim(),
          bodyText: composeBody.trim(),
          attachResume: composeAttachResume,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        setComposeOpen(false);
        setComposeTo("");
        setComposeSubject("");
        setComposeBody("");
        setTab("SENT");
        await refreshMailbox();
        setToast({
          kind: "ok",
          text: `Email delivered to ${composeTo.trim()} and synced live in Sent.`,
        });
      } else {
        setToast({ kind: "err", text: data.error || "Failed to send email." });
      }
    } finally {
      setSendingCompose(false);
    }
  };

  // Subscribe to SSE stream if any draft is QUEUED_FOR_AI or GENERATING
  const hasQueued = drafts.some(
    (d) => d.status === "QUEUED_FOR_AI" || d.status === "GENERATING"
  );

  useEffect(() => {
    if (!hasQueued) return;
    const es = new EventSource("/api/drafts/stream");

    es.addEventListener("progress", (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as {
          active: boolean;
          queued: number;
          generating: number;
          ready: number;
        };
        setSseProgress(parsed);
        const sig = `${parsed.ready}:${parsed.queued}:${parsed.generating}`;
        if (sig !== lastProgressSigRef.current) {
          lastProgressSigRef.current = sig;
          void refreshDrafts();
        }
      } catch {
        // ignore
      }
    });

    es.addEventListener("done", () => {
      setSseProgress(null);
      void refreshDrafts();
      es.close();
    });

    es.onerror = () => {
      setSseProgress(null);
      es.close();
    };

    return () => {
      es.close();
    };
  }, [hasQueued, refreshDrafts]);

  const filteredDrafts = useMemo(() => {
    return drafts.filter((d) => {
      if (tab === "OUTBOX") return d.status === "OUTBOX_SCHEDULED" || d.status === "SCHEDULED";
      if (tab === "SENT") return d.status === "DISPATCHED" || d.status === "SENT" || d.status === "TEST_SENT";
      return !["OUTBOX_SCHEDULED", "SCHEDULED", "DISPATCHED", "SENT", "TEST_SENT", "CANCELLED"].includes(d.status);
    });
  }, [drafts, tab]);

  const handleCancelGeneration = async () => {
    await fetch("/api/drafts/generate", { method: "DELETE" });
    setSseProgress(null);
    await refreshDrafts();
  };

  const handleSave = async () => {
    if (!activeDraft) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/drafts/${activeDraft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          bodyHtml,
          bodyMarkdown: bodyText,
          attachResume,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; draft?: InboxDraftItem; error?: string };
      if (data.ok) {
        await refreshDrafts();
        setToast({ kind: "ok", text: "Draft saved and FActScore/Anti-Slop re-audited." });
      } else {
        setToast({ kind: "err", text: data.error || "Failed to save draft." });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleEnhanceWithOllama = async () => {
    if (!activeDraft) return;
    setEnhancingAi(true);
    setToast(null);
    try {
      const res = await fetch(`/api/drafts/${activeDraft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enhanceWithOllama: true }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        draft?: InboxDraftItem;
        enhanced?: { generationMode?: string; modelUsed?: string; durationMs?: number };
        error?: string;
      };
      if (data.ok && data.draft) {
        await refreshDrafts();
        const modeLabel = data.enhanced?.generationMode === "OLLAMA" ? data.enhanced.modelUsed : "Instant Grounded Fallback";
        setToast({
          kind: "ok",
          text: `Re-synthesized [ai.connection] via ${modeLabel} (${data.enhanced?.durationMs ?? 0} ms) and passed FActScore.`,
        });
      } else {
        setToast({ kind: "err", text: data.error || "AI enhancement failed." });
      }
    } finally {
      setEnhancingAi(false);
    }
  };

  const runSendAction = async (
    action: "send_now" | "email_me_a_copy" | "schedule_send" | "mark_bounced" | "generate_followup" | "cancel_schedule"
  ) => {
    if (!activeDraft) return;
    setActionBusy(action);
    setToast(null);
    try {
      // Save edits before sending
      if (action === "send_now" || action === "email_me_a_copy" || action === "schedule_send") {
        await fetch(`/api/drafts/${activeDraft.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subject, bodyHtml, bodyMarkdown: bodyText, attachResume }),
        });
      }

      const res = await fetch("/api/drafts/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId: activeDraft.id, action }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        mailpitPreviewUrl?: string;
        deliveredTo?: string;
        originalTo?: string;
        scheduledSendAt?: string;
        bouncedEmail?: string;
        nextEmail?: string | null;
        draft?: InboxDraftItem;
        inReplyTo?: string | null;
      };

      if (!res.ok || !data.ok) {
        setToast({ kind: "err", text: data.error || `Action ${action} failed.` });
        return;
      }

      await refreshDrafts();
      void refreshMailbox(true);

      if (action === "send_now") {
        setTab("SENT");
        setToast({
          kind: "ok",
          text: `Delivered safely via Safe-Send (${data.originalTo}). Live in Sent & Day 7/14/21 follow-ups armed.`,
          mailpitUrl: data.mailpitPreviewUrl || "http://127.0.0.1:8025",
        });
      } else if (action === "email_me_a_copy") {
        setToast({
          kind: "ok",
          text: `Test copy sent to ${data.deliveredTo || userEmail} in Mailpit.`,
          mailpitUrl: data.mailpitPreviewUrl || "http://127.0.0.1:8025",
        });
      } else if (action === "schedule_send") {
        setToast({
          kind: "ok",
          text: `Scheduled in IST jittered outbox for ${new Date(data.scheduledSendAt || "").toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}.`,
        });
      } else if (action === "mark_bounced") {
        setToast({
          kind: "ok",
          text: data.nextEmail
            ? `Blocked ${data.bouncedEmail}; switched founder email to alt ${data.nextEmail}.`
            : `Marked ${data.bouncedEmail} bounced and suppressed.`,
        });
      } else if (action === "generate_followup") {
        if (data.draft?.id) setSelectedId(data.draft.id);
        setTab("DRAFTS");
        setToast({
          kind: "ok",
          text: `Generated Day 7 threaded follow-up (${data.inReplyTo ? `In-Reply-To: ${data.inReplyTo}` : "ready"}).`,
        });
      } else if (action === "cancel_schedule") {
        setTab("DRAFTS");
        setToast({ kind: "ok", text: "Moved scheduled email back to Drafts." });
      }
    } finally {
      setActionBusy(null);
    }
  };

  const wordCount = bodyText.trim() ? bodyText.trim().split(/\s+/).filter(Boolean).length : 0;
  const auditReport = activeDraft?.groundingReportJson || {};
  const verifiedEntities = auditReport.verifiedEntities || [];
  const signals = activeDraft?.match?.matchedSignalsJson || [];
  const experience = Array.isArray(activeDraft?.founder?.experienceJson)
    ? activeDraft.founder.experienceJson
    : [];
  const education = Array.isArray(activeDraft?.founder?.educationJson)
    ? activeDraft.founder.educationJson
    : [];

  return (
    <div className="space-y-4">
      <MailpitDrawer open={mailpitOpen} onClose={() => setMailpitOpen(false)} />

      {/* Live SSE Progress Banner */}
      {(hasQueued || sseProgress?.active) && (
        <div
          data-testid="sse-progress-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#0032ff]/30 bg-[#e9edff] px-4 py-3 text-[13px] dark:border-[#9db1ff]/30 dark:bg-[#172452]"
        >
          <div className="flex items-center gap-2.5">
            <Loader2 className="h-4 w-4 animate-spin text-[#0032ff] dark:text-[#9db1ff]" />
            <span className="font-semibold text-[#14171c] dark:text-white">
              Your emails are generating...
            </span>
            <span className="font-mono text-[12px] text-[#0032ff] dark:text-[#9db1ff] tnum">
              {sseProgress
                ? `${sseProgress.ready} ready · ${sseProgress.generating} generating · ${sseProgress.queued} queued`
                : "Streaming worker progress via SSE..."}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleCancelGeneration()}
            className="inline-flex items-center gap-1 rounded-[8px] border border-[#b34752]/40 bg-white px-3 py-1 text-[12px] font-semibold text-[#b34752] hover:bg-[#fbecef] dark:bg-[#111111] cursor-pointer"
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>Cancel generation</span>
          </button>
        </div>
      )}

      {/* Toast Notification with Mailpit :8025 Link */}
      {toast && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-[11px] border px-4 py-2.5 text-[13px] font-medium ${
            toast.kind === "ok"
              ? "border-[#059669]/30 bg-[#ecfdf5] text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]"
              : "border-[#b34752]/30 bg-[#fbecef] text-[#b34752] dark:bg-[#391f22] dark:text-[#ff8b94]"
          }`}
        >
          <span>{toast.text}</span>
          {toast.mailpitUrl && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMailpitOpen(true)}
                className="rounded-md bg-white/90 px-2.5 py-1 text-[12px] font-semibold text-[#0032ff] shadow-xs hover:bg-white cursor-pointer"
              >
                Inspect in Drawer
              </button>
              {!cloudSandbox && (
                <a
                  href={toast.mailpitUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md bg-[#0032ff] px-2.5 py-1 text-[12px] font-semibold text-white hover:bg-[#0028cc]"
                >
                  <span>Open Mailpit :8025</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Header + Gmail Live Sync Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#e9edff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
              Step 3 · Real-Time Mailbox &amp; Grounded Outreach
            </span>
            <button
              type="button"
              onClick={() => setLiveSyncEnabled((v) => !v)}
              title="Toggle 3s real-time mailbox sync"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                liveSyncEnabled && mailpitOnline
                  ? "border-[#059669]/30 bg-[#ecfdf5] text-[#059669] dark:border-[#34d399]/30 dark:bg-[#06281e] dark:text-[#34d399]"
                  : "border-[#e6e9ee] bg-white text-[#5f6672] dark:border-[#2a2a2a] dark:bg-[#111111]"
              }`}
            >
              <Radio className={`h-3 w-3 ${liveSyncEnabled && mailpitOnline ? "animate-pulse" : ""}`} />
              <span>
                {liveSyncEnabled && mailpitOnline ? "Live Sync · 3s" : "Sync Paused"}
              </span>
              {lastSyncedAt && <span className="font-mono opacity-75">· {lastSyncedAt}</span>}
            </button>
          </div>
          <h1 className="mt-1 font-serif text-[28px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
            Inbox
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            data-testid="compose-email-btn"
            className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#0032ff] px-3.5 py-2 text-[12.5px] font-semibold text-white shadow-xs hover:bg-[#0028cc] transition-colors cursor-pointer"
          >
            <PenSquare className="h-3.5 w-3.5" />
            <span>Compose</span>
          </button>
          <button
            type="button"
            onClick={() => {
              void refreshMailbox();
              void refreshDrafts();
            }}
            disabled={mailpitLoading}
            className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ee] bg-white px-3 py-2 text-[12.5px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-white cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#0032ff] dark:text-[#9db1ff] ${mailpitLoading ? "animate-spin" : ""}`} />
            <span>Sync Now</span>
          </button>
          <Link
            href="/app/people"
            className="rounded-[9px] border border-[#e6e9ee] bg-white px-3 py-2 text-[12.5px] font-medium text-[#5f6672] hover:text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-[#a8a8a8]"
          >
            + Add Founders
          </Link>
        </div>
      </div>

      {/* Gmail Folder Navigation Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#e6e9ee] bg-white p-1.5 shadow-xs dark:border-[#2a2a2a] dark:bg-[#111111]">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              {
                id: "LIVE" as const,
                label: "All Mail",
                count: liveMessages.length,
                badge: unreadCount > 0 ? `${unreadCount} new` : undefined,
              },
              {
                id: "REPLIES" as const,
                label: "Founder Replies",
                count: liveMessages.filter((m) => m.direction === "inbound").length,
              },
              {
                id: "SENT" as const,
                label: "Sent",
                count: liveMessages.filter((m) => m.direction === "outbound").length,
              },
              {
                id: "DRAFTS" as const,
                label: "Drafts (AI Queue)",
                count: drafts.filter(
                  (d) =>
                    !["OUTBOX_SCHEDULED", "SCHEDULED", "DISPATCHED", "SENT", "TEST_SENT", "CANCELLED"].includes(
                      d.status
                    )
                ).length,
              },
              {
                id: "OUTBOX" as const,
                label: "Scheduled Outbox",
                count: drafts.filter((d) => d.status === "OUTBOX_SCHEDULED" || d.status === "SCHEDULED").length,
              },
            ]
          ).map((item) => {
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#e9edff] text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]"
                    : "text-[#5f6672] hover:bg-[#f3f5f8] hover:text-[#14171c] dark:text-[#a8a8a8] dark:hover:bg-[#1b1f2a] dark:hover:text-white"
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10.5px] tnum ${
                    isActive
                      ? "bg-[#0032ff] text-white dark:bg-[#2748ff]"
                      : "bg-[#eef1f5] text-[#5f6672] dark:bg-[#1b1f2a] dark:text-[#a8a8a8]"
                  }`}
                >
                  {item.count}
                </span>
                {item.badge && (
                  <span className="rounded-full bg-[#059669] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setMailpitOpen(true)}
          className="hidden sm:inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 text-[11.5px] font-medium text-[#5f6672] hover:text-[#0032ff] dark:text-[#a8a8a8] cursor-pointer"
        >
          <Mail className="h-3.5 w-3.5" />
          <span>SMTP Sandbox ({liveMessages.length})</span>
        </button>
      </div>

      {/* LIVE MAILBOX / SENT / REPLIES (Full Gmail UI) */}
      {(tab === "LIVE" || tab === "REPLIES" || tab === "SENT") && (
        <LiveMailboxPane
          folder={tab}
          messages={liveMessages}
          online={mailpitOnline}
          cloudSandbox={cloudSandbox}
          loading={mailpitLoading}
          userEmail={userEmail}
          onRefresh={() => refreshMailbox()}
          onToast={(t) => setToast(t)}
        />
      )}

      {/* DRAFTS / OUTBOX (3-Pane Split Layout when Drafts active) */}
      {(tab === "DRAFTS" || tab === "OUTBOX") && (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        {/* Left Queue Pane */}
        <div className="lg:col-span-3 rounded-[14px] border border-[#e6e9ee] bg-white overflow-hidden dark:border-[#2a2a2a] dark:bg-[#111111]">
          <div className="flex items-center justify-between border-b border-[#e6e9ee] bg-[#f3f5f8] px-3.5 py-2.5 text-[12px] font-semibold text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white">
            <span>{tab === "DRAFTS" ? "Draft Review Queue" : "Scheduled Outbox"}</span>
            <span className="font-mono text-[11px] text-[#0032ff] dark:text-[#9db1ff]">
              {filteredDrafts.length}
            </span>
          </div>

          <div className="max-h-[640px] overflow-y-auto divide-y divide-[#e6e9ee] dark:divide-[#2a2a2a]">
            {filteredDrafts.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
                <Inbox className="mx-auto mb-2 h-6 w-6 opacity-50" />
                No emails in {tab === "DRAFTS" ? "drafts" : "outbox"}. Select founders in{" "}
                <Link href="/app/people" className="text-[#0032ff] underline dark:text-[#9db1ff]">
                  People
                </Link>{" "}
                or click{" "}
                <button
                  type="button"
                  onClick={() => setTab("SENT")}
                  className="text-[#0032ff] underline dark:text-[#9db1ff] cursor-pointer"
                >
                  Sent ({liveMessages.filter((m) => m.direction === "outbound").length})
                </button>{" "}
                to view live mail.
              </div>
            ) : (
              filteredDrafts.map((d) => {
                const isSel = d.id === activeDraft?.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedId(d.id)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                      isSel
                        ? "bg-[#e9edff]/75 border-l-[3px] border-l-[#0032ff] dark:bg-[#172452]/70"
                        : "hover:bg-[#f3f5f8] dark:hover:bg-[#1b1f2a]/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[13px] text-[#14171c] dark:text-white truncate">
                        {d.founder.fullName}
                      </span>
                      <span className="rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold bg-[#eef1f5] text-[#5f6672] dark:bg-[#1b1f2a] dark:text-[#a8a8a8]">
                        {d.followUpStep > 0 ? `D${d.followUpStep === 1 ? 7 : d.followUpStep === 2 ? 14 : 21}` : "Init"}
                      </span>
                    </div>
                    <div className="text-[11.5px] text-[#5f6672] dark:text-[#a8a8a8] truncate">
                      {d.match.startup.name} · {d.status}
                    </div>
                    {d.match.primaryTie && (
                      <div className="mt-1 inline-block rounded-full bg-[#e9edff] px-2 py-0.5 text-[10.5px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
                        • {d.match.primaryTie}
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Center TipTap Composer Pane (expands to 9 cols when empty so no awkward void!) */}
        <div
          className={`${
            activeDraft ? "lg:col-span-5" : "lg:col-span-9"
          } space-y-3 rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111]`}
        >
          {!activeDraft ? (
            <div className="py-20 text-center space-y-3">
              <div className="text-[15px] font-semibold text-[#14171c] dark:text-white">
                {tab === "DRAFTS" ? "Your draft queue is clear" : "No emails currently scheduled in Outbox"}
              </div>
              <p className="text-[13px] text-[#5f6672] dark:text-[#a8a8a8] max-w-md mx-auto">
                Switch to <strong className="text-[#0032ff]">All Mail</strong> or{" "}
                <strong className="text-[#0032ff]">Sent</strong> above to read live Mailpit conversations, or queue new founders from People.
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTab("SENT")}
                  className="rounded-[9px] bg-[#0032ff] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0028cc] cursor-pointer"
                >
                  Open Live Sent Mail ({liveMessages.filter((m) => m.direction === "outbound").length})
                </button>
                <Link
                  href="/app/people"
                  className="rounded-[9px] border border-[#e6e9ee] px-4 py-2 text-[12.5px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:text-white"
                >
                  Browse Ranked Founders
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e9ee] pb-3 dark:border-[#2a2a2a]">
                <div className="text-[12.5px] text-[#5f6672] dark:text-[#a8a8a8]">
                  To:{" "}
                  <span className="font-mono font-semibold text-[#14171c] dark:text-white">
                    {activeDraft.founder.email || `founders@${activeDraft.match.startup.domain}`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#ecfdf5] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
                    {wordCount} words
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleEnhanceWithOllama()}
                    disabled={enhancingAi || saving}
                    title="Run local Ollama qwen2.5:3b-instruct synthesis on this draft"
                    className="inline-flex items-center gap-1 rounded-[7px] border border-[#0032ff]/30 bg-[#e9edff] px-2.5 py-1 text-[11.5px] font-semibold text-[#0032ff] hover:bg-[#dbe2ff] disabled:opacity-60 dark:bg-[#172452] dark:text-[#9db1ff] cursor-pointer"
                  >
                    {enhancingAi ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                    <span>{enhancingAi ? "Synthesizing..." : "Enhance with AI"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-1 rounded-[7px] border border-[#e6e9ee] px-2.5 py-1 text-[11.5px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:text-white cursor-pointer"
                  >
                    {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                    <span>Save</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3 py-2 text-[13.5px] font-semibold text-[#14171c] focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white"
                />
              </div>

              <TiptapComposer
                draftId={activeDraft.id}
                initialHtml={bodyHtml}
                onChange={(html, text) => {
                  setBodyHtml(html);
                  setBodyText(text);
                }}
              />

              {/* Resume Attachment Toggle + Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-2 rounded-[8px] border border-[#e6e9ee] bg-[#f3f5f8] px-3 py-1.5 text-[12px] font-medium text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={attachResume}
                    onChange={(e) => setAttachResume(e.target.checked)}
                    className="accent-[#0032ff]"
                  />
                  <Paperclip className="h-3.5 w-3.5 text-[#0032ff] dark:text-[#9db1ff]" />
                  <span>Attach Resume PDF {activeDraft.followUpStep > 0 ? "(Initial only)" : ""}</span>
                </label>

                <button
                  type="button"
                  onClick={() => void runSendAction("email_me_a_copy")}
                  disabled={actionBusy !== null}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e6e9ee] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:bg-[#111111] dark:text-white cursor-pointer"
                >
                  {actionBusy === "email_me_a_copy" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Mail className="h-3.5 w-3.5" />
                  )}
                  <span>Email me a copy</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#e6e9ee] pt-3 dark:border-[#2a2a2a]">
                <button
                  type="button"
                  onClick={() => void runSendAction("send_now")}
                  disabled={actionBusy !== null}
                  data-testid="send-now-btn"
                  className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#0032ff] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0028cc] disabled:opacity-60 cursor-pointer"
                >
                  {actionBusy === "send_now" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>Send now (Safe-Send)</span>
                </button>

                {activeDraft.status === "OUTBOX_SCHEDULED" ? (
                  <button
                    type="button"
                    onClick={() => void runSendAction("cancel_schedule")}
                    disabled={actionBusy !== null}
                    className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ee] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white cursor-pointer"
                  >
                    <span>Move back to Drafts</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void runSendAction("schedule_send")}
                    disabled={actionBusy !== null}
                    className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ee] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white cursor-pointer"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Schedule send (IST)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void runSendAction("generate_followup")}
                  disabled={actionBusy !== null}
                  data-testid="generate-followup-d7-btn"
                  className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#0032ff]/30 bg-[#e9edff] px-3 py-2 text-[12px] font-semibold text-[#0032ff] hover:bg-[#dbe2ff] dark:bg-[#172452] dark:text-[#9db1ff] cursor-pointer"
                >
                  <Reply className="h-3.5 w-3.5" />
                  <span>Generate Day 7 Follow-up</span>
                </button>

                <button
                  type="button"
                  onClick={() => void runSendAction("mark_bounced")}
                  disabled={actionBusy !== null}
                  className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#b34752]/30 bg-[#fbecef] px-3 py-2 text-[12px] font-semibold text-[#b34752] hover:bg-[#f7d9df] dark:bg-[#391f22] dark:text-[#ff8b94] cursor-pointer"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Mark Bounced &amp; Try Alt Email</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Right Founder Profile + FActScore Proof + Anti-Slop Badge */}
        {activeDraft && (
        <div className="lg:col-span-4 space-y-4">
              {/* FActScore Proof & Anti-Slop Audit Card */}
              <div className="rounded-[14px] border border-[#e6e9ee] bg-white p-4 dark:border-[#2a2a2a] dark:bg-[#111111]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e9ee] pb-2.5 dark:border-[#2a2a2a]">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#14171c] dark:text-white">
                    <Sparkles className="h-3.5 w-3.5 text-[#0032ff] dark:text-[#9db1ff]" />
                    FActScore Proof &amp; Anti-Slop
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold ${
                        activeDraft.hallucinationPassed
                          ? "bg-[#ecfdf5] text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]"
                          : "bg-[#fbecef] text-[#b34752] dark:bg-[#391f22] dark:text-[#ff8b94]"
                      }`}
                    >
                      {activeDraft.hallucinationPassed ? (
                        <ShieldCheck className="h-3 w-3" />
                      ) : (
                        <ShieldAlert className="h-3 w-3" />
                      )}
                      {activeDraft.hallucinationPassed ? "Grounded 100%" : "Audit Warning"}
                    </span>
                    <span className="rounded-full bg-[#e9edff] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
                      Slop: {Math.round(activeDraft.slopScore * 100)}/100
                    </span>
                  </div>
                </div>

                {activeDraft.aiConnectionText && (
                  <div className="mt-3 rounded-[10px] bg-[#e9edff]/65 p-3 text-[12.5px] leading-relaxed text-[#14171c] border-l-[3px] border-l-[#0032ff] dark:bg-[#172452]/65 dark:text-[#f5f5f5]">
                    <div className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-[#0032ff] dark:text-[#9db1ff] mb-1">
                      [ai.connection] · {activeDraft.generationMode}
                    </div>
                    {activeDraft.aiConnectionText}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {verifiedEntities.map((ent) => (
                    <span
                      key={ent}
                      className="inline-flex items-center gap-1 rounded bg-[#ecfdf5] px-2 py-0.5 text-[11px] font-medium text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {ent}
                    </span>
                  ))}
                  {verifiedEntities.length === 0 &&
                    signals.slice(0, 3).map((s) => (
                      <span
                        key={s.key}
                        className="inline-flex items-center gap-1 rounded bg-[#ecfdf5] px-2 py-0.5 text-[11px] font-medium text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {s.token}
                      </span>
                    ))}
                </div>
              </div>

              {/* Founder Context Card */}
              <div className="rounded-[14px] border border-[#e6e9ee] bg-white p-4 space-y-3 dark:border-[#2a2a2a] dark:bg-[#111111]">
                <div>
                  <div className="font-serif text-[21px] font-semibold text-[#14171c] dark:text-white">
                    {activeDraft.founder.fullName}
                  </div>
                  <div className="text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
                    {activeDraft.founder.roleTitle} · {activeDraft.match.startup.name} (
                    {activeDraft.match.startup.stage})
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[11.5px] font-mono text-[#059669] dark:text-[#34d399]">
                    <span>{activeDraft.founder.emailStatus}</span>
                    <span>·</span>
                    <span>{activeDraft.founder.emailConfidence}% confidence</span>
                  </div>
                </div>

                <p className="text-[12.5px] leading-relaxed text-[#5f6672] dark:text-[#a8a8a8]">
                  {activeDraft.founder.bioSummary}
                </p>

                {experience.length > 0 && (
                  <div className="pt-2 border-t border-[#e6e9ee] dark:border-[#2a2a2a]">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] mb-2">
                      <Briefcase className="h-3.5 w-3.5" />
                      Experience
                    </div>
                    <div className="space-y-1.5 text-[12px]">
                      {experience.map((e, i) => (
                        <div key={`${e.company}-${i}`}>
                          <span className="font-semibold text-[#14171c] dark:text-white">{e.role}</span>{" "}
                          <span className="text-[#5f6672] dark:text-[#a8a8a8]">
                            @ {e.company} ({e.period})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {education.length > 0 && (
                  <div className="pt-2 border-t border-[#e6e9ee] dark:border-[#2a2a2a]">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] mb-2">
                      <GraduationCap className="h-3.5 w-3.5" />
                      Education
                    </div>
                    <div className="space-y-1 text-[12px]">
                      {education.map((edu, i) => (
                        <div key={`${edu.school}-${i}`}>
                          <span className="font-semibold text-[#14171c] dark:text-white">{edu.school}</span>{" "}
                          <span className="text-[#5f6672] dark:text-[#a8a8a8]">
                            · {edu.degree} {edu.year}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
        </div>
        )}
      </div>
      )}

      {/* Gmail Compose Modal */}
      {composeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14171c]/45 backdrop-blur-xs p-4"
          onClick={() => setComposeOpen(false)}
        >
          <form
            onSubmit={handleSendCompose}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[16px] border border-[#e6e9ee] bg-white p-5 shadow-2xl space-y-3.5 dark:border-[#2a2a2a] dark:bg-[#111111]"
          >
            <div className="flex items-center justify-between border-b border-[#e6e9ee] pb-3 dark:border-[#2a2a2a]">
              <div>
                <h3 className="text-[16px] font-semibold text-[#14171c] dark:text-white">
                  New Message
                </h3>
                <p className="text-[11.5px] text-[#5f6672] dark:text-[#a8a8a8]">
                  From {userEmail} · Instant delivery + Live Sync
                </p>
              </div>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="rounded-lg p-1.5 text-[#5f6672] hover:bg-[#eef1f5] dark:hover:bg-[#1b1f2a] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] mb-1">
                To
              </label>
              <input
                type="email"
                required
                value={composeTo}
                onChange={(e) => setComposeTo(e.target.value)}
                placeholder="founder@startup.in"
                className="w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3 py-2 text-[13px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] mb-1">
                Subject
              </label>
              <input
                type="text"
                required
                value={composeSubject}
                onChange={(e) => setComposeSubject(e.target.value)}
                placeholder="Rohith x Startup | Quick Engineering Note"
                className="w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3 py-2 text-[13px] font-semibold dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#5f6672] mb-1">
                Message
              </label>
              <textarea
                rows={6}
                required
                value={composeBody}
                onChange={(e) => setComposeBody(e.target.value)}
                placeholder="Write a concise, grounded outreach note..."
                className="w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 p-3 text-[13.5px] leading-relaxed focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-[12px] text-[#5f6672] cursor-pointer">
                <input
                  type="checkbox"
                  checked={composeAttachResume}
                  onChange={(e) => setComposeAttachResume(e.target.checked)}
                  className="accent-[#0032ff]"
                />
                <Paperclip className="h-3.5 w-3.5 text-[#0032ff]" />
                <span>Attach Resume PDF</span>
              </label>

              <button
                type="submit"
                disabled={sendingCompose}
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#0032ff] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0028cc] disabled:opacity-60 cursor-pointer"
              >
                {sendingCompose ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                <span>Send Email</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
