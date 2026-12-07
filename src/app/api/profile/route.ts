import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { matchCanonicalEntities } from "@/lib/canonical-entities";
import { embedThreeFacets } from "@/lib/embeddings";
import { computeMatchesForUser } from "@/lib/matcher";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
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
      senderEmail: user.senderEmail,
      senderSignature: user.senderSignature,
      safeModeEnabled: user.safeModeEnabled,
      dailySendCap: user.dailySendCap,
      cadencePreset: user.cadencePreset,
    },
    profile: user.profile,
  });
}

const ProfilePatchSchema = z.object({
  headline: z.string().max(160).optional(),
  hometown: z.string().max(120).optional(),
  highSchool: z.string().max(140).optional(),
  outsideWorkBio: z.string().max(1500).optional(),
  targetRoles: z.array(z.string()).optional(),
  targetSectors: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
  safeModeEnabled: z.boolean().optional(),
  senderEmail: z.string().email().optional().or(z.literal("")),
  senderSignature: z.string().max(600).optional(),
  dailySendCap: z.number().int().min(1).max(100).optional(),
  cadencePreset: z.string().optional(),
});

export async function PATCH(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = ProfilePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }

    const data = parsed.data;
    const userUpdates: Record<string, unknown> = {};
    if (typeof data.safeModeEnabled === "boolean") userUpdates.safeModeEnabled = data.safeModeEnabled;
    if (data.senderEmail !== undefined) userUpdates.senderEmail = data.senderEmail || null;
    if (data.senderSignature !== undefined) userUpdates.senderSignature = data.senderSignature;
    if (data.dailySendCap !== undefined) userUpdates.dailySendCap = data.dailySendCap;
    if (data.cadencePreset !== undefined) userUpdates.cadencePreset = data.cadencePreset;

    if (Object.keys(userUpdates).length > 0) {
      await prisma.user.update({
        where: { id: user.id },
        data: userUpdates,
      });
    }

    const shouldUpdateProfile =
      data.headline !== undefined ||
      data.hometown !== undefined ||
      data.highSchool !== undefined ||
      data.outsideWorkBio !== undefined ||
      data.targetRoles !== undefined ||
      data.targetSectors !== undefined ||
      data.languages !== undefined;

    if (shouldUpdateProfile && user.profile) {
      const nextHometown = data.hometown ?? user.profile.homeCity ?? "";
      const nextHighSchool = data.highSchool ?? user.profile.highSchool ?? "";
      const nextOutsideBio = data.outsideWorkBio ?? user.profile.outsideWorkBio ?? "";
      const nextTargetRoles = data.targetRoles ?? user.profile.targetRoles;
      const nextTargetSectors = data.targetSectors ?? user.profile.targetSectors;
      const nextLanguages = data.languages ?? user.profile.languages;

      const fullCorpus = [
        user.profile.resumeRawText,
        nextHometown,
        nextHighSchool,
        nextOutsideBio,
        nextTargetSectors.join(" "),
        nextLanguages.join(" "),
      ].join(" ");

      const canonicalEntities = Array.from(
        new Set([
          ...user.profile.canonicalEntities,
          ...matchCanonicalEntities(fullCorpus).map((e) => e.key),
        ])
      );

      const facets = await embedThreeFacets({
        technical: `${user.profile.skills.join(", ")} ${user.profile.resumeRawText.slice(0, 600)}`,
        domain: `${nextTargetSectors.join(", ")} ${nextTargetRoles.join(", ")} ${data.headline ?? user.profile.headline ?? ""}`,
        personal: `${user.profile.collegeRaw || ""} ${nextHometown} ${nextHighSchool} ${nextOutsideBio} ${nextLanguages.join(" ")}`,
        combined: fullCorpus,
      });

      await prisma.userProfile.update({
        where: { userId: user.id },
        data: {
          ...(data.headline !== undefined ? { headline: data.headline } : {}),
          homeCity: nextHometown || null,
          highSchool: nextHighSchool || null,
          outsideWorkBio: nextOutsideBio || null,
          targetRoles: nextTargetRoles,
          targetSectors: nextTargetSectors,
          languages: nextLanguages,
          canonicalEntities,
          ...facets,
        },
      });

      await computeMatchesForUser(user.id);
    }

    const refreshed = await prisma.user.findUnique({
      where: { id: user.id },
      include: { profile: true },
    });

    return NextResponse.json({
      ok: true,
      user: refreshed,
      profile: refreshed?.profile ?? null,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Failed to update profile" },
      { status: 500 }
    );
  }
}
