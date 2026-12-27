"use client";
import { use, useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Search, ArrowLeft, Download, RefreshCw, ChevronDown, ChevronRight, ExternalLink, Clock, FileText, Zap, Globe } from "lucide-react";
import { ScoreRing } from "@/components/score-ring";
import { IssueBadge } from "@/components/issue-badge";
import { cn, fmtMs, fmtBytes, issueSeverityColor } from "@/lib/utils";
import type { Analysis, PageResult, SseEvent, AnalysisPhase, AnalysisLog, AnalysisSummary, AiInsight, IssueSeverity } from "@/lib/types";

type Tab = "overview" | "pages" | "issues" | "keywords" | "ai" | "report";
const PHASES: AnalysisPhase[] = ["init","crawling","analyzing","ai","report","done"];

function ProgressBar({ phase, progress }: { phase: AnalysisPhase; progress: number }) {
  const idx = PHASES.indexOf(phase);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 bg-[#162030] rounded-full overflow-hidden border border-[#1e2d3d]">
          <div className="h-full rounded-full shimmer transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
        <span className="font-mono text-sm text-cyan-400 w-10 text-right">{progress}%</span>
      </div>
      <div className="flex gap-1">
        {["Init","Crawl","Análise","IA","Report","Done"].map((label, i) => (
          <div key={label} className="flex-1">
            <div className={cn("h-1 rounded-full mb-1 transition-all",
              i < idx ? "bg-cyan-500" : i === idx && phase !== "done" ? "bg-cyan-500 animate-pulse" : "bg-[#162030]")} />
            <span className={cn("text-[9px] font-mono hidden sm:block",
              i <= idx ? "text-cyan-400" : "text-gray-700")}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LogLine({ log }: { log: AnalysisLog }) {
  const t = new Date(log.ts);
  const time = `${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")}:${String(t.getSeconds()).padStart(2,"0")}`;
  const color = log.level === "success" ? "text-emerald-400" : log.level === "error" ? "text-red-400" : log.level === "warn" ? "text-yellow-400" : "text-gray-400";
  return (
    <div className="flex gap-3 text-xs leading-relaxed font-mono">
      <span className="text-gray-700 shrink-0 select-none">{time}</span>
      <span className={cn(color, "break-all")}>{log.message}</span>
    </div>
  );
}

function PageCard({ page }: { page: PageResult }) {
  const [open, setOpen] = useState(false);
  const bySev = (s: IssueSeverity) => page.issues.filter(i => i.severity === s).length;
  return (
    <div className={cn("border rounded-xl overflow-hidden transition-all",
      page.scores.overall >= 75 ? "border-[#1e2d3d] bg-[#0f1923]" :
      page.scores.overall >= 50 ? "border-yellow-900/40 bg-yellow-950/5" :
      "border-orange-900/40 bg-orange-950/5")}>
      <button onClick={()=>setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/5 transition-colors">
        <ScoreRing score={page.scores.overall} size={48} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-200 truncate">{page.url}</p>
          <div className="flex items-center gap-3 text-xs mt-0.5 text-gray-500">
            <span className="font-mono">{page.statusCode}</span>
            <span>{page.responseTimeMs}ms</span>
            <span>{(page.pageSizeBytes/1024).toFixed(0)}KB</span>
            <span>{page.wordCount} palavras</span>
            {!page.isHttps && <span className="text-red-400">HTTP</span>}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {bySev("critical") > 0 && <span className="text-xs text-red-400 font-mono">{bySev("critical")}C</span>}
          {bySev("high")     > 0 && <span className="text-xs text-orange-400 font-mono">{bySev("high")}H</span>}
          {open ? <ChevronDown className="w-4 h-4 text-gray-600" /> : <ChevronRight className="w-4 h-4 text-gray-600" />}
        </div>
      </button>
      {open && (
        <div className="px-4 pb-4 border-t border-white/5 pt-3 space-y-4">
          {/* Scores */}
          <div className="grid grid-cols-4 gap-3">
            {([["Técnico",page.scores.technical],["Conteúdo",page.scores.content],["Perf.",page.scores.performance],["Social",page.scores.social]] as [string,number][]).map(([l,v]) => (
              <div key={l} className="text-center">
                <div className={cn("text-lg font-black font-mono", v>=75?"text-emerald-400":v>=55?"text-yellow-400":v>=35?"text-orange-400":"text-red-400")}>{v}</div>
                <div className="text-xs text-gray-500">{l}</div>
              </div>
            ))}
          </div>
          {/* Meta info */}
          <div className="space-y-1.5 text-xs">
            <div className="flex gap-2"><span className="text-gray-600 w-24 shrink-0">Title</span><span className="text-gray-300 truncate">{page.title ?? "❌ Ausente"}</span></div>
            <div className="flex gap-2"><span className="text-gray-600 w-24 shrink-0">Description</span><span className="text-gray-300 truncate">{page.description ? `${page.descriptionLength}c` : "❌ Ausente"}</span></div>
            <div className="flex gap-2"><span className="text-gray-600 w-24 shrink-0">H1</span><span className="text-gray-300">{page.h1Count} ({page.h1Texts[0]?.substring(0,50) ?? "—"})</span></div>
            <div className="flex gap-2"><span className="text-gray-600 w-24 shrink-0">Canonical</span><span className="text-gray-300 truncate">{page.canonicalUrl ?? "❌ Ausente"}</span></div>
            <div className="flex gap-2"><span className="text-gray-600 w-24 shrink-0">OG Tags</span><span className="text-gray-300">{[page.ogTitle?"T":"",page.ogDescription?"D":"",page.ogImage?"I":""].filter(Boolean).join(", ") || "❌ Ausentes"}</span></div>
            <div className="flex gap-2"><span className="text-gray-600 w-24 shrink-0">Compressão</span><span className={page.compression?"text-emerald-400":"text-red-400"}>{page.compression ?? "❌ Nenhuma"}</span></div>
          </div>
          {/* Issues */}
          {page.issues.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Issues ({page.issues.length})</p>
              {page.issues.map(iss => (
                <div key={iss.id} className="flex items-start gap-2">
                  <IssueBadge severity={iss.severity} size="sm" />
                  <div>
                    <p className="text-xs text-gray-300">{iss.message}</p>
                    <p className="text-xs text-gray-600 mt-0.5">{iss.recommendation}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data,     setData]     = useState<Analysis | null>(null);
  const [logs,     setLogs]     = useState<AnalysisLog[]>([]);
  const [pages,    setPages]    = useState<PageResult[]>([]);
  const [summary,  setSummary]  = useState<AnalysisSummary | null>(null);
  const [aiInsight,setAiInsight]= useState<AiInsight | null>(null);
  const [phase,    setPhase]    = useState<AnalysisPhase>("init");
  const [progress, setProgress] = useState(0);
  const [tab,      setTab]      = useState<Tab>("overview");
  const [sevFilter,setSevFilter]= useState<IssueSeverity|"all">("all");
  const esRef = useRef<EventSource | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/analyses/${id}`);
    if (!res.ok) return;
    const d: Analysis = await res.json();
    setData(d); setLogs(d.logs ?? []); setPages(d.pages ?? []);
    setSummary(d.summary ?? null); setAiInsight(d.aiInsight ?? null);
    setPhase(d.phase); setProgress(d.progress);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (esRef.current) esRef.current.close();
    const es = new EventSource(`/api/stream/${id}`);
    esRef.current = es;
    es.onmessage = e => {
      try {
        const ev: SseEvent = JSON.parse(e.data);
        if (ev.type === "log") {
          setLogs(prev => {
            // Deduplicate logs by ts+message
            const key = `${ev.data.ts}|${ev.data.message}`;
            if (prev.some(l => `${l.ts}|${l.message}` === key)) return prev;
            return [...prev, ev.data];
          });
        } else if (ev.type === "page") {
          setPages(prev => {
            // Deduplicate by URL — SSE replays existing pages on reconnect
            if (prev.some(p => p.url === ev.data.url)) return prev;
            return [...prev, ev.data];
          });
        } else if (ev.type === "progress") {
          setPhase(ev.data.phase);
          setProgress(ev.data.progress);
        } else if (ev.type === "done") {
          setSummary(ev.data as unknown as AnalysisSummary);
          setProgress(100);
          setPhase("done");
          load();
          es.close();
        } else if (ev.type === "error") {
          setPhase("failed" as AnalysisPhase);
          es.close();
        }
      } catch { /* ignore */ }
    };
    return () => es.close();
  }, [id, load]);

  const isRunning = phase !== "done" && phase !== ("failed" as AnalysisPhase);
  const allIssues = pages.flatMap(p => p.issues);
  const filtIssues = sevFilter === "all" ? allIssues : allIssues.filter(i => i.severity === sevFilter);

  async function download() {
    const res = await fetch(`/api/analyses/${id}`);
    const d: Analysis = await res.json();
    if (!d.report) return;
    const blob = new Blob([d.report], { type: "text/markdown" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `seo-report-${d.name.replace(/\s+/g,"-").toLowerCase()}.md`; a.click();
  }

  const TABS: { key: Tab; label: string }[] = [
    { key:"overview", label:"Visão Geral" },
    { key:"pages",    label:`Páginas (${pages.length})` },
    { key:"issues",   label:`Issues (${allIssues.length})` },
    { key:"keywords", label:"Keywords" },
    { key:"ai",       label:"IA Insights" },
    { key:"report",   label:"Relatório" },
  ];

  return (
    <div className="min-h-screen bg-[#090e14]">
      <nav className="border-b border-[#1e2d3d] bg-[#0f1923]/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/" className="text-gray-400 hover:text-white shrink-0"><ArrowLeft className="w-4 h-4" /></Link>
            <Search className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="font-semibold text-white truncate">{data?.name ?? "Carregando..."}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={load} className="p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-white/5">
              <RefreshCw className="w-4 h-4" />
            </button>
            {!isRunning && data?.report && (
              <button onClick={download}
                className="flex items-center gap-2 bg-[#162030] border border-[#1e2d3d] text-gray-300 text-sm px-3 py-1.5 rounded-lg hover:border-cyan-500/40 transition-all">
                <Download className="w-3.5 h-3.5" /> Relatório
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Status + progress */}
        <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className={cn("text-xs font-mono px-2 py-0.5 rounded border",
                  phase==="done"   ? "bg-emerald-950/60 text-emerald-400 border-emerald-900/50" :
                  (phase as string)==="failed" ? "bg-red-950/60 text-red-400 border-red-900/50" :
                  "bg-cyan-950/60 text-cyan-400 border-cyan-900/50")}>
                  {isRunning ? "● ANALISANDO" : phase==="done" ? "✓ COMPLETO" : "✗ FALHOU"}
                </span>
                {data?.durationMs && <span className="text-xs text-gray-600 font-mono">{(data.durationMs/1000).toFixed(1)}s</span>}
              </div>
              <p className="text-xs text-gray-500 font-mono truncate max-w-sm">{data?.config.url}</p>
            </div>
            {summary && <ScoreRing score={summary.avgScore} size={72} />}
          </div>
          <ProgressBar phase={phase} progress={progress} />
        </div>

        {/* Summary cards */}
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {(["critical","high","medium","low"] as IssueSeverity[]).map(sev => (
              <button key={sev} onClick={()=>{setSevFilter(sevFilter===sev?"all":sev);setTab("issues");}}
                className={cn("p-3 rounded-xl border text-center transition-all",
                  sevFilter===sev
                    ? sev==="critical"?"border-red-600/60 bg-red-950/30":sev==="high"?"border-orange-600/60 bg-orange-950/30":sev==="medium"?"border-yellow-600/60 bg-yellow-950/30":"border-blue-600/60 bg-blue-950/30"
                    : "border-[#1e2d3d] bg-[#0f1923] hover:border-gray-700")}>
                <div className={cn("text-2xl font-black font-mono", issueSeverityColor(sev))}>
                  {summary[sev as keyof AnalysisSummary] as number}
                </div>
                <div className="text-xs text-gray-500 mt-0.5 capitalize">{sev}</div>
              </button>
            ))}
            <div className="p-3 rounded-xl border border-[#1e2d3d] bg-[#0f1923] text-center">
              <div className="text-2xl font-black font-mono text-cyan-400">{summary.avgResponseTimeMs}ms</div>
              <div className="text-xs text-gray-500 mt-0.5">Tempo médio</div>
            </div>
            <div className="p-3 rounded-xl border border-[#1e2d3d] bg-[#0f1923] text-center">
              <div className="text-2xl font-black font-mono text-cyan-400">{summary.avgPageSizeKb}KB</div>
              <div className="text-xs text-gray-500 mt-0.5">Tamanho médio</div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div>
          <div className="flex gap-1 border-b border-[#1e2d3d] mb-5 overflow-x-auto">
            {TABS.map(t => (
              <button key={t.key} onClick={()=>setTab(t.key)}
                className={cn("px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                  tab===t.key ? "border-cyan-400 text-cyan-400" : "border-transparent text-gray-500 hover:text-gray-300")}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Overview */}
          {tab === "overview" && summary && (
            <div className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-5">
                {/* Score breakdown */}
                <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
                  <h3 className="text-sm font-semibold text-gray-300 mb-4">Score por Categoria</h3>
                  {([["Técnico",summary.scores.technical],["Conteúdo",summary.scores.content],["Performance",summary.scores.performance],["Social / OG",summary.scores.social]] as [string,number][]).map(([l,v]) => (
                    <div key={l} className="flex items-center gap-3 mb-3">
                      <span className="text-xs text-gray-500 w-28 shrink-0">{l}</span>
                      <div className="flex-1 h-2 bg-[#162030] rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700" style={{ width:`${v}%`, background: v>=75?"#10b981":v>=55?"#06b6d4":v>=35?"#f59e0b":"#ef4444" }} />
                      </div>
                      <span className={cn("text-xs font-mono w-8 text-right", v>=75?"text-emerald-400":v>=55?"text-cyan-400":v>=35?"text-yellow-400":"text-red-400")}>{v}</span>
                    </div>
                  ))}
                </div>
                {/* Top issues */}
                <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
                  <h3 className="text-sm font-semibold text-gray-300 mb-4">Issues Mais Frequentes</h3>
                  {Object.entries(pages.flatMap(p=>p.issues).reduce((acc,i) => { acc[i.message]=(acc[i.message]??0)+1; return acc; }, {} as Record<string,number>))
                    .sort((a,b)=>b[1]-a[1]).slice(0,5).map(([msg,cnt]) => (
                    <div key={msg} className="flex items-start justify-between gap-2 mb-2 text-xs">
                      <span className="text-gray-400 line-clamp-2">{msg}</span>
                      <span className="text-cyan-400 font-mono shrink-0 ml-2">{cnt}x</span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Top keywords */}
              {summary.topKeywords.length > 0 && (
                <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
                  <h3 className="text-sm font-semibold text-gray-300 mb-4">Palavras-chave do Site</h3>
                  <div className="flex flex-wrap gap-2">
                    {summary.topKeywords.slice(0,20).map((kw,i) => {
                      const max = summary.topKeywords[0]?.count ?? 1;
                      const opacity = 0.4 + 0.6 * (kw.count / max);
                      return (
                        <span key={kw.word} className="font-mono text-xs px-2 py-1 rounded border border-cyan-900/40 text-cyan-300 bg-cyan-950/20"
                          style={{ opacity }}>
                          {kw.word} <span className="text-cyan-600">{kw.count}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Pages */}
          {tab === "pages" && (
            <div className="space-y-3">
              {pages.length === 0 ? (
                <div className="text-center py-12 text-gray-600">{isRunning ? "Aguardando resultados..." : "Nenhuma página analisada."}</div>
              ) : pages.map((p, i) => <PageCard key={`${i}-${p.url}`} page={p} />)}
            </div>
          )}

          {/* Issues */}
          {tab === "issues" && (
            <div className="space-y-3">
              <div className="flex gap-2 flex-wrap">
                {(["all","critical","high","medium","low","info"] as const).map(s => (
                  <button key={s} onClick={()=>setSevFilter(s)}
                    className={cn("text-xs px-3 py-1.5 rounded-lg border font-mono transition-all",
                      sevFilter===s ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-400" : "border-[#1e2d3d] bg-[#162030] text-gray-500 hover:text-gray-300")}>
                    {s==="all"?"Todos":s.charAt(0).toUpperCase()+s.slice(1)}
                    <span className="ml-1 opacity-60">({s==="all"?allIssues.length:allIssues.filter(i=>i.severity===s).length})</span>
                  </button>
                ))}
              </div>
              {filtIssues.length === 0 ? (
                <div className="text-center py-8 text-gray-600">Nenhum issue encontrado para este filtro.</div>
              ) : filtIssues.map((iss, i) => (
                <div key={`${i}-${iss.id}`} className={cn("border rounded-xl p-4", iss.severity==="critical"?"border-red-900/50 bg-red-950/10":iss.severity==="high"?"border-orange-900/50 bg-orange-950/10":"border-[#1e2d3d] bg-[#0f1923]")}>
                  <div className="flex items-start gap-3">
                    <IssueBadge severity={iss.severity} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm text-gray-200">{iss.message}</p>
                        <span className="text-xs text-gray-600 font-mono shrink-0 bg-[#162030] px-2 py-0.5 rounded">{iss.category}</span>
                      </div>
                      <p className="text-xs text-cyan-400/70 mt-1">{iss.recommendation}</p>
                      {iss.url && <p className="text-xs text-gray-600 font-mono mt-1 truncate">{iss.url}</p>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Keywords */}
          {tab === "keywords" && summary && (
            <div className="space-y-5">
              <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
                <h3 className="text-sm font-semibold text-gray-300 mb-4">Unigrams (palavras únicas)</h3>
                <div className="space-y-2">
                  {summary.topKeywords.map((kw, i) => {
                    const max = summary.topKeywords[0]?.count ?? 1;
                    return (
                      <div key={kw.word} className="flex items-center gap-3">
                        <span className="text-xs text-gray-600 font-mono w-5 text-right">{i+1}</span>
                        <span className="text-sm text-gray-300 font-mono w-32 shrink-0">{kw.word}</span>
                        <div className="flex-1 h-2 bg-[#162030] rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-500/70 rounded-full" style={{ width: `${(kw.count/max)*100}%` }} />
                        </div>
                        <span className="text-xs text-cyan-400 font-mono w-8 text-right">{kw.count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              {pages[0]?.bigrams?.length > 0 && (
                <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
                  <h3 className="text-sm font-semibold text-gray-300 mb-4">Bigrams frequentes</h3>
                  <div className="flex flex-wrap gap-2">
                    {pages.flatMap(p=>p.bigrams)
                      .reduce((acc,b)=>{ const ex=acc.find(x=>x.phrase===b.phrase); if(ex)ex.count+=b.count; else acc.push({...b}); return acc; }, [] as typeof pages[0]["bigrams"])
                      .sort((a,b)=>b.count-a.count).slice(0,20)
                      .map(b => (
                        <span key={b.phrase} className="text-xs font-mono px-2.5 py-1 rounded-lg border border-[#1e2d3d] bg-[#162030] text-gray-300">
                          {b.phrase} <span className="text-cyan-600">{b.count}</span>
                        </span>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* AI Insights */}
          {tab === "ai" && (
            <div className="space-y-4">
              {!aiInsight ? (
                <div className="text-center py-12 text-gray-600">
                  {isRunning ? "IA ainda processando..." : data?.config.useAi ? "Sem insight de IA." : "IA desabilitada nesta análise."}
                </div>
              ) : (
                <>
                  <div className="bg-[#0f1923] border border-cyan-900/40 rounded-xl p-5">
                    <h3 className="text-sm font-semibold text-cyan-400 mb-3 flex items-center gap-2">🤖 Avaliação Geral</h3>
                    <p className="text-sm text-gray-300 leading-relaxed">{aiInsight.overallAssessment}</p>
                    <div className="mt-3 pt-3 border-t border-[#1e2d3d] flex items-center justify-between text-xs text-gray-500">
                      <span>{data?.config.aiProvider} / {data?.config.aiModel}</span>
                      <span>Impacto estimado: <span className="text-cyan-400">{aiInsight.estimatedImpact}</span></span>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {aiInsight.strengths.length > 0 && (
                      <div className="bg-[#0f1923] border border-emerald-900/40 rounded-xl p-5">
                        <h3 className="text-sm font-semibold text-emerald-400 mb-3">✅ Pontos Fortes</h3>
                        <ul className="space-y-2">{aiInsight.strengths.map((s,i)=><li key={i} className="text-xs text-gray-300 flex gap-2"><span className="text-emerald-600 shrink-0">•</span>{s}</li>)}</ul>
                      </div>
                    )}
                    {aiInsight.criticalIssues.length > 0 && (
                      <div className="bg-[#0f1923] border border-red-900/40 rounded-xl p-5">
                        <h3 className="text-sm font-semibold text-red-400 mb-3">🔴 Issues Críticos</h3>
                        <ul className="space-y-2">{aiInsight.criticalIssues.map((s,i)=><li key={i} className="text-xs text-gray-300 flex gap-2"><span className="text-red-600 shrink-0">•</span>{s}</li>)}</ul>
                      </div>
                    )}
                    {aiInsight.quickWins.length > 0 && (
                      <div className="bg-[#0f1923] border border-yellow-900/40 rounded-xl p-5">
                        <h3 className="text-sm font-semibold text-yellow-400 mb-3">⚡ Quick Wins</h3>
                        <ul className="space-y-2">{aiInsight.quickWins.map((s,i)=><li key={i} className="text-xs text-gray-300 flex gap-2"><span className="text-yellow-600 shrink-0">{i+1}.</span>{s}</li>)}</ul>
                      </div>
                    )}
                    <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
                      <h3 className="text-sm font-semibold text-gray-300 mb-3">📝 Estratégia</h3>
                      <p className="text-xs text-gray-400 mb-3">{aiInsight.contentStrategy}</p>
                      <p className="text-xs text-gray-400">{aiInsight.technicalPriority}</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Report */}
          {tab === "report" && (
            <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl">
              {data?.report ? (
                <pre className="p-6 text-xs text-gray-300 font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto max-h-[800px] overflow-y-auto">
                  {data.report}
                </pre>
              ) : (
                <div className="py-12 text-center text-gray-600">
                  {isRunning ? "Relatório será gerado quando a análise terminar..." : "Sem relatório disponível."}
                </div>
              )}
            </div>
          )}

          {/* Log */}
          {tab === "overview" && (
            <div className="mt-5 bg-black/40 border border-[#1e2d3d] rounded-xl p-4 max-h-48 overflow-y-auto">
              <p className="text-xs text-gray-600 font-mono mb-2 uppercase tracking-wider">Log</p>
              {logs.map((l,i) => <LogLine key={i} log={l} />)}
              {isRunning && <span className="text-cyan-400 animate-pulse font-mono text-xs">█</span>}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
