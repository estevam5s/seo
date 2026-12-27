/**
 * SEO analysis orchestrator.
 * Coordinates crawling, per-page analysis, AI insight, and report generation.
 */

import { db }             from "../db";
import { uuid, gradeFromScore } from "../utils";
import { discoverUrls }   from "./crawler";
import { analyzePage }    from "./page-analyzer";
import { getAiInsight }   from "./ai-advisor";
import { generateReport } from "../report-generator";
import type {
  Analysis, AnalysisConfig, AnalysisLog, AnalysisPhase,
  AnalysisSummary, PageResult, SseEvent,
} from "../types";

// ── SSE registry ──────────────────────────────────────────────────────────────
const controllers = new Map<string, ReadableStreamDefaultController>();
export function registerCtrl(id: string, c: ReadableStreamDefaultController) { controllers.set(id, c); }
export function unregisterCtrl(id: string) { controllers.delete(id); }

function emit(id: string, ev: SseEvent) {
  const c = controllers.get(id);
  if (!c) return;
  try { c.enqueue(`data: ${JSON.stringify(ev)}\n\n`); } catch { /* closed */ }
}

// ── Summary builder ───────────────────────────────────────────────────────────

function buildSummary(pages: PageResult[]): AnalysisSummary {
  if (pages.length === 0) {
    return { pagesAnalyzed: 0, totalIssues: 0, critical: 0, high: 0, medium: 0, low: 0, info: 0,
      avgScore: 0, avgResponseTimeMs: 0, avgPageSizeKb: 0, duplicatePages: 0, grade: "F",
      topKeywords: [], scores: { overall: 0, technical: 0, content: 0, performance: 0, social: 0 } };
  }

  const allIssues = pages.flatMap(p => p.issues);
  const bySev = (s: string) => allIssues.filter(i => i.severity === s).length;
  const avgScore = Math.round(pages.reduce((s, p) => s + p.scores.overall, 0) / pages.length);

  // Detect duplicates
  const hashCount = new Map<string, number>();
  for (const p of pages) hashCount.set(p.contentHash, (hashCount.get(p.contentHash) ?? 0) + 1);
  const duplicatePages = [...hashCount.values()].filter(c => c > 1).reduce((s, c) => s + c, 0);

  // Aggregate top keywords
  const kwMap = new Map<string, number>();
  for (const p of pages) for (const kw of p.topKeywords) kwMap.set(kw.word, (kwMap.get(kw.word) ?? 0) + kw.count);
  const topKeywords = [...kwMap.entries()].sort((a,b) => b[1]-a[1]).slice(0,15).map(([word,count]) => ({ word, count }));

  const avgScores = (key: keyof PageResult["scores"]) =>
    Math.round(pages.reduce((s,p) => s + p.scores[key], 0) / pages.length);

  return {
    pagesAnalyzed:      pages.length,
    totalIssues:        allIssues.length,
    critical:           bySev("critical"),
    high:               bySev("high"),
    medium:             bySev("medium"),
    low:                bySev("low"),
    info:               bySev("info"),
    avgScore,
    avgResponseTimeMs:  Math.round(pages.reduce((s,p) => s + p.responseTimeMs, 0) / pages.length),
    avgPageSizeKb:      Math.round(pages.reduce((s,p) => s + p.pageSizeBytes, 0) / pages.length / 1024),
    duplicatePages,
    grade:              gradeFromScore(avgScore),
    topKeywords,
    scores: {
      overall:     avgScore,
      technical:   avgScores("technical"),
      content:     avgScores("content"),
      performance: avgScores("performance"),
      social:      avgScores("social"),
    },
  };
}

// ── Main runner ───────────────────────────────────────────────────────────────

