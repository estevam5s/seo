import type { Metadata } from "next"; import { redirect } from "next/navigation"; import { Porta } from "@/components/porta"; import { quem } from "@/lib/sessao";
export const metadata: Metadata = { title: "Entrar", robots: { index: false } };
export default async function P() { const e = await quem().catch(() => null); if (e && !e.pendente) redirect(e.papel === "admin" ? "/admin" : "/painel"); return <Porta modo="entrar" pendente={!!e?.pendente} />; }
