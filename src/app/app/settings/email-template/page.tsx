import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { SettingsClient } from "@/components/settings/SettingsClient";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SettingsEmailTemplatePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const [templates, pastChats] = await Promise.all([
    prisma.emailTemplate.findMany({
      where: { OR: [{ userId: null }, { userId: user.id }] },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    }),
    prisma.pastChatEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <SettingsClient
      initialTab="email-template"
      userConfig={{
        email: user.email,
        senderEmail: user.senderEmail || user.email,
        senderSignature: user.senderSignature || `Best,\n${user.firstName}`,
        safeModeEnabled: user.safeModeEnabled,
        dailySendCap: user.dailySendCap,
        cadencePreset: user.cadencePreset,
      }}
      initialTemplates={templates}
      initialPastChats={pastChats.map((p) => ({
        id: p.id,
        rawName: p.rawName,
        rawFirm: p.rawFirm,
        matchedFounderId: p.matchedFounderId,
      }))}
    />
  );
}
