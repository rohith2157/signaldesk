import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { computeMatchesForUser } from "@/lib/matcher";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const result = await computeMatchesForUser(user.id);
    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Recompute failed" },
      { status: 500 }
    );
  }
}
