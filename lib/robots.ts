/** Leitura do robots.txt segundo a RFC 9309: vence a regra mais longa; em empate, Allow. */
export type Grupo = { agentes: string[]; regras: { permite: boolean; caminho: string }[]; espera?: number };
export type Robots = { grupos: Grupo[]; mapas: string[] };
export function leRobots(t: string): Robots {
  const grupos: Grupo[] = [], mapas: string[] = []; let g: Grupo | null = null, abrindo = false;
  for (const bruta of t.slice(0, 512000).split(/\r?\n/)) {
    const l = bruta.replace(/#.*/, "").trim(), i = l.indexOf(":"); if (i < 1) continue; const k = l.slice(0, i).trim().toLowerCase(), v = l.slice(i + 1).trim();
    if (k === "user-agent") { if (!g || !abrindo) { g = { agentes: [], regras: [] }; grupos.push(g); abrindo = true; } g.agentes.push(v.toLowerCase()); }
    else if (k === "sitemap") { if (v) mapas.push(v); }
    else if (k === "allow" || k === "disallow") { abrindo = false; if (g && v) g.regras.push({ permite: k === "allow", caminho: v }); }
    else if (k === "crawl-delay") { abrindo = false; if (g && +v > 0) g.espera = +v; }
  }
  return { grupos, mapas };
}
/** Compara por pedaços, sem expressão regular, para um robots.txt malicioso não travar a leitura. */
function casa(padrao: string, alvo: string) {
  const fim = padrao.endsWith("$"), p = (fim ? padrao.slice(0, -1) : padrao).split("*"); if (!alvo.startsWith(p[0])) return false; let i = p[0].length;
  for (let k = 1; k < p.length; k++) { if (k === p.length - 1 && fim) return p[k] === "" || (alvo.endsWith(p[k]) && alvo.length - p[k].length >= i); const a = alvo.indexOf(p[k], i); if (a < 0) return false; i = a + p[k].length; }
  return !fim || i === alvo.length || p[p.length - 1] === "" && p.length > 1;
}
export function podeLer(rb: Robots, agente: string, caminho: string): { pode: boolean; regra?: string } {
  const a = agente.toLowerCase(), meus = rb.grupos.filter((g) => g.agentes.some((x) => x !== "*" && x && a.includes(x))), gs = meus.length ? meus : rb.grupos.filter((g) => g.agentes.includes("*")); let m: { permite: boolean; caminho: string } | null = null;
  for (const g of gs) for (const r of g.regras) if (casa(r.caminho, caminho) && (!m || r.caminho.length > m.caminho.length || (r.caminho.length === m.caminho.length && r.permite))) m = r;
  return { pode: !m || m.permite, regra: m ? `${m.permite ? "Allow" : "Disallow"}: ${m.caminho}` : undefined };
}
