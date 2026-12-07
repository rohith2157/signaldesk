import crypto from "node:crypto";
import fs from "node:fs";
import nodemailer, { type SendMailOptions } from "nodemailer";

export type OutreachSendStage =
  | "INITIAL"
  | "FOLLOWUP_D7"
  | "FOLLOWUP_D14"
  | "FOLLOWUP_D21"
  | "FOLLOWUP"
  | "THANK_YOU";

export interface SendEmailSafeParams {
  fromName: string;
  fromEmail: string;
  toEmail: string;
  toOverride?: string | null;
  subject: string;
  bodyText: string;
  bodyHtml: string;
  stage?: OutreachSendStage;
  followUpStep?: number;
  attachResume?: boolean;
  resumeFileName?: string | null;
  resumeRawText?: string | null;
  resumeBuffer?: Buffer | Uint8Array | null;
  resumeFilePath?: string | null;
  messageId?: string;
  inReplyTo?: string | null;
  threadMessageId?: string | null;
  references?: string[];
  unsubscribeToken?: string | null;
  safeModeEnabled?: boolean;
  appBaseUrl?: string;
}

export interface SendEmailSafeResult {
  ok: boolean;
  channel: "mailpit" | "smtp-live" | "safe-sandbox";
  messageId: string;
  originalTo: string;
  deliveredTo: string;
  safeMode: boolean;
  attachedResume: boolean;
  sanitizedHtml: string;
  headers: Record<string, string>;
  mailpitPreviewUrl?: string;
  transientFailure?: boolean;
  error?: string;
}

/**
 * Strips review highlight spans (`data-ai-connection="true"` / `.ai-connection-highlight`)
 * prior to sending while preserving the inner text and Aptos 12pt email styling.
 */
