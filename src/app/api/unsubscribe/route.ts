import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

async function processUnsubscribe(token: string) {
  const draft = await prisma.emailDraft.findUnique({
    where: { unsubscribeToken: token },
    include: { founder: true, match: true },
  });

  if (!draft) {
    return { ok: false as const, error: "Invalid or expired unsubscribe token" };
  }

  await prisma.$transaction([
    prisma.founder.update({
      where: { id: draft.founderId },
      data: { isOptedOut: true },
    }),
    prisma.matchResult.update({
      where: { id: draft.matchId },
      data: { pipelineStage: "OPTED_OUT", nextFollowUpAt: null },
    }),
    prisma.emailDraft.updateMany({
      where: {
        matchId: draft.matchId,
        status: { in: ["QUEUED_FOR_AI", "READY_FOR_REVIEW", "OUTBOX_SCHEDULED", "SCHEDULED"] },
      },
      data: { status: "CANCELLED" },
    }),
    ...(draft.founder.email
      ? [
          prisma.suppressedEmail.upsert({
            where: { email: draft.founder.email },
            update: { reason: "RFC_8058_UNSUBSCRIBE" },
            create: {
              email: draft.founder.email,
              reason: "RFC_8058_UNSUBSCRIBE",
              sourceUserId: draft.userId,
            },
          }),
        ]
      : []),
  ]);

  return {
    ok: true as const,
    founderName: draft.founder.fullName,
    email: draft.founder.email,
  };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token")?.trim();
  if (!token) {
    return NextResponse.json({ ok: false, error: "Missing unsubscribe token" }, { status: 400 });
  }

  const res = await processUnsubscribe(token);
  if (!res.ok) {
    return NextResponse.json(res, { status: 404 });
  }

  return new NextResponse(
    `<!doctype html><html><body style="font-family:system-ui,sans-serif;max-width:520px;margin:64px auto;padding:24px;border:1px solid #e6e9ee;border-radius:12px;">
      <h2 style="margin:0 0 8px;">Unsubscribed successfully</h2>
      <p style="color:#5f6672;line-height:1.6;">${res.founderName} (${res.email || "founder"}) has been opted out of all future SignalDesk outreach and follow-ups.</p>
    </body></html>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

export async function POST(req: Request) {
  const { searchParams } = new URL(req.url);
  let token = searchParams.get("token")?.trim();
  if (!token) {
    try {
      const body = (await req.json()) as { token?: string };
      token = body.token?.trim();
    } catch {
      // ignore
    }
  }
  if (!token) {
    return NextResponse.json({ ok: false, error: "Missing unsubscribe token" }, { status: 400 });
  }

  const res = await processUnsubscribe(token);
  return NextResponse.json(res, { status: res.ok ? 200 : 404 });
}
