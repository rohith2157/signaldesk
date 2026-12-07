import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { AppShell } from "@/components/app/AppShell";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const hdrs = await headers();
  const pathname = hdrs.get("x-pathname") || "";
  if (!user.onboardingCompleted && pathname && !pathname.startsWith("/app/profiler")) {
    redirect("/app/profiler");
  }

  return (
    <AppShell
      user={{
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        isDemoAccount: user.isDemoAccount,
        safeModeEnabled: user.safeModeEnabled,
      }}
    >
      {children}
    </AppShell>
  );
}
