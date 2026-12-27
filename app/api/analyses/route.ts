import { NextRequest, NextResponse } from "next/server";
import { db }             from "@/lib/db";
import { createAnalysis } from "@/lib/seo";
import type { AnalysisConfig } from "@/lib/types";

export async function GET() {
  return NextResponse.json(db.list());
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, url, options = {}, ai = {} } = body;

    if (!name?.trim()) return NextResponse.json({ error: "name required" }, { status: 400 });

    let normalized = (url ?? "").trim();
    if (!normalized) return NextResponse.json({ error: "url required" }, { status: 400 });
    if (!normalized.startsWith("http")) normalized = `https://${normalized}`;

    try { new URL(normalized); } catch {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }

    const aiProvider = (ai.provider ?? process.env.AI_PROVIDER ?? "openrouter") as "openrouter" | "anthropic";
    const aiModel    = ai.model ?? (aiProvider === "openrouter"
      ? (process.env.OPENROUTER_MODEL ?? "minimax/minimax-m2.5:free")
      : (process.env.ANTHROPIC_MODEL  ?? "claude-sonnet-4-6"));

    const config: AnalysisConfig = {
      url:           normalized,
      crawlDepth:    parseInt(options.crawlDepth ?? "2"),
      maxPages:      Math.min(parseInt(options.maxPages ?? "10"), 20),
      followSitemap: options.followSitemap !== false,
      useAi:         ai.enabled !== false,
      aiProvider,
      aiModel,
      aiApiKey:      ai.apiKey?.trim() || undefined,
    };

    const analysis = createAnalysis(name.trim(), config);
    return NextResponse.json(analysis, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
