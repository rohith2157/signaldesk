import crypto from "node:crypto";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { sendEmailSafe } from "@/lib/mail/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAILPIT_UI_BASE = (process.env.MAILPIT_UI_URL || "http://127.0.0.1:8025").replace(/\/$/, "");

interface MailpitAddress {
  Name: string;
  Address: string;
}

interface MailpitListSummary {
  ID: string;
  MessageID: string;
  Read: boolean;
  From: MailpitAddress;
  To: MailpitAddress[];
  Cc?: MailpitAddress[] | null;
  Subject: string;
  Created: string;
  Tags?: string[];
  Size: number;
  Attachments: number;
  Snippet: string;
}

function normalizeSubjectKey(subject: string): string {
  return subject
    .replace(/^(re|fwd|fw)\s*:\s*/gi, "")
    .replace(/^\[copy\]\s*/gi, "")
    .trim()
    .toLowerCase();
}

export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const messageId = searchParams.get("id");
  const partId = searchParams.get("part");
  const query = (searchParams.get("q") || "").trim();
  const peek = searchParams.get("peek") === "1";

  try {
    // Stream / download raw attachment part directly from Mailpit
    if (messageId && partId) {
      const partRes = await fetch(
        `${MAILPIT_UI_BASE}/api/v1/message/${encodeURIComponent(messageId)}/part/${encodeURIComponent(partId)}`,
        { signal: AbortSignal.timeout(4000), cache: "no-store" }
      );
      if (!partRes.ok) {
        return NextResponse.json({ ok: false, error: "Attachment not found" }, { status: 404 });
      }
      const filename = searchParams.get("filename") || `attachment-${partId}.pdf`;
      const bytes = await partRes.arrayBuffer();
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": partRes.headers.get("content-type") || "application/pdf",
          "Content-Disposition": `inline; filename="${filename.replace(/"/g, "")}"`,
        },
      });
    }

    // Fetch single full message + RFC 2822 headers (marks read in Mailpit like Gmail open)
    if (messageId) {
      const [msgRes, hdrRes] = await Promise.all([
        fetch(`${MAILPIT_UI_BASE}/api/v1/message/${encodeURIComponent(messageId)}`, {
          signal: AbortSignal.timeout(2500),
          cache: "no-store",
        }),
        fetch(`${MAILPIT_UI_BASE}/api/v1/message/${encodeURIComponent(messageId)}/headers`, {
          signal: AbortSignal.timeout(2500),
          cache: "no-store",
        }).catch(() => null),
      ]);

      if (!msgRes.ok) {
        return NextResponse.json({ ok: false, error: "Message not found in Mailpit" }, { status: 404 });
      }

      const msg = await msgRes.json();
      const headers = hdrRes && hdrRes.ok ? await hdrRes.json() : {};

      if (!peek) {
        void fetch(`${MAILPIT_UI_BASE}/api/v1/messages`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ IDs: [messageId], Read: true }),
          signal: AbortSignal.timeout(1500),
        }).catch(() => {});
      }

      return NextResponse.json({ ok: true, message: msg, headers });
    }

    // List or Search Mailpit messages live
    const endpoint = query
      ? `${MAILPIT_UI_BASE}/api/v1/search?query=${encodeURIComponent(query)}&limit=100`
      : `${MAILPIT_UI_BASE}/api/v1/messages?limit=100`;

    const [mpRes, userMatches] = await Promise.all([
      fetch(endpoint, { signal: AbortSignal.timeout(2500), cache: "no-store" }),
      prisma.matchResult.findMany({
        where: { userId: user.id },
        select: {
          id: true,
          pipelineStage: true,
          founder: {
            select: {
              id: true,
              fullName: true,
              email: true,
              roleTitle: true,
            },
          },
          startup: {
            select: {
              name: true,
              domain: true,
              sector: true,
              city: true,
            },
          },
        },
      }),
    ]);

    if (!mpRes.ok) {
      return NextResponse.json({ ok: false, online: false, messages: [] }, { status: 200 });
    }

    const data = (await mpRes.json()) as {
      total?: number;
      unread?: number;
      messages_unread?: number;
      messages?: MailpitListSummary[];
    };

    const userAddresses = new Set(
      [user.email, user.senderEmail]
        .filter(Boolean)
        .map((e) => String(e).trim().toLowerCase())
    );

    const byEmail = new Map<
      string,
      {
        matchId: string;
        founderId: string;
        founderName: string;
        roleTitle: string;
        startupName: string;
        sector: string;
        pipelineStage: string;
      }
    >();

    for (const m of userMatches) {
      if (m.founder.email) {
        byEmail.set(m.founder.email.trim().toLowerCase(), {
          matchId: m.id,
          founderId: m.founder.id,
          founderName: m.founder.fullName,
          roleTitle: m.founder.roleTitle,
          startupName: m.startup.name,
          sector: m.startup.sector,
          pipelineStage: m.pipelineStage,
        });
      }
    }

    const rawMessages = data.messages || [];
    const threadCounts = new Map<string, number>();
    for (const m of rawMessages) {
      const key = normalizeSubjectKey(m.Subject || "");
      threadCounts.set(key, (threadCounts.get(key) || 0) + 1);
    }

    const enriched = rawMessages.map((m) => {
      const fromAddr = (m.From?.Address || "").trim().toLowerCase();
      const toAddr = (m.To?.[0]?.Address || "").trim().toLowerCase();
      const founderMeta = byEmail.get(fromAddr) || byEmail.get(toAddr) || null;
      const isInbound =
        Boolean(byEmail.has(fromAddr) && !userAddresses.has(fromAddr)) ||
        Boolean(userAddresses.has(toAddr) && !userAddresses.has(fromAddr));
      const threadKey = normalizeSubjectKey(m.Subject || m.ID);

      return {
        ...m,
        direction: isInbound ? ("inbound" as const) : ("outbound" as const),
        threadKey,
        threadCount: threadCounts.get(threadKey) || 1,
        matchContext: founderMeta,
      };
    });

    const inboundCount = enriched.filter((m) => m.direction === "inbound").length;
    const outboundCount = enriched.filter((m) => m.direction === "outbound").length;

    return NextResponse.json({
      ok: true,
      online: true,
      webUrl: MAILPIT_UI_BASE,
      total: data.total ?? enriched.length,
      unread: data.unread ?? data.messages_unread ?? enriched.filter((m) => !m.Read).length,
      inboundCount,
      outboundCount,
      messages: enriched,
    });
  } catch {
    return NextResponse.json({ ok: false, online: false, messages: [] }, { status: 200 });
  }
}

const MailpitActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("mark_read"),
    ids: z.array(z.string().min(1)).min(1),
  }),
  z.object({
    action: z.literal("mark_unread"),
    ids: z.array(z.string().min(1)).min(1),
  }),
  z.object({
    action: z.literal("delete"),
    ids: z.array(z.string().min(1)).min(1),
  }),
  z.object({
    action: z.literal("send_compose"),
    toEmail: z.string().email(),
    subject: z.string().min(1).max(240),
    bodyText: z.string().min(1).max(12000),
    bodyHtml: z.string().max(24000).optional(),
    inReplyTo: z.string().optional().nullable(),
    references: z.array(z.string()).optional(),
    attachResume: z.boolean().optional(),
    matchId: z.string().optional().nullable(),
    founderId: z.string().optional().nullable(),
  }),
  z.object({
    action: z.literal("simulate_founder_reply"),
    founderEmail: z.string().email(),
    founderName: z.string().min(1).max(120),
    subject: z.string().min(1).max(240),
    bodyText: z.string().min(1).max(8000).optional(),
    inReplyTo: z.string().optional().nullable(),
    matchId: z.string().optional().nullable(),
    founderId: z.string().optional().nullable(),
  }),
]);

export async function POST(req: Request) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = MailpitActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "Invalid mailbox request" },
        { status: 400 }
      );
    }

    const payload = parsed.data;

    if (payload.action === "mark_read" || payload.action === "mark_unread") {
      const res = await fetch(`${MAILPIT_UI_BASE}/api/v1/messages`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ IDs: payload.ids, Read: payload.action === "mark_read" }),
        signal: AbortSignal.timeout(2500),
      });
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: "Mailpit update failed" }, { status: 502 });
      }
      return NextResponse.json({ ok: true, action: payload.action, count: payload.ids.length });
    }

    if (payload.action === "delete") {
      const res = await fetch(`${MAILPIT_UI_BASE}/api/v1/messages`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ IDs: payload.ids }),
        signal: AbortSignal.timeout(2500),
      });
      if (!res.ok) {
        return NextResponse.json({ ok: false, error: "Mailpit delete failed" }, { status: 502 });
      }
      return NextResponse.json({ ok: true, action: "delete", count: payload.ids.length });
    }

    if (payload.action === "send_compose") {
      const fromEmail = user.senderEmail || user.email;
      const htmlBody =
        payload.bodyHtml?.trim() ||
        `<p>${payload.bodyText
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\n\n/g, "</p><p>")
          .replace(/\n/g, "<br/>")}</p>`;

      const sendRes = await sendEmailSafe({
        fromName: user.fullName,
        fromEmail,
        toEmail: payload.toEmail,
        subject: payload.subject,
        bodyText: payload.bodyText,
        bodyHtml: htmlBody,
        stage: payload.inReplyTo ? "FOLLOWUP" : "INITIAL",
        followUpStep: payload.inReplyTo ? 1 : 0,
        attachResume: Boolean(payload.attachResume),
        resumeFileName: user.profile?.resumeFileName,
        resumeRawText: user.profile?.resumeRawText,
        inReplyTo: payload.inReplyTo ?? null,
        references: payload.references ?? [],
        safeModeEnabled: user.safeModeEnabled,
      });

      if (!sendRes.ok) {
        return NextResponse.json({ ok: false, error: sendRes.error || "Send failed" }, { status: 502 });
      }

      if (payload.founderId) {
        await prisma.outreachEvent.create({
          data: {
            userId: user.id,
            founderId: payload.founderId,
            eventType: "DISPATCHED",
            channel: sendRes.channel,
            executedAt: new Date(),
            payloadJson: {
              mode: payload.inReplyTo ? "MANUAL_REPLY" : "MANUAL_COMPOSE",
              toEmail: payload.toEmail,
              subject: payload.subject,
              messageId: sendRes.messageId,
            },
          },
        });
      }

      return NextResponse.json({
        ok: true,
        action: "send_compose",
        messageId: sendRes.messageId,
        attachedResume: sendRes.attachedResume,
      });
    }

    // simulate_founder_reply: injects realistic inbound reply directly into Mailpit SMTP + updates CRM pipeline
    const smtpHost = process.env.SMTP_HOST || "127.0.0.1";
    const smtpPort = Number(process.env.SMTP_PORT || 1025);
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: false,
      connectionTimeout: 2000,
    });

    const userEmail = user.senderEmail || user.email;
    const replySubject = /^re:/i.test(payload.subject) ? payload.subject : `Re: ${payload.subject}`;
    const replyText =
      payload.bodyText?.trim() ||
      `Hi ${user.firstName},\n\nThanks for reaching out — loved seeing the specific overlap with what we are building. Are you free for a quick 15-minute intro chat tomorrow around 4 PM IST?\n\nBest,\n${payload.founderName}`;
    const replyHtml = `<div style="font-family:Aptos,Calibri,'Segoe UI',sans-serif;font-size:12pt;line-height:1.58;color:#14171c;"><p>${replyText
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n\n/g, "</p><p>")
      .replace(/\n/g, "<br/>")}</p></div>`;

    const msgId = `<reply-${crypto.randomUUID()}@${payload.founderEmail.split("@")[1] || "founder.in"}>`;
    const headers: Record<string, string> = {
      "Message-ID": msgId,
      "X-SignalDesk-Direction": "inbound",
    };
    if (payload.inReplyTo) {
      headers["In-Reply-To"] = payload.inReplyTo.startsWith("<") ? payload.inReplyTo : `<${payload.inReplyTo}>`;
      headers["References"] = headers["In-Reply-To"];
    }

    await transporter.sendMail({
      from: `"${payload.founderName.replace(/"/g, "")}" <${payload.founderEmail}>`,
      to: `"${user.fullName.replace(/"/g, "")}" <${userEmail}>`,
      subject: replySubject,
      text: replyText,
      html: replyHtml,
      messageId: msgId,
      headers,
    });

    // Update CRM MatchResult + Analytics if matched to founder
    const targetFounder =
      payload.founderId
        ? { id: payload.founderId }
        : await prisma.founder.findFirst({
            where: { email: { equals: payload.founderEmail, mode: "insensitive" } },
            select: { id: true },
          });

    if (targetFounder) {
      const match =
        payload.matchId
          ? await prisma.matchResult.findUnique({ where: { id: payload.matchId } })
          : await prisma.matchResult.findFirst({
              where: { userId: user.id, founderId: targetFounder.id },
            });

      if (match) {
        await prisma.$transaction([
          prisma.matchResult.update({
            where: { id: match.id },
            data: { pipelineStage: "REPLIED", lastContactedAt: new Date() },
          }),
          prisma.outreachEvent.create({
            data: {
              userId: user.id,
              founderId: targetFounder.id,
              eventType: "REPLY_DETECTED",
              channel: "mailpit-inbound",
              executedAt: new Date(),
              payloadJson: {
                fromEmail: payload.founderEmail,
                subject: replySubject,
                messageId: msgId,
              },
            },
          }),
        ]);
      }
    }

    return NextResponse.json({
      ok: true,
      action: "simulate_founder_reply",
      messageId: msgId,
      subject: replySubject,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Mailbox action failed" },
      { status: 500 }
    );
  }
}
