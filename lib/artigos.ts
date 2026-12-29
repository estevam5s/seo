import "server-only"; import { unstable_cache } from "next/cache"; import { GUIAS, type Guia } from "./c/guias"; import { ler } from "./db";
const doBanco = unstable_cache(() => ler("artigos", { publicado: true }, "slug,titulo,resumo,tema,texto,criado_em", "order=criado_em.desc&limit=200"), ["guias-1"], { revalidate: 300, tags: ["artigos"] });
/** Guias do código mais os publicados no painel. Sem banco, a página continua no ar com os do código. */
export async function guias(): Promise<Guia[]> { const b = await doBanco().catch(() => []); return [...b.map((a) => ({ id: a.slug, titulo: a.titulo, resumo: a.resumo, tema: a.tema, texto: a.texto, foto: "estrategia", data: a.criado_em as string })), ...GUIAS]; }
export const minutos = (t: string) => Math.max(1, Math.round(t.split(/\s+/).length / 200));
