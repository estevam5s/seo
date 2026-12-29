import Link from "next/link";
import { Search, Plus, AlertTriangle, CheckCircle2, Clock, Activity, Trash2, ChevronRight } from "lucide-react";
import { db }        from "@/lib/db";
import { ScoreRing } from "@/components/score-ring";
import { IssueBadge } from "@/components/issue-badge";

export const dynamic = "force-dynamic";

export default function AnalysesPage() {
  const analyses = db.list();

  return (
    <div className="min-h-screen bg-[#090e14]">
      <nav className="border-b border-[#1e2d3d] bg-[#0f1923]/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <img src="/icon.svg" alt="" width={24} height={24} className="w-6 h-6" />
              <span className="font-bold text-white">SEO Analyzer AI</span>
            </Link>
            <span className="text-gray-600">/</span>
            <span className="text-gray-400">Análises</span>
          </div>
          <Link href="/analyses/new"
            className="flex items-center gap-2 bg-cyan-500 text-[#090e14] text-sm font-bold px-4 py-2 rounded-lg hover:bg-cyan-400 transition-colors">
            <Plus className="w-4 h-4" /> Nova Análise
          </Link>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-black text-white mb-6">
          Todas as Análises
          <span className="ml-3 text-sm font-mono text-gray-500">{analyses.length} total</span>
        </h1>

        {analyses.length === 0 ? (
          <div className="border border-dashed border-[#1e2d3d] rounded-xl p-16 text-center">
            <Search className="w-12 h-12 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">Nenhuma análise ainda.</p>
            <Link href="/analyses/new"
              className="inline-flex items-center gap-2 bg-cyan-500 text-[#090e14] font-bold px-5 py-2.5 rounded-lg hover:bg-cyan-400">
              <Plus className="w-4 h-4" /> Iniciar Primeira Análise
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {analyses.map(a => (
              <Link key={a.id} href={`/analyses/${a.id}`}
                className="flex items-center gap-4 bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-4 hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all group">

                {/* Status / Score icon */}
                {a.status === "completed" && a.summary ? (
                  <ScoreRing score={a.summary.avgScore} size={52} />
                ) : (
                  <div className={`w-[52px] h-[52px] rounded-full border-2 flex items-center justify-center shrink-0 ${
                    a.status === "running" ? "border-cyan-700/50 bg-cyan-950/30" :
                    a.status === "failed"  ? "border-red-800/50 bg-red-950/30"   :
                    "border-[#1e2d3d] bg-[#162030]"
                  }`}>
                    {a.status === "running" ? <Activity className="w-5 h-5 text-cyan-400 animate-pulse" /> :
                     a.status === "failed"  ? <AlertTriangle className="w-5 h-5 text-red-400" /> :
                     <Clock className="w-5 h-5 text-gray-600" />}
                  </div>
                )}

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-semibold text-white group-hover:text-cyan-400 transition-colors truncate">
                      {a.name}
                    </span>
                    {a.summary?.grade && (
                      <span className={`text-xs font-black font-mono shrink-0 ${
                        a.summary.grade === "A" ? "text-emerald-400" :
                        a.summary.grade === "B" ? "text-cyan-400" :
                        a.summary.grade === "C" ? "text-yellow-400" :
                        a.summary.grade === "D" ? "text-orange-400" : "text-red-400"
                      }`}>{a.summary.grade}</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 font-mono truncate">{a.config.url}</p>
                </div>

                {/* Stats */}
                {a.summary && (
                  <div className="hidden sm:flex items-center gap-3 text-xs">
                    {a.summary.critical > 0 && (
                      <span className="text-red-400 font-mono">{a.summary.critical}C</span>
                    )}
                    {a.summary.high > 0 && (
                      <span className="text-orange-400 font-mono">{a.summary.high}H</span>
                    )}
                    <span className="text-gray-500 font-mono">{a.summary.pagesAnalyzed}p</span>
                    <span className="text-gray-500 font-mono">{a.summary.avgResponseTimeMs}ms</span>
                  </div>
                )}

                {a.status === "running" && (
                  <span className="text-xs text-cyan-400 font-mono">{a.progress}%</span>
                )}

                {/* Date + status */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-gray-600 hidden lg:block font-mono">
                    {new Date(a.createdAt).toLocaleDateString("pt-BR")}
                  </span>
                  <span className={`text-xs font-mono px-2 py-0.5 rounded ${
                    a.status === "completed" ? "bg-emerald-950/60 text-emerald-400" :
                    a.status === "running"   ? "bg-cyan-950/60 text-cyan-400"       :
                    a.status === "failed"    ? "bg-red-950/60 text-red-400"         :
                    "bg-gray-900 text-gray-500"
                  }`}>
                    {a.status}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-cyan-400 transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
