import crypto from "node:crypto";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import nodemailer from "nodemailer";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionUser, type SessionUserWithProfile } from "@/lib/auth";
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

function isLocalMailpitConfigured(): boolean {
  if (process.env.VERCEL === "1") return false;
  return true;
}

interface CloudEventPayload {
  messageId?: string;
  fromName?: string;
  fromEmail?: string;
  toEmail?: string;
  originalTo?: string;
  deliveredTo?: string;
  subject?: string;
  snippet?: string;
  bodyText?: string;
  bodyHtml?: string;
  attachedResume?: boolean;
  inReplyTo?: string | null;
  read?: boolean;
  deleted?: boolean;
  mode?: string;
}

async function listCloudSandboxMessages(user: SessionUserWithProfile, query: string) {
  const [events, dispatchedDrafts, userMatches] = await Promise.all([
    prisma.outreachEvent.findMany({
      where: {
        userId: user.id,
        eventType: { in: ["DISPATCHED", "TEST_MAILPIT_SENT", "REPLY_DETECTED"] },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        founder: { include: { startup: true } },
        draft: true,
      },
    }),
    prisma.emailDraft.findMany({
      where: { userId: user.id, status: "DISPATCHED" },
      orderBy: { sentAt: "desc" },
      take: 50,
      include: {
        founder: true,
        match: { include: { startup: true } },
      },
    }),
    prisma.matchResult.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        pipelineStage: true,
        founder: { select: { id: true, fullName: true, email: true, roleTitle: true } },
        startup: { select: { name: true, sector: true } },
      },
    }),
  ]);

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

  const seenDraftIds = new Set<string>();
  const rawItems: Array<MailpitListSummary & { direction: "inbound" | "outbound"; founderEmail?: string }> = [];

  for (const ev of events) {
    const p = (ev.payloadJson as CloudEventPayload | null) || {};
    if (p.deleted) continue;
    if (ev.draftId) seenDraftIds.add(ev.draftId);

    const isInbound = ev.eventType === "REPLY_DETECTED";
    const founderEmail =
      ev.founder?.email || p.fromEmail || p.originalTo || p.toEmail || "founder@startup.in";
    const subject =
      p.subject || ev.draft?.subject || `${user.firstName} x ${ev.founder?.startup?.name || "Startup"}`;
    const snippet =
      p.snippet ||
      p.bodyText?.slice(0, 180) ||
      ev.draft?.bodyMarkdown?.slice(0, 180) ||
      subject;

    rawItems.push({
      ID: `ev_${ev.id}`,
      MessageID: (p.messageId || `<ev-${ev.id}@signaldesk.in>`).replace(/^<|>$/g, ""),
      Read: p.read !== undefined ? Boolean(p.read) : !isInbound,
      From: isInbound
        ? { Name: ev.founder?.fullName || p.fromName || "Founder", Address: founderEmail }
        : { Name: p.fromName || user.fullName, Address: p.fromEmail || user.senderEmail || user.email },
      To: isInbound
        ? [{ Name: user.fullName, Address: user.senderEmail || user.email }]
        : [{ Name: ev.founder?.fullName || "", Address: p.originalTo || p.toEmail || founderEmail }],
      Subject: subject,
      Created: (ev.executedAt || ev.createdAt).toISOString(),
      Size: (p.bodyText || ev.draft?.bodyMarkdown || snippet).length,
      Attachments: p.attachedResume || ev.draft?.attachResume ? 1 : 0,
      Snippet: snippet,
      direction: isInbound ? "inbound" : "outbound",
      founderEmail,
    });
  }

  for (const d of dispatchedDrafts) {
    if (seenDraftIds.has(d.id)) continue;
    const toAddr = d.founder.email || `founders@${d.match.startup.domain}`;
    rawItems.push({
      ID: `dr_${d.id}`,
      MessageID: (d.smtpMessageId || `<dr-${d.id}@signaldesk.in>`).replace(/^<|>$/g, ""),
      Read: true,
      From: { Name: user.fullName, Address: user.senderEmail || user.email },
      To: [{ Name: d.founder.fullName, Address: toAddr }],
      Subject: d.subject,
      Created: (d.sentAt || d.updatedAt).toISOString(),
      Size: d.bodyMarkdown.length,
      Attachments: d.attachResume && d.followUpStep === 0 ? 1 : 0,
      Snippet: d.bodyMarkdown.slice(0, 180),
      direction: "outbound",
      founderEmail: toAddr,
    });
  }

  const qLower = query.trim().toLowerCase();
  const filtered = qLower
    ? rawItems.filter((m) =>
        `${m.Subject} ${m.Snippet} ${m.From.Address} ${m.To[0]?.Address || ""}`
          .toLowerCase()
          .includes(qLower)
      )
    : rawItems;

  const threadCounts = new Map<string, number>();
  for (const m of filtered) {
    const k = normalizeSubjectKey(m.Subject);
    threadCounts.set(k, (threadCounts.get(k) || 0) + 1);
  }

  const enriched = filtered.map((m) => {
    const lookupAddr = (m.direction === "inbound" ? m.From.Address : m.To[0]?.Address || "").toLowerCase();
    const threadKey = normalizeSubjectKey(m.Subject || m.ID);
    return {
      ...m,
      threadKey,
      threadCount: threadCounts.get(threadKey) || 1,
      matchContext: byEmail.get(lookupAddr) || null,
    };
  });

  return {
    ok: true,
    online: true,
    cloudSandbox: true,
    webUrl: "/app/inbox",
    total: enriched.length,
    unread: enriched.filter((m) => !m.Read).length,
    inboundCount: enriched.filter((m) => m.direction === "inbound").length,
    outboundCount: enriched.filter((m) => m.direction === "outbound").length,
    messages: enriched,
  };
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

  // 1. Handle Cloud Sandbox synthetic IDs (ev_... or dr_...) cleanly anytime
  if (messageId && (messageId.startsWith("ev_") || messageId.startsWith("dr_"))) {
    if (partId === "resume") {
      const content = user.profile?.resumeRawText || `${user.fullName}\n${user.email}`;
      return new NextResponse(content, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `inline; filename="${(user.profile?.resumeFileName || "resume.txt").replace(/"/g, "")}"`,
        },
      });
    }

    if (messageId.startsWith("ev_")) {
      const evId = messageId.slice(3);
      const ev = await prisma.outreachEvent.findFirst({
        where: { id: evId, userId: user.id },
        include: { founder: { include: { startup: true } }, draft: true },
      });
      if (!ev) {
        return NextResponse.json({ ok: false, error: "Message not found" }, { status: 404 });
      }
      const p = (ev.payloadJson as CloudEventPayload | null) || {};
      if (!peek && p.read !== true) {
        await prisma.outreachEvent.update({
          where: { id: ev.id },
          data: { payloadJson: { ...p, read: true } as Prisma.InputJsonValue },
        });
      }
      const isInbound = ev.eventType === "REPLY_DETECTED";
      const fromAddr = isInbound
        ? ev.founder?.email || p.fromEmail || "founder@startup.in"
        : p.fromEmail || user.senderEmail || user.email;
      const toAddr = isInbound
        ? user.senderEmail || user.email
        : p.originalTo || p.toEmail || ev.founder?.email || "founder@startup.in";

      const msg = {
        ID: messageId,
        MessageID: p.messageId || `<ev-${ev.id}@signaldesk.in>`,
        From: { Name: isInbound ? ev.founder?.fullName || p.fromName || "Founder" : user.fullName, Address: fromAddr },
        To: [{ Name: isInbound ? user.fullName : ev.founder?.fullName || "", Address: toAddr }],
        Subject: p.subject || ev.draft?.subject || "SignalDesk Outreach",
        Date: (ev.executedAt || ev.createdAt).toISOString(),
        Text: p.bodyText || ev.draft?.bodyMarkdown || p.snippet || "",
        HTML: p.bodyHtml || ev.draft?.bodyHtml || "",
        Size: (p.bodyText || ev.draft?.bodyMarkdown || "").length,
        Attachments:
          p.attachedResume || ev.draft?.attachResume
            ? [
                {
                  PartID: "resume",
                  FileName: user.profile?.resumeFileName || "Candidate_Resume.pdf",
                  ContentType: "application/pdf",
                  Size: Math.max(2048, (user.profile?.resumeRawText || "").length),
                },
              ]
            : [],
      };
      return NextResponse.json({
        ok: true,
        message: msg,
        headers: {
          "Message-ID": [msg.MessageID],
          "X-SignalDesk-Delivery": ["cloud-safe-sandbox"],
          "X-Mapped-Original-To": [toAddr],
          "X-Mapped-Safe-Mode": ["true"],
          ...(p.inReplyTo ? { "In-Reply-To": [p.inReplyTo], References: [p.inReplyTo] } : {}),
        },
      });
    }

    const drId = messageId.slice(3);
    const dr = await prisma.emailDraft.findFirst({
      where: { id: drId, userId: user.id },
      include: { founder: true, match: { include: { startup: true } } },
    });
    if (!dr) {
      return NextResponse.json({ ok: false, error: "Message not found" }, { status: 404 });
    }
    const toAddr = dr.founder.email || `founders@${dr.match.startup.domain}`;
    const msg = {
      ID: messageId,
      MessageID: dr.smtpMessageId || `<dr-${dr.id}@signaldesk.in>`,
      From: { Name: user.fullName, Address: user.senderEmail || user.email },
      To: [{ Name: dr.founder.fullName, Address: toAddr }],
      Subject: dr.subject,
      Date: (dr.sentAt || dr.updatedAt).toISOString(),
      Text: dr.bodyMarkdown,
      HTML: dr.bodyHtml,
      Size: dr.bodyMarkdown.length,
      Attachments:
        dr.attachResume && dr.followUpStep === 0
          ? [
              {
                PartID: "resume",
                FileName: user.profile?.resumeFileName || "Candidate_Resume.pdf",
                ContentType: "application/pdf",
                Size: Math.max(2048, (user.profile?.resumeRawText || "").length),
              },
            ]
          : [],
    };
    return NextResponse.json({
      ok: true,
      message: msg,
      headers: {
        "Message-ID": [msg.MessageID],
        "X-SignalDesk-Delivery": ["cloud-safe-sandbox"],
        "X-Mapped-Original-To": [toAddr],
      },
    });
  }

  // 2. Try local Mailpit (:8025) if running; otherwise serve PostgreSQL Cloud Safe-Send Sandbox
  if (isLocalMailpitConfigured()) {
    try {
      if (messageId && partId) {
        const partRes = await fetch(
          `${MAILPIT_UI_BASE}/api/v1/message/${encodeURIComponent(messageId)}/part/${encodeURIComponent(partId)}`,
          { signal: AbortSignal.timeout(3000), cache: "no-store" }
        );
        if (partRes.ok) {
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
      }

      if (messageId) {
        const [msgRes, hdrRes] = await Promise.all([
          fetch(`${MAILPIT_UI_BASE}/api/v1/message/${encodeURIComponent(messageId)}`, {
            signal: AbortSignal.timeout(1200),
            cache: "no-store",
          }),
          fetch(`${MAILPIT_UI_BASE}/api/v1/message/${encodeURIComponent(messageId)}/headers`, {
            signal: AbortSignal.timeout(1200),
            cache: "no-store",
          }).catch(() => null),
        ]);

        if (msgRes.ok) {
          const msg = await msgRes.json();
          const headers = hdrRes && hdrRes.ok ? await hdrRes.json() : {};
          if (!peek) {
            void fetch(`${MAILPIT_UI_BASE}/api/v1/messages`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ IDs: [messageId], Read: true }),
              signal: AbortSignal.timeout(1000),
            }).catch(() => {});
          }
          return NextResponse.json({ ok: true, message: msg, headers });
        }
      }

      const endpoint = query
        ? `${MAILPIT_UI_BASE}/api/v1/search?query=${encodeURIComponent(query)}&limit=100`
        : `${MAILPIT_UI_BASE}/api/v1/messages?limit=100`;

      const mpRes = await fetch(endpoint, { signal: AbortSignal.timeout(800), cache: "no-store" });
      if (mpRes.ok) {
        const [data, userMatches] = await Promise.all([
          mpRes.json() as Promise<{
            total?: number;
            unread?: number;
            messages_unread?: number;
            messages?: MailpitListSummary[];
          }>,
          prisma.matchResult.findMany({
            where: { userId: user.id },
            select: {
              id: true,
              pipelineStage: true,
              founder: { select: { id: true, fullName: true, email: true, roleTitle: true } },
              startup: { select: { name: true, domain: true, sector: true, city: true } },
            },
          }),
        ]);

        const userAddresses = new Set(
          [user.email, user.senderEmail].filter(Boolean).map((e) => String(e).trim().toLowerCase())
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

        return NextResponse.json({
          ok: true,
          online: true,
          cloudSandbox: false,
          webUrl: MAILPIT_UI_BASE,
          total: data.total ?? enriched.length,
          unread: data.unread ?? data.messages_unread ?? enriched.filter((m) => !m.Read).length,
          inboundCount: enriched.filter((m) => m.direction === "inbound").length,
          outboundCount: enriched.filter((m) => m.direction === "outbound").length,
          messages: enriched,
        });
      }
    } catch {
      // Fall through cleanly to PostgreSQL Cloud Safe-Send Sandbox
    }
  }

  return NextResponse.json(await listCloudSandboxMessages(user, query));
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
      const evIds = payload.ids.filter((id) => id.startsWith("ev_")).map((id) => id.slice(3));
      const mpIds = payload.ids.filter((id) => !id.startsWith("ev_") && !id.startsWith("dr_"));

      for (const evId of evIds) {
        const ev = await prisma.outreachEvent.findFirst({ where: { id: evId, userId: user.id } });
        if (ev) {
          const p = (ev.payloadJson as CloudEventPayload | null) || {};
          await prisma.outreachEvent.update({
            where: { id: ev.id },
            data: { payloadJson: { ...p, read: payload.action === "mark_read" } as Prisma.InputJsonValue },
          });
        }
      }

      if (mpIds.length > 0 && isLocalMailpitConfigured()) {
        await fetch(`${MAILPIT_UI_BASE}/api/v1/messages`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ IDs: mpIds, Read: payload.action === "mark_read" }),
          signal: AbortSignal.timeout(2000),
        }).catch(() => {});
      }
      return NextResponse.json({ ok: true, action: payload.action, count: payload.ids.length });
    }

    if (payload.action === "delete") {
      const evIds = payload.ids.filter((id) => id.startsWith("ev_")).map((id) => id.slice(3));
      const drIds = payload.ids.filter((id) => id.startsWith("dr_")).map((id) => id.slice(3));
      const mpIds = payload.ids.filter((id) => !id.startsWith("ev_") && !id.startsWith("dr_"));

      for (const evId of evIds) {
        const ev = await prisma.outreachEvent.findFirst({ where: { id: evId, userId: user.id } });
        if (ev) {
          const p = (ev.payloadJson as CloudEventPayload | null) || {};
          await prisma.outreachEvent.update({
            where: { id: ev.id },
            data: { payloadJson: { ...p, deleted: true } as Prisma.InputJsonValue },
          });
        }
      }
      if (drIds.length > 0) {
        await prisma.emailDraft.updateMany({
          where: { id: { in: drIds }, userId: user.id },
          data: { status: "CANCELLED" },
        });
      }
      if (mpIds.length > 0 && isLocalMailpitConfigured()) {
        await fetch(`${MAILPIT_UI_BASE}/api/v1/messages`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ IDs: mpIds }),
          signal: AbortSignal.timeout(2000),
        }).catch(() => {});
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

      const fallbackFounder =
        payload.founderId
          ? { id: payload.founderId }
          : await prisma.founder.findFirst({
              where: { email: { equals: payload.toEmail.trim(), mode: "insensitive" } },
              select: { id: true },
            });

      await prisma.outreachEvent.create({
        data: {
          userId: user.id,
          founderId: fallbackFounder?.id ?? null,
          eventType: "DISPATCHED",
          channel: sendRes.channel,
          executedAt: new Date(),
          payloadJson: {
            mode: payload.inReplyTo ? "MANUAL_REPLY" : "MANUAL_COMPOSE",
            fromName: user.fullName,
            fromEmail,
            toEmail: payload.toEmail,
            originalTo: sendRes.originalTo,
            subject: payload.subject,
            snippet: payload.bodyText.slice(0, 180),
            bodyText: payload.bodyText,
            bodyHtml: sendRes.sanitizedHtml,
            attachedResume: sendRes.attachedResume,
            messageId: sendRes.messageId,
            inReplyTo: payload.inReplyTo ?? null,
            read: true,
          },
        },
      });

      return NextResponse.json({
        ok: true,
        action: "send_compose",
        channel: sendRes.channel,
        messageId: sendRes.messageId,
        attachedResume: sendRes.attachedResume,
      });
    }

    // simulate_founder_reply: SMTP Mailpit when local, plus PostgreSQL Cloud Sandbox persistence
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

    if (isLocalMailpitConfigured()) {
      try {
        const smtpHost = process.env.SMTP_HOST || "127.0.0.1";
        const smtpPort = Number(process.env.SMTP_PORT || 1025);
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: false,
          connectionTimeout: 900,
        });
        await transporter.sendMail({
          from: `"${payload.founderName.replace(/"/g, "")}" <${payload.founderEmail}>`,
          to: `"${user.fullName.replace(/"/g, "")}" <${userEmail}>`,
          subject: replySubject,
          text: replyText,
          html: replyHtml,
          messageId: msgId,
          headers,
        });
      } catch {
        // Persist in PostgreSQL Cloud Sandbox below cleanly
      }
    }

    const targetFounder =
      payload.founderId
        ? { id: payload.founderId }
        : await prisma.founder.findFirst({
            where: { email: { equals: payload.founderEmail, mode: "insensitive" } },
            select: { id: true },
          });

    const match = targetFounder
      ? payload.matchId
        ? await prisma.matchResult.findUnique({ where: { id: payload.matchId } })
        : await prisma.matchResult.findFirst({
            where: { userId: user.id, founderId: targetFounder.id },
          })
      : null;

    await prisma.$transaction([
      ...(match
        ? [
            prisma.matchResult.update({
              where: { id: match.id },
              data: { pipelineStage: "REPLIED", lastContactedAt: new Date() },
            }),
          ]
        : []),
      prisma.outreachEvent.create({
        data: {
          userId: user.id,
          founderId: targetFounder?.id ?? null,
          eventType: "REPLY_DETECTED",
          channel: isLocalMailpitConfigured() ? "mailpit-inbound" : "safe-sandbox",
          executedAt: new Date(),
          payloadJson: {
            fromName: payload.founderName,
            fromEmail: payload.founderEmail,
            toEmail: userEmail,
            subject: replySubject,
            snippet: replyText.slice(0, 180),
            bodyText: replyText,
            bodyHtml: replyHtml,
            messageId: msgId,
            inReplyTo: payload.inReplyTo ?? null,
            read: false,
          },
        },
      }),
    ]);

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
