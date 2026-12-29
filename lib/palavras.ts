import type { Pagina } from "./motor/tipos";
/** Onde um termo aparece em cada página. Não consulta posição no Google: mede só o que a página diz. */
const sem = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const LUGARS = [["titulo", "Título", 35], ["h1", "H1", 25], ["descricao", "Descrição", 10], ["url", "Endereço", 10], ["subtitulos", "Subtítulos", 10], ["texto", "Texto", 10]] as const;
export type Uso = { url: string; titulo: string; pontos: number; onde: Record<string, boolean>; vezes: number };
export function usoDe(termo: string, ps: Pagina[]) {
  const t = sem(termo), p = t.split(" ").filter((w) => w.length > 2), tem = (x: string) => { const s = " " + sem(x) + " "; return s.includes(" " + t + " ") || (p.length > 0 && p.every((w) => s.includes(" " + w))); };
  const l: Uso[] = ps.filter((x) => x.status < 300).map((x) => { const termos = [...x.pares, ...x.termos].filter(([k]) => sem(k) === t), soltos = p.map((w) => x.termos.find(([k]) => sem(k) === w)?.[1] ?? 0), vezes = termos[0]?.[1] ?? (p.length > 1 ? Math.min(...soltos) : 0); let cam = x.final; try { cam = decodeURIComponent(new URL(x.final).pathname); } catch { /* endereço torto */ }
    const onde = { titulo: tem(x.titulo), h1: x.h1.some(tem), descricao: tem(x.descricao), url: tem(cam), subtitulos: x.titulos.some(([n, y]) => n > 1 && tem(y)), texto: vezes > 0 }; return { url: x.final, titulo: x.titulo, onde, vezes, pontos: LUGARS.reduce((a, [k, , v]) => a + (onde[k] ? v : 0), 0) }; }).filter((x) => x.pontos > 0).sort((a, b) => b.pontos - a.pontos || b.vezes - a.vezes);
  return { melhor: l[0] ?? null, paginas: l, disputa: l.filter((x) => x.onde.titulo && x.onde.h1).length > 1 };
}
