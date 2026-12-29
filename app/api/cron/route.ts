import { NextResponse, type NextRequest } from "next/server"; import { timingSafeEqual } from "node:crypto"; import { ajustes } from "@/lib/acoes"; import { rpc, muda, ler } from "@/lib/db"; import { proxima, roda } from "@/lib/rodar"; import type { Projeto } from "@/lib/tipos";
export const maxDuration = 300; export const dynamic = "force-dynamic";
/** Uma vez por dia: roda as análises automáticas vencidas, uma de cada vez, enquanto houver tempo. */
export async function GET(r: NextRequest) {
  const s = Buffer.from(`Bearer ${process.env.CRON_SECRET ?? ""}`), d = Buffer.from(r.headers.get("authorization") ?? ""); if (!process.env.CRON_SECRET || s.length !== d.length || !timingSafeEqual(s, d)) return NextResponse.json({ erro: "Recusado." }, { status: 401 });
  const t0 = Date.now(), aj = await ajustes(), l = await ler<Projeto>("projetos", {}, "*", `proxima_em=lt.${new Date().toISOString()}&order=proxima_em&limit=12`); let feitas = 0;
  for (const p of l) { const resta = 270 - (Date.now() - t0) / 1000; if (resta < 50) break; const x = await rpc<{ id?: string }>("inicia", { p_eu: p.usuario_id, p_projeto: p.id, p_url: p.url, p_limite: Math.min(p.limite, aj.max_paginas), p_prof: 6, p_auto: true, p_dia: 0, p_vagas: 4 }); if (!x.id) continue; await muda("projetos", { id: p.id }, { proxima_em: proxima(p.frequencia) }); await roda(x.id, Math.min(110, resta - 15)); feitas++; }
  return NextResponse.json({ vencidos: l.length, feitas });
}
