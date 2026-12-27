/**
 * AI-powered SEO advisor.
 * Sends analysis results to OpenRouter or Anthropic and returns structured insights.
 */

import type { AnalysisConfig, PageResult, AiInsight } from "../types";

const OPENROUTER_DEFAULT = process.env.OPENROUTER_MODEL ?? "minimax/minimax-m2.5:free";
const ANTHROPIC_DEFAULT  = process.env.ANTHROPIC_MODEL  ?? "claude-sonnet-4-6";

const SYSTEM = `You are an expert SEO consultant and web performance specialist with 15+ years of experience. You analyze websites and provide actionable, prioritized recommendations.

Always respond with a valid JSON object matching this exact schema:
{
  "overallAssessment": "2-3 sentence summary of the site's SEO health",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "criticalIssues": ["critical issue 1", "critical issue 2"],
  "quickWins": ["quick win 1 (high impact, low effort)", "quick win 2", "quick win 3"],
  "contentStrategy": "1-2 sentence content improvement recommendation",
  "technicalPriority": "1-2 sentence technical fix priority",
  "estimatedImpact": "Estimated organic traffic improvement if issues fixed (e.g., +15-30%)"
}`;

async function callAi(config: AnalysisConfig, prompt: string): Promise<string> {
  const provider  = config.aiProvider ?? "openrouter";
  const maxTokens = 1500;

  if (provider === "openrouter") {
    const apiKey = config.aiApiKey || process.env.OPENROUTER_API_KEY;
    if (!apiKey) throw new Error("OPENROUTER_API_KEY not configured");

    const model = config.aiModel || OPENROUTER_DEFAULT;
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type":  "application/json",
        "HTTP-Referer":  "https://seo-analyzer-ai.local",
        "X-Title":       "SEO Analyzer AI",
      },
      body: JSON.stringify({
        model, max_tokens: maxTokens, temperature: 0.3,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user",   content: prompt },
        ],
      }),
    });
    if (!res.ok) {
      const err = await res.text().catch(() => "");
      throw new Error(`OpenRouter error ${res.status}: ${err.substring(0, 200)}`);
    }
    const data = await res.json() as { choices?: { message?: { content?: string } }[]; error?: { message?: string } };
    if (data.error?.message) throw new Error(data.error.message);
    return data.choices?.[0]?.message?.content ?? "";
  }

  // Anthropic
  const apiKey = config.aiApiKey || process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY not configured");
  // Dynamic import so the module is optional at build time
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mod = await import("@anthropic-ai/sdk").catch(() => null) as any;
  if (!mod) throw new Error("@anthropic-ai/sdk not installed. Run: npm install @anthropic-ai/sdk");
  const Anthropic = mod.default;
  const client = new Anthropic({ apiKey });
  const msg = await client.messages.create({
    model:      config.aiModel || ANTHROPIC_DEFAULT,
    max_tokens: maxTokens,
    system:     SYSTEM,
    messages:   [{ role: "user", content: prompt }],
  });
  return msg.content[0].type === "text" ? msg.content[0].text : "";
}

function parseInsight(raw: string): AiInsight {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return fallbackInsight();
  try {
    return JSON.parse(match[0]) as AiInsight;
  } catch {
    return fallbackInsight();
  }
}

function fallbackInsight(): AiInsight {
  return {
    overallAssessment: "AI analysis unavailable. Review the issues list for manual recommendations.",
    strengths:         [],
    criticalIssues:    [],
    quickWins:         [],
    contentStrategy:   "Ensure all pages have unique, descriptive titles and meta descriptions.",
    technicalPriority: "Fix all critical and high-severity technical issues first.",
    estimatedImpact:   "Varies based on issue severity.",
  };
}

export async function getAiInsight(
  config:  AnalysisConfig,
  pages:   PageResult[],
  onLog:   (msg: string) => void,
): Promise<AiInsight> {
  const provider = config.aiProvider ?? "openrouter";
  const hasKey   = provider === "openrouter"
    ? !!(config.aiApiKey || process.env.OPENROUTER_API_KEY)
    : !!(config.aiApiKey || process.env.ANTHROPIC_API_KEY);

  if (!hasKey) {
    onLog("[ai] No API key configured — skipping AI insight");
    return fallbackInsight();
  }

  const model = config.aiModel || (provider === "openrouter" ? OPENROUTER_DEFAULT : ANTHROPIC_DEFAULT);
  onLog(`[ai] Generating SEO insight with ${provider} / ${model}...`);

  // Build summary for AI
  const allIssues = pages.flatMap(p => p.issues);
  const criticals = allIssues.filter(i => i.severity === "critical");
  const highs     = allIssues.filter(i => i.severity === "high");
  const avgScore  = pages.length > 0
    ? Math.round(pages.reduce((s, p) => s + p.scores.overall, 0) / pages.length) : 0;

  const topKeywordsAll = new Map<string, number>();
  for (const p of pages) {
    for (const kw of p.topKeywords) topKeywordsAll.set(kw.word, (topKeywordsAll.get(kw.word) ?? 0) + kw.count);
  }
  const topKw = [...topKeywordsAll.entries()].sort((a,b) => b[1]-a[1]).slice(0,10).map(([w]) => w);

  const prompt = `Analyze this SEO audit report for: ${config.url}

Pages analyzed: ${pages.length}
Average SEO score: ${avgScore}/100

Critical issues (${criticals.length}):
${criticals.slice(0,5).map(i => `- ${i.message}`).join("\n") || "None"}

High priority issues (${highs.length}):
${highs.slice(0,5).map(i => `- ${i.message}`).join("\n") || "None"}

Sample pages:
${pages.slice(0,3).map(p => `
URL: ${p.url}
Title: ${p.title ?? "MISSING"}
Description length: ${p.descriptionLength} chars
Word count: ${p.wordCount}
Response time: ${p.responseTimeMs}ms
HTTPS: ${p.isHttps}
H1: ${p.h1Count} found
Images missing alt: ${p.imagesMissingAlt}
Score: ${p.scores.overall}/100
`).join("\n---\n")}

Top keywords across site: ${topKw.join(", ")}

Provide actionable SEO recommendations as a JSON object.`;

  try {
    const raw     = await callAi(config, prompt);
    const insight = parseInsight(raw);
    onLog(`[ai] Insight generated — ${insight.quickWins.length} quick wins identified`);
    return insight;
  } catch (err) {
    onLog(`[ai] Error: ${String(err)}`);
    return fallbackInsight();
  }
}
