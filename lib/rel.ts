import type { Achado, Grupo, Pagina, Resumo } from "./motor/tipos"; import { REGRA, SEV } from "./regras";
export const caminho = (u: string) => { try { const x = new URL(u); return decodeURIComponent(x.pathname + x.search) || "/"; } catch { return u; } };
export const kb = (b: number) => (b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} KB` : `${(b / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`);
export const ms = (n: number) => (n < 1000 ? `${Math.round(n)} ms` : `${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s`);
export type P = { r: string; quem?: string; det?: string; ex?: string[]; urls?: string[] };
export const dePagina = (l: Achado[]): P[] => l.map((a) => ({ r: a.r, det: a.d, ex: a.ex, quem: a.n && a.n > 1 ? `${a.n} vezes` : "" }));
export const deResumo = (r: Resumo): P[] => r.grupos.map((g: Grupo) => ({ r: g.r, det: g.d, ex: g.ex, urls: REGRA[g.r]?.site ? undefined : g.urls, quem: REGRA[g.r]?.site ? "site inteiro" : g.paginas === 1 ? "1 página" : `${g.paginas} páginas` }));
export type Lp = { url: string; status: number; nota: number; titulo: string | null; href?: string; palavras: number; recebe: number; prof: number; ttfb: number; problemas: number };
export const linhaDe = (p: Pagina, href?: string): Lp => ({ url: p.final, status: p.status, nota: p.notas.geral, titulo: p.titulo, href, palavras: p.palavras, recebe: p.recebe, prof: p.prof, ttfb: p.ttfb, problemas: p.achados.filter((a) => SEV[REGRA[a.r].sev].pena).length });
