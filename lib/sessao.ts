import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt as sc, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { por, rpc, tira } from "./db";
import type { Eu } from "./tipos";
const scrypt = promisify(sc) as (s: string, sal: Buffer, n: number) => Promise<Buffer>;
const seguro = process.env.NODE_ENV === "production" && !process.env.SEM_HTTPS;
export const NOME = seguro ? "__Host-seo" : "seo";
export const resumo = (t: string) => createHash("sha256").update(t).digest("hex");
export async function guardaSenha(s: string) { const sal = randomBytes(16); return `${sal.toString("hex")}:${(await scrypt(s.normalize("NFKC"), sal, 64)).toString("hex")}`; }
/** Sempre calcula o resumo, mesmo sem conta, para o tempo da resposta não dizer se o e-mail existe. */
export async function confereSenha(s: string, g?: string | null) { const vale = !!g && g.includes(":"); const [a, b] = (vale ? g! : "00:" + "00".repeat(64)).split(":"); const h = await scrypt(s.normalize("NFKC"), Buffer.from(a, "hex"), 64); return timingSafeEqual(h, Buffer.from(b, "hex")) && vale; }
export async function abre(id: string, pendente = false) {
  const t = randomBytes(32).toString("base64url"); const ate = new Date(Date.now() + (pendente ? 10 * 6e4 : 14 * 864e5)); const h = await headers();
  await por("sessoes", { hash: resumo(t), usuario_id: id, pendente, expira_em: ate.toISOString(), aparelho: (h.get("user-agent") ?? "").slice(0, 200), ip: await ip() });
  (await cookies()).set(NOME, t, { httpOnly: true, secure: seguro, sameSite: "lax", path: "/", expires: ate });
}
export async function hashAtual() { const t = (await cookies()).get(NOME)?.value; return t ? resumo(t) : null; }
export async function fecha() { const h = await hashAtual(); if (h) await tira("sessoes", { hash: h }); (await cookies()).delete(NOME); }
/** Quem está com a sessão aberta, inclusive no meio da segunda etapa (pendente). */
export const quem = cache(async (): Promise<Eu | null> => { const h = await hashAtual(); return h ? await rpc<Eu | null>("sessao", { p_hash: h }) : null; });
export const eu = async () => { const e = await quem(); return e && !e.pendente ? e : null; };
/** O IP nunca é guardado: só um resumo embaralhado, que serve para contar tentativas. */
export async function ip() { const h = await headers(); return resumo((process.env.SAL ?? "") + (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "local")).slice(0, 24); }
export const limite = (chave: string, max: number, seg: number) => rpc<boolean>("limite", { p_chave: chave, p_max: max, p_seg: seg });

/* Autenticador (TOTP, RFC 6238) */
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const chave = () => { const c = process.env.CIFRA ?? ""; if (!/^[0-9a-f]{64}$/i.test(c)) throw new Error("CIFRA ausente"); return Buffer.from(c, "hex"); };
export const cifra = (t: string) => { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", chave(), iv); const x = Buffer.concat([c.update(t, "utf8"), c.final()]); return [iv, c.getAuthTag(), x].map((b) => b.toString("base64url")).join("."); };
export const decifra = (t: string) => { const [iv, tag, x] = t.split(".").map((p) => Buffer.from(p, "base64url")); const d = createDecipheriv("aes-256-gcm", chave(), iv); d.setAuthTag(tag); return Buffer.concat([d.update(x), d.final()]).toString("utf8"); };
export const segredoNovo = () => [...randomBytes(32)].map((b) => A[b % 32]).join("");
function codigo(seg: string, passo: number) {
  let bits = ""; for (const c of seg) bits += A.indexOf(c).toString(2).padStart(5, "0");
  const k = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2))); const n = Buffer.alloc(8); n.writeBigUInt64BE(BigInt(passo));
  const h = createHmac("sha1", k).update(n).digest(), o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0");
}
/** Devolve o passo aceito (para não valer duas vezes) ou null. */
export function confereTotp(seg: string, dado: string) { const p = Math.floor(Date.now() / 30000); if (!/^\d{6}$/.test(dado)) return null; for (const d of [0, -1, 1]) if (timingSafeEqual(Buffer.from(codigo(seg, p + d)), Buffer.from(dado))) return p + d; return null; }
