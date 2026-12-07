import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { createSessionCookie, hashPassword } from "@/lib/auth";

export const runtime = "nodejs";

const RegisterSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { ok: false, error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const fullName = parsed.data.fullName.trim();
    const firstName = fullName.split(/\s+/)[0] || fullName;

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashPassword(parsed.data.password),
        fullName,
        firstName,
        isDemoAccount: false,
        onboardingCompleted: false,
        safeModeEnabled: true,
        senderEmail: email,
        senderSignature: `Best,\n${firstName}`,
        profile: {
          create: {
            resumeRawText: "",
          },
        },
      },
    });

    await createSessionCookie({ id: user.id, email: user.email });

    return NextResponse.json(
      {
        ok: true,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          firstName: user.firstName,
          onboardingCompleted: false,
        },
        redirectTo: "/app/profiler",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
