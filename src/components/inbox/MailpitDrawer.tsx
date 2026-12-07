"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Mail, Paperclip, RefreshCw, X } from "lucide-react";

interface MailpitSummary {
  ID: string;
  Subject: string;
  From: { Address: string; Name: string };
  To: Array<{ Address: string; Name: string }>;
  Created: string;
  Attachments: number;
  Snippet: string;
}

export function MailpitDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<MailpitSummary[]>([]);
  const [online, setOnline] = useState(true);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/mailpit");
      const data = (await res.json()) as { online?: boolean; messages?: MailpitSummary[] };
      setOnline(Boolean(data.online));
      setMessages(data.messages || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) void load();
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#14171c]/35 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="h-full w-full max-w-md overflow-y-auto border-l border-[#e6e9ee] bg-white p-5 shadow-2xl dark:border-[#2a2a2a] dark:bg-[#111111]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e6e9ee] pb-3 dark:border-[#2a2a2a]">
          <div>
            <h3 className="text-[16px] font-semibold text-[#14171c] dark:text-white">
              Mailpit Safe-Send Sandbox
            </h3>
            <p className="text-[12px] text-[#5f6672] dark:text-[#a8a8a8]">
              127.0.0.1:1025 SMTP · {online ? "Connected" : "Offline"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-[8px] border border-[#e6e9ee] p-1.5 text-[#5f6672] hover:text-[#14171c] dark:border-[#2a2a2a] cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <a
              href="http://127.0.0.1:8025"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-[8px] bg-[#0032ff] px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#0028cc]"
            >
              <span>:8025</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-[8px] border border-[#e6e9ee] p-1.5 text-[#5f6672] dark:border-[#2a2a2a] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {messages.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#e6e9ee] p-6 text-center text-[13px] text-[#5f6672] dark:border-[#2a2a2a]">
              No emails captured in Mailpit yet. Click &ldquo;Email me a copy&rdquo; or &ldquo;Send now&rdquo; on any draft.
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.ID}
                className="rounded-[12px] border border-[#e6e9ee] bg-[#f3f5f8]/65 p-3.5 dark:border-[#2a2a2a] dark:bg-[#1b1f2a]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#0032ff] dark:text-[#9db1ff]">
                    <Mail className="h-3 w-3" />
                    {m.To?.[0]?.Address}
                  </span>
                  {m.Attachments > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#ecfdf5] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#059669] dark:bg-[#06281e] dark:text-[#34d399]">
                      <Paperclip className="h-3 w-3" />
                      PDF
                    </span>
                  )}
                </div>
                <div className="mt-1 font-semibold text-[13px] text-[#14171c] dark:text-white">
                  {m.Subject}
                </div>
                <p className="mt-1 text-[12px] text-[#5f6672] dark:text-[#a8a8a8] line-clamp-2">
                  {m.Snippet}
                </p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
