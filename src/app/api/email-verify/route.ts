import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { verifyFounderEmail } from "@/lib/email-verifier";

export const runtime = "nodejs";

const VerifySchema = z.object({
  founderId: z.string().min(1),
  skipLiveNetwork: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = VerifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "founderId is required" }, { status: 400 });
    }

    const founder = await prisma.founder.findUnique({
      where: { id: parsed.data.founderId },
      include: { startup: true },
    });
    if (!founder) {
      return NextResponse.json({ ok: false, error: "Founder not found" }, { status: 404 });
    }

    const isEarlyStage =
      founder.startup.stage === "PRE_SEED" ||
      founder.startup.stage === "SEED" ||
      founder.startup.stage === "SERIES_A";

    const result = await verifyFounderEmail({
      fullName: founder.fullName,
      firstName: founder.firstName,
      lastName: founder.lastName,
      domain: founder.startup.domain,
      githubHandle: founder.githubHandle,
      knownEmail: founder.email,
      isEarlyStage,
      skipLiveNetwork: parsed.data.skipLiveNetwork ?? false,
    });

    await prisma.$transaction([
      prisma.founder.update({
        where: { id: founder.id },
        data: {
          email: result.email,
          altEmails: result.altEmails,
          emailPatternUsed: result.patternUsed,
          emailStatus: result.status,
          emailConfidence: result.confidence,
          mxHost: result.mxHost,
          isCatchAll: result.isCatchAll,
          smtpCheckDetail: result.smtpDetail,
          emailVerifiedAt: new Date(),
        },
      }),
      prisma.startup.update({
        where: { id: founder.startupId },
        data: {
          mxHost: result.mxHost ?? founder.startup.mxHost,
          isCatchAllDomain: result.isCatchAll ?? founder.startup.isCatchAllDomain,
          mxCheckedAt: new Date(),
        },
      }),
      prisma.outreachEvent.create({
        data: {
          userId: user.id,
          founderId: founder.id,
          eventType: "EMAIL_VERIFIED",
          channel: "dns-smtp-waterfall",
          payloadJson: {
            email: result.email,
            status: result.status,
            confidence: result.confidence,
            mxHost: result.mxHost,
            mxProvider: result.mxProvider,
          },
          executedAt: new Date(),
        },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      founderId: founder.id,
      result,
      costUsd: 0.0,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Email verification failed" },
      { status: 500 }
    );
  }
}
