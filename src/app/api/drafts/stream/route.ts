import prisma from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { drainQueuedDrafts } from "@/worker/scheduler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getSessionUser(req);
  if (!user) {
    return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      let ticks = 0;

      const sendEvent = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          closed = true;
        }
      };

      const poll = async () => {
        if (closed) return;
        try {
          const [queued, generating, ready, failed] = await Promise.all([
            prisma.emailDraft.count({ where: { userId: user.id, status: "QUEUED_FOR_AI" } }),
            prisma.emailDraft.count({ where: { userId: user.id, status: "GENERATING" } }),
            prisma.emailDraft.count({
              where: {
                userId: user.id,
                status: { in: ["READY_FOR_REVIEW", "PENDING_REVIEW"] },
              },
            }),
            prisma.emailDraft.count({
              where: {
                userId: user.id,
                status: { in: ["FAILED", "REJECTED_HALLUCINATION"] },
              },
            }),
          ]);

          // Ensure queued items progress even if standalone worker daemon isn't running
          if (queued > 0 && generating === 0 && ticks % 3 === 1) {
            void drainQueuedDrafts(5).catch(() => {});
          }

          sendEvent("progress", {
            queued,
            generating,
            ready,
            failed,
            active: queued + generating > 0,
            timestamp: Date.now(),
          });

          ticks++;
          if ((queued + generating === 0 && ticks >= 2) || ticks >= 120) {
            sendEvent("done", { queued, generating, ready, failed });
            closed = true;
            clearInterval(timer);
            controller.close();
          }
        } catch {
          closed = true;
          clearInterval(timer);
          try {
            controller.close();
          } catch {
            // ignore
          }
        }
      };

      await poll();
      const timer = setInterval(() => {
        void poll();
      }, 600);

      req.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(timer);
        try {
          controller.close();
        } catch {
          // ignore
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
