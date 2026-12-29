import { lookup } from "node:dns/promises"; import http from "node:http"; import https from "node:https"; import net from "node:net"; import tls from "node:tls"; import zlib from "node:zlib";
/**
 * Toda visita a site de fora sai por aqui: o nome é resolvido uma vez, o IP é conferido e a conexão usa esse mesmo IP.
 * Sem isso, um endereço poderia levar o servidor até a rede interna.
 */
export class Recusa extends Error {}
export const AGENTE = "SEOAnalyzerBot", UA = `Mozilla/5.0 (compatible; ${AGENTE}/2.0; +https://seo.ltdestacio.com.br/robo)`;
export function publico(ip: string): boolean {
  if (net.isIPv4(ip)) { const [a, b, c] = ip.split(".").map(Number); return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) || (a === 203 && b === 0 && c === 113)); }
  if (!net.isIPv6(ip)) return false; const p = ip.toLowerCase().split(":"), h = parseInt(p[0] || "0", 16), h2 = parseInt(p[1] || "0", 16);
  return h >= 0x2000 && h <= 0x3fff && h !== 0x2002 && !(h === 0x2001 && (h2 === 0 || h2 === 0xdb8));
}
const LOCAL = () => process.env.NODE_ENV !== "production" || process.env.TESTE_LOCAL === "1" ? process.env.HOST_TESTE : undefined;
export function limpaUrl(v: unknown): URL {
  let s = String(v ?? "").trim(); if (!s || s.length > 2000) throw new Recusa("Escreva o endereço do site, como exemplo.com.br."); if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "https://" + s;
  let u: URL; try { u = new URL(s); } catch { throw new Recusa("Este endereço não parece certo. Tente como exemplo.com.br."); }
  if (u.host === LOCAL()) { u.hash = ""; return u; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password) throw new Recusa("Use um endereço comum, que comece com http ou https."); if (u.port && !["80", "443"].includes(u.port)) throw new Recusa("Só leio sites nas portas comuns da web.");
  if (net.isIP(u.hostname.replace(/^\[|\]$/g, "")) || !/^([a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(u.hostname) || /\.(local|localhost|internal|test|lan|home|corp|arpa|invalid|onion)$/.test(u.hostname)) throw new Recusa("Escreva um domínio público, como exemplo.com.br."); u.hash = ""; return u;
}
const guardados = new Map<string, { ip: string; f: number; ate: number }>();
async function resolve(u: URL) {
  if (u.host === LOCAL()) return { ip: "127.0.0.1", f: 4 }; const g = guardados.get(u.hostname); if (g && g.ate > Date.now()) return g;
  const l = await lookup(u.hostname, { all: true }).catch(() => []); if (!l.length) throw new Recusa("Este domínio não tem endereço no DNS."); if (l.some((x) => !publico(x.address))) throw new Recusa("Este domínio aponta para uma rede interna e não pode ser lido.");
  const e = l.find((x) => x.family === 4) ?? l[0], r = { ip: e.address, f: e.family, ate: Date.now() + 60000 }; if (guardados.size > 500) guardados.clear(); guardados.set(u.hostname, r); return r;
}
export type Resposta = { url: string; status: number; h: Record<string, string>; corpo: string; bytes: number; rede: number; ttfb: number; ms: number; cortado: boolean };
type Op = { metodo?: "GET" | "HEAD"; teto?: number; prazo?: number; binario?: boolean };
export async function pede(alvo: URL | string, o: Op = {}): Promise<Resposta> {
  const u = limpaUrl(typeof alvo === "string" ? alvo : alvo.href), e = await resolve(u), seg = u.protocol === "https:", teto = o.teto ?? 3e6, t0 = performance.now();
  return new Promise((ok, erro) => {
    let fim = false; const cai = (m: Error) => { if (!fim) { fim = true; clearTimeout(rel); erro(m); } };
    const rel = setTimeout(() => { q.destroy(); cai(new Recusa("O site demorou demais para responder.")); }, o.prazo ?? 12000);
    const q = (seg ? https : http).request(u, { method: o.metodo ?? "GET", agent: false, ...(seg ? { servername: u.hostname } : {}), lookup: ((_: string, p: { all?: boolean }, cb: (...a: unknown[]) => void) => (p?.all ? cb(null, [{ address: e.ip, family: e.f }]) : cb(null, e.ip, e.f))) as never,
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.5", "accept-language": "pt-BR,pt;q=0.9,en;q=0.5", "accept-encoding": "br, gzip, deflate" } }, (r) => {
      const ttfb = performance.now() - t0, h: Record<string, string> = {}; for (const [k, v] of Object.entries(r.headers)) if (v !== undefined) h[k] = Array.isArray(v) ? v.join(", ") : String(v);
      let rede = 0, bytes = 0, cortado = false; const pedacos: Buffer[] = []; r.on("data", (d: Buffer) => { rede += d.length; if (rede > teto) { cortado = true; r.destroy(); acaba(); } });
      const c = (h["content-encoding"] ?? "").toLowerCase(), z = o.metodo === "HEAD" ? null : c.includes("br") ? zlib.createBrotliDecompress() : /gzip|deflate/.test(c) ? zlib.createUnzip() : null, s = z ? r.pipe(z) : r;
      const acaba = () => { if (fim) return; fim = true; clearTimeout(rel); const b = Buffer.concat(pedacos); let corpo = ""; if (!o.binario) { const cs = /charset=["']?([\w-]+)/i.exec(h["content-type"] ?? "")?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(b.subarray(0, 2048).toString("latin1"))?.[1] ?? "utf-8"; try { corpo = new TextDecoder(cs).decode(b); } catch { corpo = b.toString("utf8"); } }
        ok({ url: u.href, status: r.statusCode ?? 0, h, corpo, bytes, rede, ttfb: Math.round(ttfb), ms: Math.round(performance.now() - t0), cortado }); };
      s.on("data", (d: Buffer) => { bytes += d.length; if (bytes > teto * 2) { cortado = true; r.destroy(); return acaba(); } if (!o.binario) pedacos.push(d); }); s.on("end", acaba); s.on("error", acaba); r.on("error", acaba); r.on("close", () => { if (!z) acaba(); });
    });
    q.on("error", (x: NodeJS.ErrnoException) => cai(new Recusa(/CERT|SSL|TLS|SELF_SIGNED|UNABLE_TO/.test(x.code ?? "") ? "O certificado do site não é válido." : x.code === "ECONNREFUSED" ? "O site recusou a conexão." : "O site não respondeu."))); q.end();
  });
}
export type Salto = { de: string; para: string; status: number };
export async function segue(alvo: string, o: Op = {}, max = 6): Promise<Resposta & { saltos: Salto[] }> {
  const saltos: Salto[] = []; let u = alvo;
  for (;;) { const r = await pede(u, o); if (r.status < 300 || r.status > 399 || !r.h.location || saltos.length >= max) return { ...r, saltos }; let p: string; try { p = new URL(r.h.location, u).href; } catch { return { ...r, saltos }; } saltos.push({ de: u, para: p, status: r.status }); u = p; }
}
/** Protocolo combinado na conexão cifrada: h2 ou http/1.1. */
export async function protocolo(u: URL): Promise<string | null> {
  if (u.protocol !== "https:") return null; const e = await resolve(u).catch(() => null); if (!e) return null;
  return new Promise((ok) => { const s = tls.connect({ host: e.ip, port: 443, servername: u.hostname, ALPNProtocols: ["h2", "http/1.1"], timeout: 5000 }, () => { ok(s.alpnProtocol || "http/1.1"); s.destroy(); }); s.on("error", () => ok(null)); s.on("timeout", () => { s.destroy(); ok(null); }); });
}
