import type { Analysis, PageResult, AnalysisSummary, AiInsight } from "./types";
import { gradeFromScore } from "./utils";

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit" });
}

const SEV_EMOJI: Record<string, string> = { critical:"🔴", high:"🟠", medium:"🟡", low:"🔵", info:"⚪" };

export function generateReport(
  analysis: Analysis, pages: PageResult[],
  summary: AnalysisSummary, aiInsight?: AiInsight,
): string {
  const lines: string[] = [];
  const grade = gradeFromScore(summary.avgScore);

  lines.push(`# SEO Analyzer AI — Relatório de Análise`);
  lines.push(``);
  lines.push(`> **Site:** ${analysis.config.url}  `);
  lines.push(`> **Data:** ${analysis.startedAt ? fmtDate(analysis.startedAt) : "—"}  `);
  lines.push(`> **Páginas analisadas:** ${summary.pagesAnalyzed}  `);
  lines.push(`> **Duração:** ${analysis.durationMs ? (analysis.durationMs / 1000).toFixed(1) + "s" : "—"}  `);
  lines.push(``);
  lines.push(`---`);
  lines.push(``);

  // Score overview
  lines.push(`## Resumo Executivo`);
  lines.push(``);
  lines.push(`| Métrica | Valor |`);
  lines.push(`|---|---|`);
  lines.push(`| Nota Geral | **${grade}** (${summary.avgScore}/100) |`);
  lines.push(`| Técnico | ${summary.scores.technical}/100 |`);
  lines.push(`| Conteúdo | ${summary.scores.content}/100 |`);
  lines.push(`| Performance | ${summary.scores.performance}/100 |`);
  lines.push(`| Social/OG | ${summary.scores.social}/100 |`);
  lines.push(`| Tempo médio de resposta | ${summary.avgResponseTimeMs}ms |`);
  lines.push(`| Tamanho médio de página | ${summary.avgPageSizeKb}KB |`);
  lines.push(`| Páginas duplicadas | ${summary.duplicatePages} |`);
  lines.push(``);

  lines.push(`### Issues por Severidade`);
  lines.push(``);
  lines.push(`| Severidade | Quantidade |`);
  lines.push(`|---|:---:|`);
  lines.push(`| 🔴 Critical | **${summary.critical}** |`);
  lines.push(`| 🟠 High     | **${summary.high}** |`);
  lines.push(`| 🟡 Medium   | **${summary.medium}** |`);
  lines.push(`| 🔵 Low      | **${summary.low}** |`);
  lines.push(`| ⚪ Info     | **${summary.info}** |`);
  lines.push(`| **Total**  | **${summary.totalIssues}** |`);
  lines.push(``);
  lines.push(`---`);
  lines.push(``);

  // AI Insight
  if (aiInsight) {
    lines.push(`## 🤖 Análise de IA`);
    lines.push(``);
    lines.push(`**Avaliação Geral:**  `);
    lines.push(aiInsight.overallAssessment);
    lines.push(``);

    if (aiInsight.strengths.length > 0) {
      lines.push(`**Pontos Fortes:**`);
      aiInsight.strengths.forEach(s => lines.push(`- ✅ ${s}`));
      lines.push(``);
    }
    if (aiInsight.criticalIssues.length > 0) {
      lines.push(`**Issues Críticos:**`);
      aiInsight.criticalIssues.forEach(s => lines.push(`- 🔴 ${s}`));
      lines.push(``);
    }
    if (aiInsight.quickWins.length > 0) {
      lines.push(`**Quick Wins (alto impacto, baixo esforço):**`);
      aiInsight.quickWins.forEach(s => lines.push(`- ⚡ ${s}`));
      lines.push(``);
    }
    lines.push(`**Estratégia de Conteúdo:** ${aiInsight.contentStrategy}`);
    lines.push(``);
    lines.push(`**Prioridade Técnica:** ${aiInsight.technicalPriority}`);
    lines.push(``);
    lines.push(`**Impacto Estimado:** ${aiInsight.estimatedImpact}`);
    lines.push(``);
    lines.push(`---`);
    lines.push(``);
  }

  // Per-page results
  lines.push(`## Páginas Analisadas`);
  lines.push(``);
  for (const page of pages) {
    lines.push(`### ${page.url}`);
    lines.push(``);
    lines.push(`| Campo | Valor |`);
    lines.push(`|---|---|`);
    lines.push(`| Score | ${page.scores.overall}/100 (${gradeFromScore(page.scores.overall)}) |`);
    lines.push(`| Status HTTP | ${page.statusCode} |`);
    lines.push(`| Tempo de resposta | ${page.responseTimeMs}ms |`);
    lines.push(`| Tamanho | ${(page.pageSizeBytes / 1024).toFixed(1)}KB |`);
    lines.push(`| HTTPS | ${page.isHttps ? "✅" : "❌"} |`);
    lines.push(`| Title | ${page.title ? `${page.title.substring(0,60)} (${page.titleLength}c)` : "❌ Ausente"} |`);
    lines.push(`| Description | ${page.description ? `${page.descriptionLength}c` : "❌ Ausente"} |`);
    lines.push(`| H1 | ${page.h1Count} encontrado(s) |`);
    lines.push(`| Palavras | ${page.wordCount} |`);
    lines.push(`| Imagens sem alt | ${page.imagesMissingAlt}/${page.imageCount} |`);
    lines.push(``);
    if (page.issues.length > 0) {
      lines.push(`**Issues:**`);
      page.issues.forEach(iss => {
        lines.push(`- ${SEV_EMOJI[iss.severity] ?? "•"} **[${iss.severity.toUpperCase()}]** ${iss.message}`);
        lines.push(`  → ${iss.recommendation}`);
      });
      lines.push(``);
    }
    lines.push(`---`);
    lines.push(``);
  }

  // Top keywords
  if (summary.topKeywords.length > 0) {
    lines.push(`## Palavras-chave mais frequentes`);
    lines.push(``);
    lines.push(`| Palavra | Ocorrências |`);
    lines.push(`|---|:---:|`);
    summary.topKeywords.slice(0, 15).forEach(kw => {
      lines.push(`| ${kw.word} | ${kw.count} |`);
    });
    lines.push(``);
  }

  lines.push(`---`);
  lines.push(`*Relatório gerado por SEO Analyzer AI — ${fmtDate(new Date().toISOString())}*`);

  return lines.join("\n");
}
