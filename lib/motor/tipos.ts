import type { Cat, Sev } from "../regras";
/** Um problema achado: a regra, um detalhe medido na página e até cinco exemplos. */
export type Achado = { r: string; d?: string; n?: number; ex?: string[] };
export type Notas = { geral: number } & Partial<Record<Cat, number>>;
export type Pagina = {
  url: string; final: string; status: number; ttfb: number; ms: number; bytes: number; rede: number; saltos: { de: string; para: string; status: number }[]; prof: number; origem: "inicio" | "link" | "mapa"; indexavel: boolean; motivo?: string;
  titulo: string; descricao: string; h1: string[]; canonico: string; robots: string; idioma: string; og: { titulo?: string; descricao?: string; imagem?: string }; icone?: string;
  titulos: [number, string][]; palavras: number; minutos: number; termos: [string, number][]; pares: [string, number][]; hash: string;
  imagens: number; semAlt: number; scripts: number; css: number; nos: number; internos: number; externos: number; recebe: number; forca: number; dados: string[]; idiomas: string[];
  compressao: string; cache: string; notas: Notas; achados: Achado[];
};
export type Interna = Pagina & { _links: { u: string; t: string; nf: boolean }[]; _ext: string[]; _texto: string };
export type Grupo = { r: string; paginas: number; n: number; urls: string[]; d?: string; ex?: string[] };
export type Resumo = {
  inicio: string; host: string; titulo: string; notas: Notas; letra: string; paginas: number; achadas: number; porSev: Record<Sev, number>; grupos: Grupo[]; site: Achado[];
  ttfb: number; rede: number; palavras: number; indexaveis: number; termos: [string, number][]; dados: [string, number][]; status: Record<string, number>; prof: number[]; externos: [string, number][];
  robots: { existe: boolean; mapas: string[]; texto: string }; mapa: { existe: boolean; urls: number; arquivos: string[] }; tecnica: { protocolo: string | null; servidor: string; compressao: string; hsts: boolean; csp: boolean }; ligacoes: { de: number; para: number }[]; bloqueadas: string[]; cortou?: string; segundos: number;
};
export type Opcoes = { limite: number; prof: number; comeco?: string; respeita?: boolean };
