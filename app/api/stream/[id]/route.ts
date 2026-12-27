import { NextRequest } from "next/server";
import { db }                      from "@/lib/db";
import { registerCtrl, unregisterCtrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = db.get(id);
  if (!a) return new Response("Not found", { status: 404 });

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    start(ctrl) {
      // Replay past events
      for (const log  of a.logs  ?? []) ctrl.enqueue(enc.encode(`data: ${JSON.stringify({ type:"log",  data: log  })}\n\n`));
      for (const page of a.pages ?? []) ctrl.enqueue(enc.encode(`data: ${JSON.stringify({ type:"page", data: page })}\n\n`));
      if (a.progress) ctrl.enqueue(enc.encode(`data: ${JSON.stringify({ type:"progress", data:{ phase:a.phase, progress:a.progress } })}\n\n`));

      if (a.status === "completed" && a.summary) {
        ctrl.enqueue(enc.encode(`data: ${JSON.stringify({ type:"done",  data: a.summary })}\n\n`));
        ctrl.close(); return;
      }
      if (a.status === "failed") {
        ctrl.enqueue(enc.encode(`data: ${JSON.stringify({ type:"error", data:{ message: a.error ?? "Unknown error" } })}\n\n`));
        ctrl.close(); return;
      }
      registerCtrl(id, ctrl);
    },
    cancel() { unregisterCtrl(id); },
  });

  return new Response(stream, {
    headers: {
      "Content-Type":      "text/event-stream",
      "Cache-Control":     "no-cache",
      "Connection":        "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