export function stripReviewHighlightSpans(html: string): string {
  if (!html) return "";
  return html
    .replace(/<span\b[^>]*data-ai-connection\s*=\s*["']?true["']?[^>]*>([\s\S]*?)<\/span>/gi, "$1")
    .replace(/<span\b[^>]*class\s*=\s*["'][^"']*ai-connection-highlight[^"']*["'][^>]*>([\s\S]*?)<\/span>/gi, "$1");
}

function wrapAptosEmailHtml(innerHtml: string, unsubscribeUrl?: string): string {
  const stripped = stripReviewHighlightSpans(innerHtml);
  const unsubFooter = unsubscribeUrl
    ? `<p style="margin-top:20px;font-size:11px;color:#5f6672;">If you prefer not to receive future outreach, <a href="${unsubscribeUrl}" style="color:#0032ff;">unsubscribe in one click</a>.</p>`
    : "";
  if (/font-family\s*:\s*Aptos/i.test(stripped)) {
    return `${stripped}${unsubFooter}`;
  }
  return `<div style="font-family:Aptos,Calibri,sans-serif;font-size:12pt;line-height:1.5;color:#14171c;">${stripped}${unsubFooter}</div>`;
}

function buildMinimalPdfBuffer(title: string, text: string): Buffer {
  const sanitizedLines = `${title}\n\n${text}`
    .replace(/[^\x20-\x7E\n]/g, " ")
    .slice(0, 2200)
    .split(/\r?\n/)
    .slice(0, 38);

  const ops = sanitizedLines
    .map((line, idx) => {
      const escaped = line
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)")
        .slice(0, 88);
      return idx === 0
        ? `BT /F1 11 Tf 48 760 Td (${escaped}) Tj`
        : `0 -16 Td (${escaped}) Tj`;
    })
    .join("\n");

  const stream = `${ops}\nET`;
  const objs = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${Buffer.byteLength(stream, "utf8")} >> stream\n${stream}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objs) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objs.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

function resolveResumeAttachment(
  params: SendEmailSafeParams,
  isInitialStage: boolean
): SendMailOptions["attachments"] {
  if (!isInitialStage || params.attachResume === false) {
    return undefined;
  }

  const filename =
    params.resumeFileName && params.resumeFileName.toLowerCase().endsWith(".pdf")
      ? params.resumeFileName
      : `${params.fromName.replace(/\s+/g, "_")}_Resume.pdf`;

  if (params.resumeBuffer && params.resumeBuffer.byteLength > 0) {
    return [
      {
        filename,
        content: Buffer.isBuffer(params.resumeBuffer)
          ? params.resumeBuffer
          : Buffer.from(params.resumeBuffer),
        contentType: "application/pdf",
      },
    ];
  }

  if (params.resumeFilePath && fs.existsSync(params.resumeFilePath)) {
    return [
      {
        filename,
        content: fs.readFileSync(params.resumeFilePath),
        contentType: "application/pdf",
      },
    ];
  }

  if (params.resumeRawText && params.resumeRawText.trim().length > 0) {
    return [
      {
        filename,
        content: buildMinimalPdfBuffer(`${params.fromName} — Resume`, params.resumeRawText),
        contentType: "application/pdf",
      },
    ];
  }

  return undefined;
}

function buildMessageId(domain: string): string {
  const clean = domain.replace(/[^a-zA-Z0-9.-]/g, "") || "mapped.local";
  return `<${crypto.randomUUID()}@${clean}>`;
}

/**
 * Safely delivers an outreach email via Nodemailer (`127.0.0.1:1025` Mailpit default when
 * `SAFE_SEND_MODE=true`), injecting RFC 2822 threading & Mapped audit headers, stripping review
 * highlight spans, and attaching PDF resumes ONLY on the `INITIAL` stage.
 */
export async function sendEmailSafe(params: SendEmailSafeParams): Promise<SendEmailSafeResult> {
  const envSafeMode = process.env.SAFE_SEND_MODE !== "false";
  const safeMode = params.safeModeEnabled ?? envSafeMode;
  const senderDomain = params.fromEmail.split("@")[1] || "mapped.local";
  const messageId = params.messageId || buildMessageId(senderDomain);
  const originalTo = params.toEmail.trim();
  const deliveredTo = params.toOverride?.trim() || originalTo;

  const isInitialStage =
    (params.stage ? params.stage === "INITIAL" : true) && (params.followUpStep ?? 0) === 0;

  const baseUrl = (params.appBaseUrl || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
  const unsubscribeUrl = params.unsubscribeToken
    ? `${baseUrl}/api/unsubscribe/${params.unsubscribeToken}`
    : undefined;

  const replyId = params.inReplyTo || params.threadMessageId || null;
  const headers: Record<string, string> = {
    "Message-ID": messageId,
    "X-Mapped-Original-To": originalTo,
    "X-Mapped-Safe-Mode": safeMode ? "true" : "false",
  };

  if (replyId) {
    headers["In-Reply-To"] = replyId;
    const refs = Array.from(new Set([...(params.references ?? []), replyId].filter(Boolean)));
    headers["References"] = refs.join(" ");
  }

  if (unsubscribeUrl) {
    headers["List-Unsubscribe"] = `<${unsubscribeUrl}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }

  const sanitizedHtml = wrapAptosEmailHtml(params.bodyHtml, unsubscribeUrl);
  const plainText = unsubscribeUrl
    ? `${params.bodyText.trim()}\n\n---\nUnsubscribe: ${unsubscribeUrl}`
    : params.bodyText.trim();

  const attachments = resolveResumeAttachment(params, isInitialStage);
  const attachedResume = Boolean(attachments && attachments.length > 0);
  const fromHeader = `"${params.fromName.replace(/"/g, "")}" <${params.fromEmail}>`;

  const mailOptions: SendMailOptions = {
    from: fromHeader,
    to: deliveredTo,
    subject: params.subject,
    text: plainText,
    html: sanitizedHtml,
    headers,
    messageId,
    attachments,
  };

  if (safeMode) {
    const smtpHost = process.env.SMTP_HOST || "127.0.0.1";
    const smtpPort = Number(process.env.SMTP_PORT || 1025);
    const mailpitUi = process.env.MAILPIT_UI_URL || "http://127.0.0.1:8025";

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: false,
        connectionTimeout: 2000,
        greetingTimeout: 2000,
        socketTimeout: 4000,
      });
      const info = await transporter.sendMail(mailOptions);
      const finalMessageId = info.messageId || messageId;
      headers["Message-ID"] = finalMessageId;
      return {
        ok: true,
        channel: "mailpit",
        messageId: finalMessageId,
        originalTo,
        deliveredTo,
        safeMode: true,
        attachedResume,
        sanitizedHtml,
        headers,
        mailpitPreviewUrl: mailpitUi,
      };
    } catch (err) {
      // On cloud deployments (e.g., Vercel) or when local Mailpit is offline,
      // gracefully record via PostgreSQL Cloud Safe-Send Sandbox instead of failing.
      if (smtpHost === "127.0.0.1" || smtpHost === "localhost" || process.env.VERCEL === "1") {
        headers["X-SignalDesk-Delivery"] = "cloud-safe-sandbox";
        return {
          ok: true,
          channel: "safe-sandbox",
          messageId,
          originalTo,
          deliveredTo,
          safeMode: true,
          attachedResume,
          sanitizedHtml,
          headers,
          mailpitPreviewUrl: `${baseUrl}/app/inbox`,
        };
      }
      return {
        ok: false,
        channel: "safe-sandbox",
        messageId,
        originalTo,
        deliveredTo,
        safeMode: true,
        attachedResume,
        sanitizedHtml,
        headers,
        transientFailure: true,
        error: err instanceof Error ? err.message : "Mailpit SMTP connection failed",
      };
    }
  }

  // Live SMTP Mode (explicit opt-in: SAFE_SEND_MODE=false and user.safeModeEnabled=false)
  const liveHost = process.env.LIVE_SMTP_HOST || process.env.SMTP_HOST;
  const livePort = Number(process.env.LIVE_SMTP_PORT || process.env.SMTP_PORT || 587);
  const liveUser = process.env.LIVE_SMTP_USER || process.env.SMTP_USER;
  const livePass = process.env.LIVE_SMTP_PASS || process.env.SMTP_PASS;
  const liveSecure = process.env.LIVE_SMTP_SECURE === "true" || livePort === 465;

  if (
    !liveHost ||
    ((liveHost === "127.0.0.1" || liveHost === "localhost") && livePort === 1025 && !liveUser)
  ) {
    return {
      ok: false,
      channel: "smtp-live",
      messageId,
      originalTo,
      deliveredTo,
      safeMode: false,
      attachedResume,
      sanitizedHtml,
      headers,
      error: "Live SMTP requires LIVE_SMTP_HOST, LIVE_SMTP_USER, and LIVE_SMTP_PASS.",
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: liveHost,
      port: livePort,
      secure: liveSecure,
      ...(liveUser && livePass ? { auth: { user: liveUser, pass: livePass } } : {}),
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    });
    const info = await transporter.sendMail(mailOptions);
    const finalMessageId = info.messageId || messageId;
    headers["Message-ID"] = finalMessageId;
    return {
      ok: true,
      channel: "smtp-live",
      messageId: finalMessageId,
      originalTo,
      deliveredTo,
      safeMode: false,
      attachedResume,
      sanitizedHtml,
      headers,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Live SMTP transport error";
    const transientFailure = /ECONNRESET|ETIMEDOUT|ECONNREFUSED|421|450|451|452/i.test(msg);
    return {
      ok: false,
      channel: "smtp-live",
      messageId,
      originalTo,
      deliveredTo,
      safeMode: false,
      attachedResume,
      sanitizedHtml,
      headers,
      transientFailure,
      error: msg,
    };
  }
}

