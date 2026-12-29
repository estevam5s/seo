import type { Metadata } from "next"; import { Porta } from "@/components/porta";
export const metadata: Metadata = { title: "Criar senha", robots: { index: false }, referrer: "no-referrer" };
export default function P() { return <Porta modo="convite" />; }
