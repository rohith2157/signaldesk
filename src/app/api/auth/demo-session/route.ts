import { NextResponse } from "next/server";
import { createSessionCookie, getOrCreateDemoUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { computeMatchesForUser } from "@/lib/matcher";

export const runtime = "nodejs";

export async function POST() {
  try {
    const user = await getOrCreateDemoUser();
    await createSessionCookie({ id: user.id, email: user.email });

    const existingMatches = await prisma.matchResult.count({
      where: { userId: user.id },
    });
    if (existingMatches === 0) {
      await computeMatchesForUser(user.id);
    }

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        firstName: user.firstName,
        isDemoAccount: user.isDemoAccount,
        onboardingCompleted: user.onboardingCompleted,
      },
      redirectTo: user.onboardingCompleted ? "/app/people" : "/app/profiler",
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to initialize demo session" },
      { status: 500 }
    );
  }
}