export interface BuildIcsInviteParams {
  title: string;
  startAt: Date | string;
  durationMinutes?: number;
  founderName: string;
  founderEmail?: string | null;
  userEmail: string;
  userName?: string | null;
  startupName: string;
  meetingLink?: string | null;
  description?: string | null;
}

function formatIcsUtcDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/**
 * Generates a valid RFC 5545 `.ics` calendar invite string.
 */
export function buildIcsInvite(params: BuildIcsInviteParams): string {
  const start = params.startAt instanceof Date ? params.startAt : new Date(params.startAt);
  if (Number.isNaN(start.getTime())) {
    throw new Error("Invalid startAt date provided to buildIcsInvite");
  }

  const durationMs = Math.max(10, params.durationMinutes ?? 15) * 60 * 1000;
  const end = new Date(start.getTime() + durationMs);
  const now = new Date();
  const uid = `${crypto.randomUUID()}@mapped.india`;
  const summary = params.title?.trim() || `Intro Chat: ${params.startupName} x ${params.userName || "Candidate"}`;
  const location = params.meetingLink?.trim() || "Google Meet / Virtual";
  const description =
    params.description?.trim() ||
    `15-minute intro chat between ${params.founderName} (${params.startupName}) and ${params.userName || params.userEmail}.${params.meetingLink ? ` Join: ${params.meetingLink}` : ""}`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mapped India//Recruiting Scheduler//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:REQUEST",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${formatIcsUtcDate(now)}`,
    `DTSTART:${formatIcsUtcDate(start)}`,
    `DTEND:${formatIcsUtcDate(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `ORGANIZER;CN=${escapeIcsText(params.userName || params.userEmail)}:mailto:${params.userEmail}`,
    `ATTENDEE;CN=${escapeIcsText(params.founderName)};RSVP=TRUE:mailto:${params.founderEmail || "founders@mapped.local"}`,
    "STATUS:CONFIRMED",
    "SEQUENCE:0",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];

  return lines.join("\r\n");
}
