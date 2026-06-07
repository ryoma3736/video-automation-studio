import { prisma } from "@/lib/prisma";
import { subscribe, type EngineEvent } from "@/lib/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Server-Sent Events: live engine progress for a project. */
export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const send = (obj: unknown): void => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
        } catch {
          closed = true;
        }
      };

      const ping = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          closed = true;
        }
      }, 15000);

      let unsub = (): void => undefined;
      const close = (): void => {
        if (closed) return;
        closed = true;
        clearInterval(ping);
        unsub();
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      const onEvent = (e: EngineEvent): void => {
        send(e);
        if (e.type === "done" || e.type === "error") setTimeout(close, 60);
      };
      unsub = subscribe(id, onEvent);
      req.signal.addEventListener("abort", close);

      // initial snapshot — lets a late subscriber catch already-finished jobs.
      prisma.job
        .findFirst({ where: { projectId: id }, orderBy: { createdAt: "desc" } })
        .then((job) => {
          if (!job) {
            send({ type: "snapshot", status: "draft", progress: 0, stage: null, error: null });
            return;
          }
          send({
            type: "snapshot",
            status: job.status,
            progress: job.progress,
            stage: job.stage,
            error: job.error,
          });
          if (job.status === "done" || job.status === "error") setTimeout(close, 60);
        })
        .catch(() => undefined);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
