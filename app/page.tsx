import Link from "next/link";
import { Search, Plus, ChevronRight, TrendingUp, Globe, Zap, Activity, CheckCircle2, AlertTriangle } from "lucide-react";
import { db }        from "@/lib/db";
import { ScoreRing } from "@/components/score-ring";
import { gradeColor, fmtMs } from "@/lib/utils";
export const dynamic = "force-dynamic";

function StatCard({ label, value, sub, color = "text-white" }: { label:string; value:string|number; sub?:string; color?:string }) {
  return (
    <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-3xl font-black font-mono ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-600 mt-1">{sub}</p>}
    </div>
  );
}

export default function Home() {
  const stats   = db.stats();
  const recent  = db.list().slice(0, 6);

  return (
    <div className="min-h-screen bg-[#090e14]">
      {/* Nav */}
      <nav className="border-b border-[#1e2d3d] bg-[#0f1923]/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
              <Search className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <span className="font-bold text-white">SEO Analyzer</span>
              <span className="text-cyan-400 font-bold"> AI</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/analyses" className="text-sm text-gray-400 hover:text-white transition-colors">Análises</Link>
            <Link href="/analyses/new"
              className="flex items-center gap-2 bg-cyan-500 text-[#090e14] text-sm font-bold px-4 py-2 rounded-lg hover:bg-cyan-400 transition-colors">
              <Plus className="w-4 h-4" /> Nova Análise
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Hero */}
        <div className="relative rounded-2xl overflow-hidden border border-[#1e2d3d] bg-gradient-to-br from-[#0f1923] to-[#090e14] p-8">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(6,182,212,0.08),transparent_60%)]" />
          <div className="relative">
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono mb-3 uppercase tracking-widest">
              <Activity className="w-3 h-3 animate-pulse" /> SEO & Performance Intelligence
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">
              Analise o SEO do seu site<br />
              <span className="text-cyan-400">com inteligência artificial</span>
            </h1>
            <p className="text-gray-400 max-w-xl text-sm leading-relaxed">
              Análise completa: título, meta tags, headings, imagens, links, Open Graph, dados estruturados,
              performance, headers HTTP e recomendações de IA para melhorar seu rankeamento.
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard label="Total de Análises" value={stats.total} />
          <StatCard label="Concluídas"         value={stats.completed} color="text-cyan-400" />
          <StatCard label="Score Médio"         value={`${stats.avgScore}/100`}
            color={stats.avgScore >= 75 ? "text-emerald-400" : stats.avgScore >= 50 ? "text-yellow-400" : "text-red-400"} />
          <StatCard label="Páginas Analisadas"  value={stats.totalPages} />
        </div>

        {/* Recent analyses */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white">Análises Recentes</h2>
            <Link href="/analyses" className="text-sm text-cyan-400 hover:underline flex items-center gap-1">
              Ver todas <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="border border-dashed border-[#1e2d3d] rounded-xl p-12 text-center">
              <Globe className="w-10 h-10 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 mb-4">Nenhuma análise ainda. Analise seu primeiro site!</p>
              <Link href="/analyses/new"
                className="inline-flex items-center gap-2 bg-cyan-500 text-[#090e14] font-bold px-5 py-2.5 rounded-lg hover:bg-cyan-400 transition-colors">
                <Zap className="w-4 h-4" /> Iniciar Análise
              </Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recent.map(a => (
                <Link key={a.id} href={`/analyses/${a.id}`}
                  className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all group">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white group-hover:text-cyan-400 transition-colors truncate text-sm">{a.name}</p>
                      <p className="text-xs text-gray-500 font-mono truncate mt-0.5">{a.config.url}</p>
                    </div>
                    {a.summary ? (
                      <ScoreRing score={a.summary.avgScore} size={56} />
                    ) : (
                      <div className="w-14 h-14 rounded-full border-2 border-[#1e2d3d] flex items-center justify-center">
                        {a.status === "running" ? <Activity className="w-5 h-5 text-cyan-400 animate-pulse" /> :
                         a.status === "failed"  ? <AlertTriangle className="w-5 h-5 text-red-400" /> :
                         <Globe className="w-5 h-5 text-gray-600" />}
                      </div>
                    )}
                  </div>

                  {a.summary && (
                    <div className="flex items-center gap-3 text-xs">
                      {a.summary.critical > 0 && <span className="text-red-400 font-mono">{a.summary.critical} críticos</span>}
                      {a.summary.high     > 0 && <span className="text-orange-400 font-mono">{a.summary.high} altos</span>}
                      <span className="text-gray-600">{a.summary.pagesAnalyzed}p</span>
                      <span className="text-gray-600">{a.summary.avgResponseTimeMs}ms</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#1e2d3d]">
                    <span className={`text-xs font-mono px-2 py-0.5 rounded ${
                      a.status === "completed" ? "bg-emerald-950/60 text-emerald-400" :
                      a.status === "running"   ? "bg-cyan-950/60 text-cyan-400"    :
                      a.status === "failed"    ? "bg-red-950/60 text-red-400"      :
                      "bg-gray-900 text-gray-500"
                    }`}>{a.status}</span>
                    <span className="text-xs text-gray-600">
                      {new Date(a.createdAt).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Feature cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon:"🔍", title:"SEO Técnico",       desc:"Title, meta, canonical, robots, headings, structured data" },
            { icon:"📝", title:"Análise de Conteúdo", desc:"Word count, keywords, bigrams, imagens, links" },
            { icon:"⚡", title:"Performance",         desc:"Tempo de resposta, compressão, cache, HTTP/2, HTTPS" },
            { icon:"🤖", title:"IA Insights",         desc:"OpenRouter/Anthropic para recomendações prioritizadas" },
          ].map(f => (
            <div key={f.title} className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5 hover:border-cyan-500/20 transition-colors">
              <div className="text-2xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-white mb-1 text-sm">{f.title}</h3>
              <p className="text-xs text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
