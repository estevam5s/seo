import type { Metadata } from "next"; import type { ReactNode } from "react"; import { Casca } from "@/components/painel/casca"; import { exige } from "@/lib/exige"; import { casca } from "@/lib/painel";
export const metadata: Metadata = { title: { default: "Painel", template: "%s | Painel do SEO Analyzer" }, robots: { index: false } }; export const dynamic = "force-dynamic"; export const maxDuration = 300;
export default async function L({ children }: { children: ReactNode }) { const e = await exige(true); return <Casca eu={e} {...await casca(e)}>{children}</Casca>; }
