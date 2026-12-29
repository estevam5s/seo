"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, ArrowLeft, Globe, ChevronDown, ChevronUp, AlertCircle, Zap, Key } from "lucide-react";
import { cn } from "@/lib/utils";

const OR_PRESETS = [
  { label: "MiniMax M2.5 (Free)",   value: "minimax/minimax-m2.5:free" },
  { label: "GPT-4o Mini",           value: "openai/gpt-4o-mini" },
  { label: "Claude 3 Haiku",        value: "anthropic/claude-3-haiku" },
  { label: "Llama 3.1 8B (Free)",   value: "meta-llama/llama-3.1-8b-instruct:free" },
  { label: "Gemini Flash 1.5",      value: "google/gemini-flash-1.5" },
  { label: "Custom...",             value: "__custom__" },
];
const ANT_PRESETS = [
  { label: "Claude Sonnet 4.6", value: "claude-sonnet-4-6" },
  { label: "Claude Haiku 4.5",  value: "claude-haiku-4-5-20251001" },
  { label: "Custom...",         value: "__custom__" },
];

export default function NewAnalysisPage() {
  const router = useRouter();

  const [name,       setName]       = useState("");
  const [url,        setUrl]        = useState("");
  const [crawlDepth, setCrawlDepth] = useState("2");
  const [maxPages,   setMaxPages]   = useState("10");

  const [aiEnabled,  setAiEnabled]  = useState(true);
  const [aiProvider, setAiProvider] = useState<"openrouter"|"anthropic">("openrouter");
  const [modelPreset,setModelPreset]= useState("minimax/minimax-m2.5:free");
  const [modelCustom,setModelCustom]= useState("");
  const [apiKey,     setApiKey]     = useState("");
  const [showAi,     setShowAi]     = useState(true);

  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const presets     = aiProvider === "openrouter" ? OR_PRESETS : ANT_PRESETS;
  const effectModel = modelPreset === "__custom__" ? modelCustom : modelPreset;

  function handleProvider(p: "openrouter"|"anthropic") {
    setAiProvider(p);
    setModelPreset(p === "openrouter" ? "minimax/minimax-m2.5:free" : "claude-sonnet-4-6");
    setModelCustom("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) { setError("Nome obrigatório."); return; }
    if (!url.trim())  { setError("URL obrigatória."); return; }

    setLoading(true);
    try {
      const res = await fetch("/api/analyses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          url:  url.trim(),
          options: { crawlDepth: parseInt(crawlDepth), maxPages: parseInt(maxPages) },
          ai: {
            enabled:  aiEnabled,
            provider: aiProvider,
            model:    effectModel || undefined,
            apiKey:   apiKey.trim() || undefined,
          },
        }),
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error ?? "Erro ao criar análise"); }
      const analysis = await res.json();
      // Start analysis (fire-and-forget on server)
      await fetch(`/api/analyses/${analysis.id}/run`, { method: "POST" });
      // Use hard navigation — more reliable than router.push when component is in loading state
      window.location.href = `/analyses/${analysis.id}`;
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#090e14]">
      <nav className="border-b border-[#1e2d3d] bg-[#0f1923]/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link href="/" className="text-gray-400 hover:text-white transition-colors"><ArrowLeft className="w-4 h-4" /></Link>
          <img src="/icon.svg" alt="" width={24} height={24} className="w-6 h-6" />
          <span className="font-bold text-white">SEO Analyzer AI</span>
          <span className="text-gray-600">/</span>
          <span className="text-gray-400">Nova Análise</span>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-white mb-1">Configurar Análise de SEO</h1>
          <p className="text-gray-400 text-sm">Informe a URL do site, profundidade de crawl e configure a IA.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Name */}
          <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
            <label className="block text-sm font-semibold text-gray-300 mb-2">Nome da Análise</label>
            <input value={name} onChange={e=>setName(e.target.value)}
              placeholder="ex: BizAnalyticsAI — Auditoria SEO Completa"
              className="w-full bg-[#162030] border border-[#1e2d3d] rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500/50 transition-colors" />
          </div>

          {/* URL */}
          <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
            <label className="block text-sm font-semibold text-gray-300 mb-2">URL do Site</label>
            <div className="flex gap-2 items-center">
              <Globe className="w-4 h-4 text-gray-500 shrink-0" />
              <input value={url} onChange={e=>setUrl(e.target.value)}
                placeholder="https://seu-site.com.br"
                className="flex-1 bg-[#162030] border border-[#1e2d3d] rounded-lg px-4 py-2.5 text-sm font-mono text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500/50 transition-colors" />
            </div>
            <p className="text-xs text-gray-600 mt-1.5">Inclua o protocolo (https://). O crawler descobrirá páginas automaticamente.</p>
          </div>

          {/* Crawl options */}
          <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl p-5">
            <label className="block text-sm font-semibold text-gray-300 mb-3">Opções de Crawl</label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">Profundidade</label>
                <select value={crawlDepth} onChange={e=>setCrawlDepth(e.target.value)}
                  className="w-full bg-[#162030] border border-[#1e2d3d] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50">
                  <option value="1">1 — Página única</option>
                  <option value="2">2 — Seguir links internos</option>
                  <option value="3">3 — Crawl completo</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1.5">Máx. de páginas</label>
                <select value={maxPages} onChange={e=>setMaxPages(e.target.value)}
                  className="w-full bg-[#162030] border border-[#1e2d3d] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500/50">
                  <option value="1">1 página</option>
                  <option value="5">5 páginas</option>
                  <option value="10">10 páginas</option>
                  <option value="20">20 páginas</option>
                </select>
              </div>
            </div>
          </div>

          {/* AI config */}
          <div className="bg-[#0f1923] border border-[#1e2d3d] rounded-xl overflow-hidden">
            {/* Header row — div instead of button to allow nested button (toggle switch) */}
            <div
              role="button" tabIndex={0}
              onClick={() => setShowAi(!showAi)}
              onKeyDown={e => e.key === "Enter" && setShowAi(!showAi)}
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/5 transition-colors cursor-pointer select-none"
            >
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-semibold text-gray-300">Análise de IA</span>
                {aiEnabled && (
                  <span className={cn("text-xs font-mono px-2 py-0.5 rounded border",
                    aiProvider === "openrouter"
                      ? "bg-purple-950/60 text-purple-300 border-purple-800/40"
                      : "bg-orange-950/60 text-orange-300 border-orange-800/40")}>
                    {aiProvider === "openrouter" ? "OpenRouter" : "Anthropic"}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {/* Toggle switch — stopPropagation so clicking it doesn't also toggle the panel */}
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); setAiEnabled(!aiEnabled); }}
                  aria-label={aiEnabled ? "Desativar IA" : "Ativar IA"}
                  className={cn("w-10 h-5 rounded-full transition-colors relative shrink-0",
                    aiEnabled ? "bg-cyan-500" : "bg-gray-700")}
                >
                  <span className={cn("absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all shadow",
                    aiEnabled ? "left-5" : "left-0.5")} />
                </button>
                {showAi ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
              </div>
            </div>

            {showAi && aiEnabled && (
              <div className="px-5 pb-5 space-y-4 border-t border-[#1e2d3d] pt-4">
                {/* Provider */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Provedor</label>
                  <div className="flex gap-2">
                    {(["openrouter","anthropic"] as const).map(p => (
                      <button key={p} type="button" onClick={()=>handleProvider(p)}
                        className={cn("flex-1 py-2 px-3 rounded-lg border text-sm font-medium transition-all",
                          aiProvider === p
                            ? p === "openrouter" ? "bg-purple-950/60 border-purple-700/50 text-purple-300" : "bg-orange-950/60 border-orange-700/50 text-orange-300"
                            : "bg-[#162030] border-[#1e2d3d] text-gray-500 hover:text-gray-300")}>
                        {p === "openrouter" ? "🔀 OpenRouter" : "🟠 Anthropic"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Model */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Modelo</label>
                  <select value={modelPreset} onChange={e=>setModelPreset(e.target.value)}
                    className="w-full bg-[#162030] border border-[#1e2d3d] rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500/50">
                    {presets.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                  {modelPreset === "__custom__" && (
                    <input value={modelCustom} onChange={e=>setModelCustom(e.target.value)}
                      placeholder={aiProvider === "openrouter" ? "openai/gpt-4o" : "claude-3-5-haiku-20241022"}
                      className="mt-2 w-full bg-[#162030] border border-[#1e2d3d] rounded-lg px-4 py-2.5 text-sm font-mono text-white placeholder-gray-600 focus:outline-none focus:border-cyan-500/50" />
                  )}
                  {modelPreset !== "__custom__" && <p className="mt-1 text-xs font-mono text-gray-700">{effectModel}</p>}
                </div>

                {/* API Key */}
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    API Key <span className="font-normal normal-case text-gray-700">(deixe vazio para usar env var)</span>
                  </label>
                  <input type="password" value={apiKey} onChange={e=>setApiKey(e.target.value)}
                    placeholder={aiProvider === "openrouter" ? "sk-or-v1-..." : "sk-ant-..."}
                    className="w-full bg-[#162030] border border-[#1e2d3d] rounded-lg px-4 py-2.5 text-sm font-mono text-white placeholder-gray-700 focus:outline-none focus:border-cyan-500/50" />
                  <p className="text-xs text-gray-600 mt-1">
                    {aiProvider === "openrouter" ? "Env: OPENROUTER_API_KEY" : "Env: ANTHROPIC_API_KEY"}
                  </p>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-400 bg-red-950/30 border border-red-900/50 rounded-lg px-4 py-3 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />{error}
            </div>
          )}

          <button type="submit" disabled={loading}
            className={cn("w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-bold text-[#090e14] transition-all text-sm",
              loading ? "bg-cyan-500/50 cursor-wait" : "bg-cyan-500 hover:bg-cyan-400")}>
            {loading ? <><Zap className="w-5 h-5 animate-spin" />Iniciando análise...</> : <><Search className="w-5 h-5" />Iniciar Análise SEO</>}
          </button>
        </form>
      </main>
    </div>
  );
}