export async function runAnalysis(analysisId: string): Promise<void> {
  const analysis = db.get(analysisId);
  if (!analysis) throw new Error(`Analysis ${analysisId} not found`);

  const startMs = Date.now();
  const pages: PageResult[] = [];

  const log = (level: AnalysisLog["level"], message: string) => {
    const entry: AnalysisLog = { ts: Date.now(), level, message };
    db.appendLog(analysisId, entry);
    emit(analysisId, { type: "log", data: entry });
  };

  const progress = (phase: AnalysisPhase, pct: number) => {
    db.update(analysisId, { phase, progress: pct });
    emit(analysisId, { type: "progress", data: { phase, progress: pct } });
  };

  db.update(analysisId, { status: "running", startedAt: new Date().toISOString(), phase: "init", progress: 0 });

  try {
    const { config } = analysis;
    log("info", `Starting SEO analysis for: ${config.url}`);
    log("info", `Crawl depth: ${config.crawlDepth}, Max pages: ${config.maxPages}`);
    progress("init", 2);

    // ── Phase 1: Discover URLs ───────────────────────────────────────────────
    progress("crawling", 5);
    let urls: string[];

    if (config.crawlDepth <= 1) {
      urls = [config.url];
      log("info", "Single-page mode — analyzing one URL only");
    } else {
      log("info", "Discovering pages via sitemap and internal links...");
      urls = await discoverUrls(
        config.url,
        config.maxPages,
        (msg) => log("info", msg),
      );
      log("success", `Found ${urls.length} page(s) to analyze`);
    }

    progress("crawling", 15);

    // ── Phase 2: Analyze each page ───────────────────────────────────────────
    progress("analyzing", 18);
    const concurrency = parseInt(process.env.CRAWLER_CONCURRENCY ?? "3");
    const timeout     = parseInt(process.env.CRAWLER_TIMEOUT_MS   ?? "10000");
    let   done        = 0;

    // Process in batches
    for (let i = 0; i < urls.length; i += concurrency) {
      const batch = urls.slice(i, i + concurrency);
      const results = await Promise.allSettled(
        batch.map(url => analyzePage(url, timeout))
      );

      for (const r of results) {
        if (r.status === "fulfilled") {
          const page = r.value;
          pages.push(page);
          db.appendPage(analysisId, page);
          emit(analysisId, { type: "page", data: page });
          log(
            page.scores.overall >= 75 ? "success" : page.scores.overall >= 50 ? "info" : "warn",
            `[${page.scores.overall}/100] ${page.url} — ${page.issues.length} issues, ${page.responseTimeMs}ms`
          );
        } else {
          log("error", `Failed to analyze: ${String(r.reason).substring(0, 100)}`);
        }
        done++;
      }

      const pct = 18 + Math.round((done / urls.length) * 55);
      progress("analyzing", pct);
    }

    log("success", `Analyzed ${pages.length} pages`);
    progress("analyzing", 73);

    // ── Phase 3: AI Insight ──────────────────────────────────────────────────
    let aiInsight = undefined;
    if (config.useAi) {
      progress("ai", 75);
      log("info", "Generating AI-powered SEO insights...");
      aiInsight = await getAiInsight(config, pages, (msg) => log("info", msg));
      progress("ai", 88);
    }

    // ── Phase 4: Report ──────────────────────────────────────────────────────
    progress("report", 90);
    const summary = buildSummary(pages);
    const report  = generateReport(analysis, pages, summary, aiInsight);

    const durationMs = Date.now() - startMs;
    db.update(analysisId, {
      status:      "completed",
      phase:       "done",
      progress:    100,
      pages,
      summary,
      aiInsight,
      report,
      completedAt: new Date().toISOString(),
      durationMs,
    });

    log("success", `Analysis complete in ${(durationMs / 1000).toFixed(1)}s — Score: ${summary.avgScore}/100 (${summary.grade})`);
    emit(analysisId, { type: "done",     data: summary });
    emit(analysisId, { type: "progress", data: { phase: "done", progress: 100 } });

  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log("error", `Analysis failed: ${msg}`);
    db.update(analysisId, { status: "failed", phase: "failed", error: msg, completedAt: new Date().toISOString() });
    emit(analysisId, { type: "error", data: { message: msg } });
  }
}

// ── Factory ───────────────────────────────────────────────────────────────────

export function createAnalysis(name: string, config: AnalysisConfig): Analysis {
  const a: Analysis = {
    id: uuid(), name, config,
    status: "pending", phase: "init", progress: 0,
    logs: [], pages: [], createdAt: new Date().toISOString(),
  };
  return db.insert(a);
}
