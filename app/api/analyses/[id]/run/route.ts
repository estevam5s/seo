import { NextRequest, NextResponse } from "next/server";
import { db }           from "@/lib/db";
import { runAnalysis }  from "@/lib/seo";

export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = db.get(id);
  if (!a) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (a.status === "running") return NextResponse.json({ error: "Already running" }, { status: 409 });

  runAnalysis(id).catch(err => {
    console.error(`[analysis:${id}]`, err);
    db.update(id, { status: "failed", error: String(err) });
  });

  return NextResponse.json({ started: true, id });
}
