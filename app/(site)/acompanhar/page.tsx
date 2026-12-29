import type { Metadata } from "next"; import { Acompanhar } from "@/components/formularios"; import { Ph } from "@/components/ui";
export const metadata: Metadata = { title: "Acompanhar uma mensagem", description: "Use o protocolo e o e-mail para ver a resposta da equipe do SEO Analyzer à sua mensagem.", alternates: { canonical: "/acompanhar" } };
export default function P() { return <><Ph t="Acompanhar uma mensagem" p="Digite o protocolo e o e-mail que você usou." f="conversa" /><section className="sec"><div className="cont" style={{ maxWidth: 860 }}><Acompanhar /></div></section></>; }
