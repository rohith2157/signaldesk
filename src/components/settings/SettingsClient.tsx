"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Eye, FileText, Loader2, Mail, Save, ShieldCheck, Upload, Users } from "lucide-react";

interface TemplateRecord {
  id: string;
  slug: string;
  name: string;
  category: string;
  subjectTpl: string;
  bodyTpl: string;
  isDefault: boolean;
}

interface PastChatRecord {
  id: string;
  rawName: string;
  rawFirm: string | null;
  matchedFounderId: string | null;
}

const TEMPLATE_VARS = [
  "{{founder.firstName}}",
  "{{startup.name}}",
  "{{user.school}}",
  "{{user.degreeMajor}}",
  "{{user.topProjectName}}",
  "{{user.topProjectFact}}",
  "{{match.topSignal}}",
  "[ai.connection]",
  "{{user.signature}}",
];

export function SettingsClient({
  initialTab = "outreach",
  userConfig,
  initialTemplates,
  initialPastChats,
}: {
  initialTab?: "outreach" | "past-chats" | "email-template";
  userConfig: {
    email: string;
    senderEmail: string;
    senderSignature: string;
    safeModeEnabled: boolean;
    dailySendCap: number;
    cadencePreset: string;
  };
  initialTemplates: TemplateRecord[];
  initialPastChats: PastChatRecord[];
}) {
  const [tab, setTab] = useState<"outreach" | "past-chats" | "email-template">(initialTab);

  // Outreach tab state
  const [safeMode, setSafeMode] = useState(userConfig.safeModeEnabled);
  const [senderEmail, setSenderEmail] = useState(userConfig.senderEmail);
  const [dailySendCap, setDailySendCap] = useState(userConfig.dailySendCap);
  const [cadencePreset, setCadencePreset] = useState(userConfig.cadencePreset);
  const [mailpitOnline, setMailpitOnline] = useState<boolean | null>(null);
  const [cloudSandboxMode, setCloudSandboxMode] = useState(false);
  const [savingOutreach, setSavingOutreach] = useState(false);

  // Past chats state
  const [pastChatInput, setPastChatInput] = useState("");
  const [pastChats, setPastChats] = useState<PastChatRecord[]>(initialPastChats);
  const [importingChats, setImportingChats] = useState(false);

  // Template editor state
  const defaultTpl =
    initialTemplates.find((t) => t.slug === "initial-cold-outreach") || initialTemplates[0];
  const [selectedTplId, setSelectedTplId] = useState(defaultTpl?.id || "");
  const [tplName, setTplName] = useState(defaultTpl?.name || "Custom Indian Outreach");
  const [subjectTpl, setSubjectTpl] = useState(
    defaultTpl?.subjectTpl || "{{user.firstName}} x {{startup.name}} — {{match.topSignal}}"
  );
  const [bodyTpl, setBodyTpl] = useState(
    defaultTpl?.bodyTpl ||
      "Hi {{founder.firstName}},\n\n[ai.connection]\n\nI am building {{user.topProjectName}} at {{user.school}}. Would love 15 minutes to chat.\n\n{{user.signature}}"
  );
  const [signature, setSignature] = useState(userConfig.senderSignature);
  const [preview, setPreview] = useState<{
    subject: string;
    bodyMarkdown: string;
    founderName?: string;
    startupName?: string;
  } | null>(null);
  const [savingTpl, setSavingTpl] = useState(false);

  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/mailpit")
      .then((r) => r.json())
      .then((d: { online?: boolean; cloudSandbox?: boolean }) => {
        setMailpitOnline(Boolean(d.online));
        setCloudSandboxMode(Boolean(d.cloudSandbox));
      })
      .catch(() => setMailpitOnline(false));
  }, []);

  const handleSaveOutreach = async () => {
    setSavingOutreach(true);
    setBanner(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          safeModeEnabled: safeMode,
          senderEmail,
          dailySendCap,
          cadencePreset,
        }),
      });
      if (res.ok) {
        setBanner("Outreach & Safe-Send settings saved.");
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setBanner(err.error || "Could not save outreach settings.");
      }
    } finally {
      setSavingOutreach(false);
    }
  };

  const handleImportPastChats = async () => {
    if (!pastChatInput.trim()) return;
    setImportingChats(true);
    setBanner(null);
    try {
      const res = await fetch("/api/settings/past-chats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawInput: pastChatInput }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        imported?: number;
        matchedCount?: number;
        unscheduledCount?: number;
        entries?: PastChatRecord[];
      };
      if (data.ok) {
        setPastChats((prev) => [...(data.entries || []), ...prev]);
        setPastChatInput("");
        setBanner(
          `Imported ${data.imported} rows: ${data.matchedCount} founders marked COMPLETED & deduplicated (${data.unscheduledCount} pending sends cancelled).`
        );
      }
    } finally {
      setImportingChats(false);
    }
  };

  const handlePreviewTemplate = async () => {
    const res = await fetch("/api/settings/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: tplName,
        subjectTpl,
        bodyTpl,
        senderSignature: signature,
        previewOnly: true,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      preview?: { subject: string; bodyMarkdown: string };
      founderName?: string;
      startupName?: string;
    };
    if (data.ok && data.preview) {
      setPreview({
        ...data.preview,
        founderName: data.founderName,
        startupName: data.startupName,
      });
    }
  };

  const handleSaveTemplate = async (applyToUnedited: boolean) => {
    setSavingTpl(true);
    setBanner(null);
    try {
      const res = await fetch("/api/settings/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedTplId || undefined,
          name: tplName,
          subjectTpl,
          bodyTpl,
          senderSignature: signature,
          applyToUneditedDrafts: applyToUnedited,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; updatedDraftsCount?: number };
      if (data.ok) {
        setBanner(
          applyToUnedited
            ? `Template & signature saved. Applied retroactively to ${data.updatedDraftsCount || 0} unedited drafts.`
            : "Template & default signature saved."
        );
      }
    } finally {
      setSavingTpl(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <span className="rounded-full bg-[#e9edff] px-2.5 py-0.5 text-[11px] font-semibold text-[#0032ff] dark:bg-[#172452] dark:text-[#9db1ff]">
          Outreach Guardrails, Past Chats &amp; Templates
        </span>
        <h1 className="mt-1 font-serif text-[30px] font-semibold text-[#14171c] dark:text-[#f5f5f5]">
          Settings
        </h1>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-[11px] border border-[#e6e9ee] bg-white p-1 dark:border-[#2a2a2a] dark:bg-[#111111]">
        {[
          { id: "outreach" as const, label: "Outreach & Safe-Send", icon: ShieldCheck },
          { id: "past-chats" as const, label: "Add past chats", icon: Users },
          { id: "email-template" as const, label: "Email Template Editor", icon: FileText },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-[#0032ff] text-white"
                  : "text-[#5f6672] hover:text-[#14171c] dark:text-[#a8a8a8] dark:hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {banner && (
        <div className="rounded-[10px] border border-[#059669]/30 bg-[#ecfdf5] px-4 py-2.5 text-[13px] font-medium text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
          {banner}
        </div>
      )}

      {/* TAB 1: OUTREACH */}
      {tab === "outreach" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-[14px] border border-[#e6e9ee] bg-white p-6 space-y-5 dark:border-[#2a2a2a] dark:bg-[#111111]">
            <div className="flex items-center justify-between rounded-[12px] border border-[#e6e9ee] bg-[#f3f5f8] p-4 dark:border-[#2a2a2a] dark:bg-[#1b1f2a]">
              <div>
                <div className="text-[14px] font-semibold text-[#14171c] dark:text-white">
                  {cloudSandboxMode ? "Cloud Safe-Send Sandbox Mode" : "Mailpit Safe-Send Mode"}
                </div>
                <p className="text-[12.5px] text-[#5f6672] dark:text-[#a8a8a8]">
                  {cloudSandboxMode
                    ? "Routes all outgoing emails into your persistent Cloud Safe-Send Sandbox so zero external founders are emailed accidentally."
                    : "Routes all outgoing emails to 127.0.0.1:1025 so zero external founders are emailed accidentally."}
                </p>
              </div>
              <input
                type="checkbox"
                checked={safeMode}
                onChange={(e) => setSafeMode(e.target.checked)}
                className="h-5 w-5 accent-[#0032ff] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-semibold text-[#14171c] dark:text-white">
                  Sender Display Email
                </label>
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3 py-2 text-[13.5px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-semibold text-[#14171c] dark:text-white">
                  Daily Mailbox Cap (Warmup Safe)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={dailySendCap}
                  onChange={(e) => setDailySendCap(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3 py-2 text-[13.5px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-semibold text-[#14171c] dark:text-white">
                Automated Follow-Up Cadence (IST 09:30–17:30 Window)
              </label>
              <select
                value={cadencePreset}
                onChange={(e) => setCadencePreset(e.target.value)}
                className="mt-1.5 w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3 py-2 text-[13.5px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
              >
                <option value="STANDARD_D7_D14_D21">Standard SignalDesk Cadence (Day 7 / Day 14 / Day 21)</option>
                <option value="FOUNDER_FAST_D4_D11_D21">Seed Fast-Bump Cadence (Day 4 / Day 11 / Day 21)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => void handleSaveOutreach()}
              disabled={savingOutreach}
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#0032ff] px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-[#0028cc] cursor-pointer"
            >
              {savingOutreach ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>Save Outreach Settings</span>
            </button>
          </div>

          <div className="lg:col-span-5 rounded-[14px] border border-[#e6e9ee] bg-white p-6 space-y-3 dark:border-[#2a2a2a] dark:bg-[#111111]">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#14171c] dark:text-white">
                Safe-Send Sandbox Status
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  mailpitOnline
                    ? "bg-[#ecfdf5] text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]"
                    : "bg-[#fbecef] text-[#b34752]"
                }`}
              >
                {mailpitOnline === null
                  ? "Checking..."
                  : cloudSandboxMode
                    ? "Online (Cloud Safe-Send)"
                    : mailpitOnline
                      ? "Online (Mailpit :8025)"
                      : "Offline"}
              </span>
            </div>
            <p className="text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
              Send window enforces randomized jitter inside <strong>09:30–17:30 IST (Mon–Sat)</strong> with RFC 8058 one-click unsubscribe headers.
            </p>
            <a
              href={cloudSandboxMode ? "/app/inbox" : "http://127.0.0.1:8025"}
              target={cloudSandboxMode ? undefined : "_blank"}
              rel={cloudSandboxMode ? undefined : "noreferrer"}
              className="inline-flex items-center gap-2 rounded-[9px] border border-[#e6e9ee] px-4 py-2 text-[13px] font-semibold text-[#0032ff] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:text-[#9db1ff]"
            >
              <Mail className="h-4 w-4" />
              <span>
                {cloudSandboxMode ? "Open Live Safe-Send Inbox" : "Open Mailpit Web Inbox (127.0.0.1:8025)"}
              </span>
            </a>
          </div>
        </div>
      )}

      {/* TAB 2: ADD PAST CHATS */}
      {tab === "past-chats" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-[14px] border border-[#e6e9ee] bg-white p-6 space-y-4 dark:border-[#2a2a2a] dark:bg-[#111111]">
            <h2 className="text-[16px] font-semibold text-[#14171c] dark:text-white">
              Add past chats (CSV or paste list)
            </h2>
            <p className="text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
              Paste <code className="font-mono">name, startup, linkedin_url</code> lines (one per line). Matched founders are immediately marked <strong>COMPLETED</strong>, removed from People recommendations, and any scheduled sends are pulled back safely.
            </p>

            <textarea
              rows={6}
              value={pastChatInput}
              onChange={(e) => setPastChatInput(e.target.value)}
              placeholder={"Neha Gupta, Keploy\nSoham Ganatra, Composio, https://linkedin.com/in/soham"}
              className="w-full rounded-[10px] border border-[#e6e9ee] bg-[#f3f5f8]/50 p-3 font-mono text-[12.5px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleImportPastChats()}
                disabled={importingChats || !pastChatInput.trim()}
                className="inline-flex items-center gap-2 rounded-[9px] bg-[#0032ff] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0028cc] disabled:opacity-50 cursor-pointer"
              >
                {importingChats ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                <span>Import &amp; Deduplicate</span>
              </button>

              <label className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ee] px-3 py-2 text-[12.5px] font-medium text-[#14171c] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:text-white cursor-pointer">
                <FileText className="h-3.5 w-3.5" />
                <span>Load CSV File</span>
                <input
                  type="file"
                  accept=".csv,.txt"
                  className="sr-only"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) setPastChatInput(await f.text());
                  }}
                />
              </label>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-[14px] border border-[#e6e9ee] bg-white p-6 dark:border-[#2a2a2a] dark:bg-[#111111]">
            <h3 className="text-[14px] font-semibold text-[#14171c] dark:text-white mb-3">
              Recorded Past Chats ({pastChats.length})
            </h3>
            {pastChats.length === 0 ? (
              <p className="text-[13px] text-[#5f6672]">No past chats imported yet.</p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-[#e6e9ee] dark:divide-[#2a2a2a]">
                {pastChats.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between text-[13px]">
                    <div>
                      <span className="font-semibold text-[#14171c] dark:text-white">{p.rawName}</span>
                      {p.rawFirm && (
                        <span className="text-[#5f6672] dark:text-[#a8a8a8]"> · {p.rawFirm}</span>
                      )}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        p.matchedFounderId
                          ? "bg-[#ecfdf5] text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]"
                          : "bg-[#eef1f5] text-[#5f6672] dark:bg-[#1b1f2a]"
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {p.matchedFounderId ? "Suppressed" : "Buffered"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: EMAIL TEMPLATE EDITOR */}
      {tab === "email-template" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 rounded-[14px] border border-[#e6e9ee] bg-white p-6 space-y-4 dark:border-[#2a2a2a] dark:bg-[#111111]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                value={selectedTplId}
                onChange={(e) => {
                  const found = initialTemplates.find((t) => t.id === e.target.value);
                  if (found) {
                    setSelectedTplId(found.id);
                    setTplName(found.name);
                    setSubjectTpl(found.subjectTpl);
                    setBodyTpl(found.bodyTpl);
                  }
                }}
                className="rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8] px-3 py-1.5 text-[13px] font-semibold dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
              >
                {initialTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => void handlePreviewTemplate()}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#e6e9ee] px-3 py-1.5 text-[12.5px] font-semibold text-[#0032ff] hover:border-[#0032ff] dark:border-[#2a2a2a] dark:text-[#9db1ff] cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Live Preview vs Top Founder</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_VARS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setBodyTpl((prev) => `${prev} ${v}`)}
                  className="rounded-md bg-[#e9edff] px-2 py-1 font-mono text-[11px] font-semibold text-[#0032ff] hover:bg-[#dbe2ff] dark:bg-[#172452] dark:text-[#9db1ff] cursor-pointer"
                >
                  {v}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#5f6672] mb-1">Subject Template</label>
              <input
                type="text"
                value={subjectTpl}
                onChange={(e) => setSubjectTpl(e.target.value)}
                className="w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 px-3 py-2 text-[13px] font-semibold dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#5f6672] mb-1">Body Template</label>
              <textarea
                rows={7}
                value={bodyTpl}
                onChange={(e) => setBodyTpl(e.target.value)}
                className="ns-email-typography w-full rounded-[10px] border border-[#e6e9ee] bg-[#f3f5f8]/50 p-3 dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#5f6672] mb-1">Default Email Signature</label>
              <textarea
                rows={2}
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                className="w-full rounded-[9px] border border-[#e6e9ee] bg-[#f3f5f8]/50 p-2.5 text-[13px] dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => void handleSaveTemplate(false)}
                disabled={savingTpl}
                className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#e6e9ee] bg-white px-4 py-2 text-[13px] font-semibold text-[#14171c] dark:border-[#2a2a2a] dark:bg-[#1b1f2a] dark:text-white cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Template</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSaveTemplate(true)}
                disabled={savingTpl}
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#0032ff] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0028cc] cursor-pointer"
              >
                {savingTpl && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save &amp; Apply to Unedited Drafts</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[14px] border border-[#e6e9ee] bg-white p-6 dark:border-[#2a2a2a] dark:bg-[#111111]">
            <h3 className="text-[14px] font-semibold text-[#14171c] dark:text-white mb-2">
              Live Preview (Aptos 12pt)
            </h3>
            {!preview ? (
              <p className="text-[13px] text-[#5f6672] dark:text-[#a8a8a8]">
                Click &ldquo;Live Preview vs Top Founder&rdquo; to compile all template variables and `[ai.connection]` against your #1 ranked Indian founder.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="text-[11.5px] font-mono text-[#0032ff] dark:text-[#9db1ff]">
                  Target: {preview.founderName} · {preview.startupName}
                </div>
                <div className="rounded-[9px] bg-[#f3f5f8] p-3 text-[13px] font-semibold dark:bg-[#1b1f2a]">
                  Subject: {preview.subject}
                </div>
                <pre className="ns-email-typography whitespace-pre-wrap rounded-[10px] border border-[#e6e9ee] p-3.5 text-[#14171c] dark:border-[#2a2a2a] dark:text-[#f5f5f5]">
                  {preview.bodyMarkdown}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
