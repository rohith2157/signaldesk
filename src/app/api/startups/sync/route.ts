import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { syncIndianStartups } from "@/lib/startup-sync";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    let includeLiveWeb = true;
    try {
      const body = (await req.json()) as { includeLiveWeb?: boolean };
      if (typeof body.includeLiveWeb === "boolean") {
        includeLiveWeb = body.includeLiveWeb;
      }
    } catch {
      // optional body
    }

    const summary = await syncIndianStartups(prisma, { includeLiveWeb });
    return NextResponse.json({ ok: true, summary });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Startup sync failed" },
      { status: 500 }
    );
  }
}
