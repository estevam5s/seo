import "server-only";
/** Acesso ao banco por REST, com o papel seo_app. Nada daqui chega ao navegador. */
export class ErroBanco extends Error { constructor(public codigo: string, m: string) { super(m); } }
async function chama(caminho: string, init: RequestInit & { prefer?: string } = {}) {
  const url = process.env.BANCO_URL, jwt = process.env.BANCO_JWT;
  if (!url || !jwt) throw new ErroBanco("sem-banco", "Banco não configurado");
  const { prefer, ...resto } = init;
  const r = await fetch(url + caminho, { ...resto, cache: "no-store", signal: AbortSignal.timeout(9000), headers: { "content-type": "application/json", authorization: `Bearer ${jwt}`, apikey: process.env.BANCO_ANON || jwt, ...(prefer ? { prefer } : {}) } });
  const t = await r.text(); const j = t ? JSON.parse(t) : null;
  if (!r.ok) throw new ErroBanco(j?.code ?? String(r.status), j?.message ?? "Falha no banco");
  return j;
}
type F = Record<string, unknown>;
const q = (f: F) => Object.entries(f).map(([k, v]) => `${k}=${v === null ? "is.null" : "eq." + encodeURIComponent(String(v))}`).join("&");
export const rpc = <T,>(nome: string, args: F = {}): Promise<T> => chama(`/rpc/sa_${nome}`, { method: "POST", body: JSON.stringify(args) });
/** extra: pedaço de consulta escrito no código (ordem, limite), nunca vindo da pessoa. */
export const ler = <T = any,>(t: string, f: F = {}, campos = "*", extra = ""): Promise<T[]> => chama(`/sa_${t}?${[`select=${campos}`, q(f), extra].filter(Boolean).join("&")}`);
export const por = <T = any,>(t: string, linha: unknown): Promise<T[]> => chama(`/sa_${t}`, { method: "POST", body: JSON.stringify(linha), prefer: "return=representation" });
export const troca = <T = any,>(t: string, linha: unknown, chaves: string): Promise<T[]> => chama(`/sa_${t}?on_conflict=${chaves}`, { method: "POST", body: JSON.stringify(linha), prefer: "return=representation,resolution=merge-duplicates" });
export const muda = <T = any,>(t: string, f: F, d: unknown): Promise<T[]> => { if (!Object.keys(f).length) throw new Error("filtro vazio"); return chama(`/sa_${t}?${q(f)}`, { method: "PATCH", body: JSON.stringify(d), prefer: "return=representation" }); };
export const tira = <T = any,>(t: string, f: F): Promise<T[]> => { if (!Object.keys(f).length) throw new Error("filtro vazio"); return chama(`/sa_${t}?${q(f)}`, { method: "DELETE", prefer: "return=representation" }); };
