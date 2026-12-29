import { NextResponse, type NextRequest } from "next/server";
import { ACOES, Erro, Recusa } from "@/lib/acoes"; import { ErroBanco } from "@/lib/db"; import { eu } from "@/lib/sessao";
export const maxDuration = 300;
const sai = (d: unknown, status = 200) => NextResponse.json(d, { status, headers: { "cache-control": "no-store" } });
export async function POST(r: NextRequest, { params }: { params: Promise<{ acao: string }> }) {
  const { acao } = await params; const f = Object.hasOwn(ACOES, acao) ? ACOES[acao] : null; if (!f) return sai({ erro: "Ação desconhecida." }, 404);
  const o = r.headers.get("origin"); let host = ""; try { host = o ? new URL(o).host : ""; } catch { /* origem estranha */ }
  if (host !== r.headers.get("host") || !r.headers.get("content-type")?.startsWith("application/json")) return sai({ erro: "Pedido recusado." }, 403);
  try { const t = await r.text(); if (t.length > 60000) return sai({ erro: "O texto é grande demais." }, 413); const c = JSON.parse(t || "{}"); if (!c || typeof c !== "object" || Array.isArray(c)) return sai({ erro: "Pedido inválido." }, 400); return sai(await f(c)); }
  catch (e) {
    if (e instanceof Erro) return sai({ erro: e.message }, e.status); if (e instanceof Recusa) return sai({ erro: e.message }, 422); if (e instanceof SyntaxError) return sai({ erro: "Pedido inválido." }, 400);
    console.error(acao, e instanceof ErroBanco ? e.codigo : e instanceof Error ? e.message : "erro"); return sai({ erro: "O sistema não respondeu. Tente de novo em instantes." }, 503);
  }
}
/** Só diz ao site se mostra "Entrar" ou "Painel". */
export async function GET(_: NextRequest, { params }: { params: Promise<{ acao: string }> }) { if ((await params).acao !== "sessao") return sai({ erro: "Não encontrado." }, 404); const e = await eu().catch(() => null); return sai({ papel: e?.papel ?? null }); }
