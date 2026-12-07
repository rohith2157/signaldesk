import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

async function optOutByToken(token: string) {
  const draft = await prisma.emailDraft.findUnique({
    where: { unsubscribeToken: token },
    include: { founder: true },
  });

  if (!draft) return null;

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

  return draft.founder;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const founder = await optOutByToken(token);
  if (!founder) {
    return NextResponse.json({ ok: false, error: "Invalid unsubscribe token" }, { status: 404 });
  }
  return new NextResponse(
    `<!doctype html><html><body style="font-family:system-ui,sans-serif;max-width:520px;margin:64px auto;padding:24px;border:1px solid #e6e9ee;border-radius:12px;">
      <h2 style="margin:0 0 8px;">Unsubscribed successfully</h2>
      <p style="color:#5f6672;line-height:1.6;">${founder.fullName} has been opted out of all future Mapped India outreach.</p>
    </body></html>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const founder = await optOutByToken(token);
  if (!founder) {
    return NextResponse.json({ ok: false, error: "Invalid unsubscribe token" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, optedOut: founder.fullName });
}
