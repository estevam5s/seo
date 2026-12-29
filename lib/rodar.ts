import "server-only"; import { ler, muda, por, tira } from "./db"; import { analisaSite, Recusa } from "./motor"; import { REGRA, SEV } from "./regras"; import type { Analise, Projeto, Resumo, Tarefa } from "./tipos";
export const avisa = (u: string | null, texto: string, link: string) => (u ? por("avisos", { usuario_id: u, texto: texto.slice(0, 300), link }).catch(() => null) : null);
/** Cada problema vira uma tarefa. Some sozinha quando a análise seguinte não o encontra, e volta se ele reaparecer. */
async function tarefas(p: Projeto, r: Resumo) {
  const tem = await ler<Tarefa>("tarefas", { projeto_id: p.id }), agora = new Date().toISOString(), ids = new Set<string>();
  for (const g of r.grupos.filter((x) => SEV[REGRA[x.r].sev].pena)) { ids.add(g.r); const a = tem.find((x) => x.regra === g.r), d = { paginas: g.paginas, exemplos: g.urls.slice(0, 10), visto_em: agora }; if (!a) await por("tarefas", { usuario_id: p.usuario_id, projeto_id: p.id, regra: g.r, ...d }); else await muda("tarefas", { id: a.id }, { ...d, ...(a.situacao === "feita" ? { situacao: "aberta", feita_em: null } : {}) }); }
  if (!r.cortou || r.paginas >= p.limite) for (const a of tem) if (!ids.has(a.regra) && ["aberta", "fazendo"].includes(a.situacao)) await muda("tarefas", { id: a.id }, { situacao: "feita", feita_em: agora, paginas: 0 });
}
export async function roda(id: string, segundos = 230) {
  const [a] = await ler<Analise>("analises", { id }); if (!a || a.estado !== "andando") return; const [p] = await ler<Projeto>("projetos", { id: a.projeto_id }); let ultimo = 0;
  try {
    const { resumo, paginas } = await analisaSite(a.url, { limite: a.limite, prof: a.prof }, async (etapa, pct, feitas = 0) => { if (Date.now() - ultimo < 900) return; ultimo = Date.now(); await muda("analises", { id, estado: "andando" }, { etapa, pct, feitas }).catch(() => null); }, segundos, async () => (await ler<Analise>("analises", { id }, "estado"))[0]?.estado !== "andando");
    const [ant] = await ler<Analise>("analises", { projeto_id: a.projeto_id, estado: "pronta" }, "nota", "order=criado_em.desc&limit=1");
    for (let i = 0; i < paginas.length; i += 20) await por("paginas", paginas.slice(i, i + 20).map((x, k) => ({ analise_id: id, ordem: i + k, url: x.final, status: x.status, nota: x.notas.geral, titulo: x.titulo || null, dados: x })));
    const [ok] = await muda<Analise>("analises", { id, estado: "andando" }, { estado: "pronta", etapa: "Pronta", pct: 100, feitas: paginas.length, paginas: paginas.length, nota: resumo.notas.geral, notas: resumo.notas, resumo, segundos: resumo.segundos, fim_em: new Date().toISOString() }); if (!ok) { await tira("paginas", { analise_id: id }); return; } if (p) await tarefas(p, resumo);
    const cai = ant?.nota != null ? resumo.notas.geral - ant.nota : 0; if (Math.abs(cai) >= 5) await avisa(a.usuario_id, `${p?.nome ?? resumo.host}: a nota ${cai < 0 ? "caiu" : "subiu"} de ${ant.nota} para ${resumo.notas.geral}.`, `/painel/analises/${id}`); else if (a.automatica) await avisa(a.usuario_id, `${p?.nome ?? resumo.host}: análise automática pronta, nota ${resumo.notas.geral}.`, `/painel/analises/${id}`);
  } catch (e) { if (!(e instanceof Recusa)) console.error("analise", e instanceof Error ? e.message : "erro"); await tira("paginas", { analise_id: id }).catch(() => null); await muda("analises", { id, estado: "andando" }, { estado: "falhou", erro: e instanceof Recusa ? e.message : "A análise parou por um erro nosso. Tente de novo.", fim_em: new Date().toISOString() }); }
}
export const proxima = (f: Projeto["frequencia"], de = Date.now()) => (f === "manual" ? null : new Date(de + (f === "semanal" ? 7 : 30) * 864e5).toISOString());
