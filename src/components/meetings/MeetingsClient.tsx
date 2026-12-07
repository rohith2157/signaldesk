"use client";

import { useState } from "react";
import { Calendar, Download, Loader2, Plus, Save, Send, Trash2, Video, X } from "lucide-react";

export interface MeetingItem {
  id: string;
  title: string;
  scheduledAt: string;
  meetingLink: string | null;
  notes: string | null;
  thankYouDraftId: string | null;
  founder: {
    id: string;
    fullName: string;
    roleTitle: string;
    email: string | null;
    startup: {
      name: string;
      stage: string;
      city: string;
    };
  };
  thankYouDraft: {
    id: string;
    subject: string;
    bodyMarkdown: string;
    status: string;
  } | null;
}

export interface EligibleMatchOption {
  id: string;
  founder: { fullName: string; roleTitle: string };
  startup: { name: string };
}

export function MeetingsClient({
  initialMeetings,
  eligibleMatches,
}: {
  initialMeetings: MeetingItem[];
  eligibleMatches: EligibleMatchOption[];
}) {
  const [meetings, setMeetings] = useState<MeetingItem[]>(initialMeetings);
  const [selectedId, setSelectedId] = useState<string | null>(initialMeetings[0]?.id ?? null);
  const [modalOpen, setModalOpen] = useState(false);

  // Modal fields (local browser timezone for datetime-local input, avoiding UTC shift bug)
  const [matchId, setMatchId] = useState(eligibleMatches[0]?.id || "");
  const [scheduledAt, setScheduledAt] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setHours(16, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [meetingLink, setMeetingLink] = useState("https://meet.google.com/signaldesk-intro");
  const [creating, setCreating] = useState(false);

  const selected = meetings.find((m) => m.id === selectedId) ?? null;
  const [notes, setNotes] = useState(selected?.notes || "");
  const [savingNotes, setSavingNotes] = useState(false);
  const [sendingThankYou, setSendingThankYou] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const selectMeeting = (m: MeetingItem) => {
    setSelectedId(m.id);
    setNotes(m.notes || "");
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchId) return;
    setCreating(true);
    try {
      const res = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchId, scheduledAt, meetingLink }),
      });
      const data = (await res.json()) as { ok?: boolean; meeting?: MeetingItem; error?: string };
      if (res.ok && data.ok && data.meeting) {
        setMeetings((prev) => [...prev, data.meeting!]);
        selectMeeting(data.meeting);
        setModalOpen(false);
        setToast("Booked 15-minute intro call & auto-generated Thank-You draft.");
      } else {
        setToast(data.error || "Could not schedule meeting — check time & link.");
      }
    } finally {
      setCreating(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selected) return;
    setSavingNotes(true);
    try {
      const res = await fetch("/api/meetings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: selected.id, notes }),
      });
      if (res.ok) {
        setMeetings((prev) => prev.map((m) => (m.id === selected.id ? { ...m, notes } : m)));
        setToast("Meeting notes saved.");
      }
    } finally {
      setSavingNotes(false);
    }
  };

  const handleSendThankYou = async () => {
    if (!selected?.thankYouDraft) return;
    setSendingThankYou(true);
    try {
      const res = await fetch("/api/drafts/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draftId: selected.thankYouDraft.id, action: "send_now" }),
      });
      const data = (await res.json()) as { ok?: boolean; mailpitPreviewUrl?: string };
      if (data.ok) {
        setMeetings((prev) =>
          prev.map((m) =>
            m.id === selected.id && m.thankYouDraft
              ? { ...m, thankYouDraft: { ...m.thankYouDraft, status: "DISPATCHED" } }
              : m
          )
        );
        setToast(`Thank-You note sent safely to Mailpit (${data.mailpitPreviewUrl || ":8025"}).`);
      }
    } finally {
      setSendingThankYou(false);
    }
  };

  const handleArchive = async (id: string) => {
    await fetch("/api/meetings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isArchivedFromUi: true }),
    });
    const next = meetings.filter((m) => m.id !== id);
    setMeetings(next);
    if (next[0]) selectMeeting(next[0]);
    else setSelectedId(null);
    setToast("Removed meeting from active view (notes & Pipeline history preserved).");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="rounded-full bg-[#e9edff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
            15-Min Intro Calls · .ics &amp; Thank-You Notes
          </span>
          <h1 className="mt-1 font-serif text-[30px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
            Meetings
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#0032ff] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0028cc] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Book 15-min call</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-[10px] border border-[#059669]/30 bg-[#ecfdf5] px-4 py-2.5 text-[13px] font-medium text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
          {toast}
        </div>
      )}

      {/* Book Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14171c]/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[16px] border border-[#e6e9ee] bg-white p-6 shadow-xl dark:border-[#2a2a2a] dark:bg-[#111111]">
            <div className="flex items-center justify-between border-b border-[#e6e9ee] pb-3 dark:border-[#2a2a2a]">
              <h2 className="font-serif text-[22px] font-semibold text-[#14171c] dark:text-white">
                Book 15-Min Intro Call
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#5f6672] hover:text-[#14171c] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="block text-[12.5px] font-semibold text-[#14171c] dark:text-white">
                  Founder
                </label>
                <select
                  value={matchId}
                  onChange={(e) => setMatchId(e.target.value)}
                  className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8] px-3 py-2 text-[13px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
                >
                  {eligibleMatches.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.founder.fullName} — {m.startup.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-[#14171c] dark:text-white">
                  Date &amp; Time (IST)
                </label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8] px-3 py-2 text-[13px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-[#14171c] dark:text-white">
                  Video Call Link
                </label>
                <input
                  type="url"
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                  className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8] px-3 py-2 text-[13px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
                />
              </div>
              <button
                type="submit"
                disabled={creating || !matchId}
                className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#0032ff] px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#0028cc] disabled:opacity-60 cursor-pointer"
              >
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Schedule Call &amp; Create Thank-You Draft</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Unified Master-Detail View */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 rounded-[14px] border border-[#e6e9ee] bg-white divide-y divide-[#e6e9ee] dark:border-[#2a2a2a] dark:bg-[#111111] dark:divide-[#2a2a2a]">
          {meetings.length === 0 ? (
            <div className="p-8 text-center text-[13.5px] text-[#5f6672] dark:text-[#a8a8a8]">
              <Calendar className="mx-auto mb-2 h-7 w-7 opacity-45" />
              No meetings scheduled yet. Click &ldquo;Book 15-min call&rdquo; to schedule one.
            </div>
          ) : (
            meetings.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => selectMeeting(m)}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  m.id === selected?.id
                    ? "bg-[#e9edff]/75 border-l-[3px] border-l-[#0032ff] dark:bg-[#172452]/70"
                    : "hover:bg-[#f3f5f8] dark:hover:bg-[#1b1f2a]/60"
                }`}
              >
                <div className="font-semibold text-[14px] text-[#14171c] dark:text-white">{m.title}</div>
                <div className="mt-1 text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
                  {m.founder.fullName} · {m.founder.startup.name}
                </div>
                <div className="mt-1 font-mono text-[11.5px] text-[#0032ff] dark:text-[#9db1ff]">
                  {new Date(m.scheduledAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
                </div>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7 rounded-[14px] border border-[#e6e9ee] bg-white p-5 dark:border-[#2a2a2a] dark:bg-[#111111]">
          {!selected ? (
            <div className="py-20 text-center text-[14px] text-[#5f6672] dark:text-[#a8a8a8]">
              Select a meeting to view details, download `.ics`, edit notes, and send Thank-You follow-up.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e6e9ee] pb-4 dark:border-[#2a2a2a]">
                <div>
                  <h2 className="font-serif text-[24px] font-semibold text-[#14171c] dark:text-white">
                    {selected.title}
                  </h2>
                  <p className="text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
                    {selected.founder.fullName} ({selected.founder.roleTitle} at {selected.founder.startup.name})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={`/api/meetings?icsId=${selected.id}`}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e6e9ee] bg-[#f3f5f8] px-3 py-1.5 text-[12px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white"
                  >
                    <Download className="h-3.5 w-3.5 text-[#0032ff] dark:text-[#9db1ff]" />
                    <span>Download .ics</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleArchive(selected.id)}
                    className="inline-flex items-center gap-1 rounded-[8px] border border-[#e6e9ee] px-2.5 py-1.5 text-[12px] text-[#5f6672] hover:text-[#b34752] dark:border-[#2a2a2a] cursor-pointer"
                    title="Archive from active list (keeps notes & Pipeline history)"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {selected.meetingLink && (
                <div className="flex items-center gap-2 text-[13px]">
                  <Video className="h-4 w-4 text-[#0032ff] dark:text-[#9db1ff]" />
                  <a
                    href={selected.meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#0032ff] hover:underline dark:text-[#9db1ff]"
                  >
                    {selected.meetingLink}
                  </a>
                </div>
              )}

              {/* Notes */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[12px] font-semibold uppercase tracking-wider text-[#5f6672]">
                    Meeting Notes (Saved independently)
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleSaveNotes()}
                    disabled={savingNotes}
                    className="inline-flex items-center gap-1 rounded-[7px] border border-[#e6e9ee] px-2.5 py-1 text-[11.5px] font-semibold text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:text-white cursor-pointer"
                  >
                    {savingNotes ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                    <span>Save Notes</span>
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Key takeaways, engineering roadmap bottlenecks, next action items..."
                  className="w-full rounded-[10px] border border-[#e6e9ee] bg-[#f3f5f8]/50 p-3 text-[13px] text-[#14171c] focus:border-[#0032ff] focus:bg-white focus:outline-none dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white"
                />
              </div>

              {/* Linked Auto-Generated Thank-You Draft */}
              {selected.thankYouDraft && (
                <div className="rounded-[12px] border border-[#e6e9ee] bg-[#f3f5f8]/60 p-4 dark:border-[#2a2a2a] dark:bg-[#1b1f2a]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[12px] font-semibold text-[#14171c] dark:text-white">
                      Auto-Generated Thank-You Draft ({selected.thankYouDraft.status})
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleSendThankYou()}
                      disabled={sendingThankYou || selected.thankYouDraft.status === "DISPATCHED"}
                      className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#0032ff] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#0028cc] disabled:opacity-50 cursor-pointer"
                    >
                      {sendingThankYou ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                      <span>
                        {selected.thankYouDraft.status === "DISPATCHED" ? "Sent" : "Send Thank-You"}
                      </span>
                    </button>
                  </div>
                  <div className="text-[12px] font-semibold text-[#5f6672] dark:text-[#a8a8a8] mb-1">
                    Subject: {selected.thankYouDraft.subject}
                  </div>
                  <pre className="ns-email-typography whitespace-pre-wrap text-[#14171c] dark:text-[#f5f5f5]">
                    {selected.thankYouDraft.bodyMarkdown}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
