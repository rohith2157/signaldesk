import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getEmbeddingBackend } from "@/lib/embeddings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

let healthCache: { expiresAt: number; payload: Record<string, unknown> } | null = null;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const fresh = url.searchParams.get("fresh") === "1";
  const now = Date.now();
  if (!fresh && healthCache && now < healthCache.expiresAt) {
    return NextResponse.json({
      ...healthCache.payload,
      cached: true,
    });
  }

  const startedAt = now;

  const ollamaBase = (process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
  const configuredModel = process.env.OLLAMA_MODEL || "qwen2.5:3b-instruct";

  const isCloudEnv = process.env.VERCEL === "1";

  const [dbRes, mailpitRes, ollamaRes] = await Promise.all([
    (async () => {
      try {
        const [startups, founders, canonicalEntities, drafts] = await Promise.all([
          prisma.startup.count(),
          prisma.founder.count(),
          prisma.canonicalEntity.count(),
          prisma.emailDraft.count(),
        ]);
        return { ok: true, counts: { startups, founders, canonicalEntities, drafts } };
      } catch {
        return { ok: false, counts: { startups: 0, founders: 0, canonicalEntities: 0, drafts: 0 } };
      }
    })(),
    (async () => {
      if (isCloudEnv) return { ok: false, count: 0 };
      try {
        const res = await fetch("http://127.0.0.1:8025/api/v1/messages?limit=1", {
          signal: AbortSignal.timeout(500),
          cache: "no-store",
        });
        if (!res.ok) return { ok: false, count: 0 };
        const data = (await res.json()) as { total?: number };
        return { ok: true, count: data.total ?? 0 };
      } catch {
        return { ok: false, count: 0 };
      }
    })(),
    (async () => {
      if (isCloudEnv || process.env.OLLAMA_DISABLED === "true") {
        return { ok: false, models: [] as string[] };
      }
      try {
        const res = await fetch(`${ollamaBase}/api/tags`, {
          signal: AbortSignal.timeout(500),
          cache: "no-store",
        });
        if (!res.ok) return { ok: false, models: [] as string[] };
        const data = (await res.json()) as { models?: Array<{ name: string }> };
        return { ok: true, models: (data.models || []).map((m) => m.name) };
      } catch {
        return { ok: false, models: [] as string[] };
      }
    })(),
  ]);

  const hasConfiguredModel = ollamaRes.models.some((m) => m.startsWith(configuredModel));
  const payload = {
    ok: dbRes.ok,
    brand: "SignalDesk",
    cloudSandbox: isCloudEnv || !mailpitRes.ok,
    latencyMs: Date.now() - startedAt,
    postgres: { ok: dbRes.ok, counts: dbRes.counts },
    mailpit: {
      ok: mailpitRes.ok,
      cloudSandbox: isCloudEnv || !mailpitRes.ok,
      webUrl: isCloudEnv ? "/app/inbox" : "http://127.0.0.1:8025",
      smtpHost: process.env.SMTP_HOST || "127.0.0.1",
      smtpPort: Number(process.env.SMTP_PORT || "1025"),
      safeModeEnabled: process.env.SAFE_SEND_MODE !== "false",
      messagesCount: mailpitRes.count,
    },
    ollama: {
      ok: ollamaRes.ok,
      configuredModel,
      hasConfiguredModel,
      availableModels: ollamaRes.models,
      fallbackActive: !hasConfiguredModel,
    },
    embeddings: {
      model: "Xenova/bge-small-en-v1.5",
      dims: 384,
      backend: getEmbeddingBackend(),
    },
  };

  healthCache = { expiresAt: Date.now() + 15000, payload };
  return NextResponse.json(payload);
}
