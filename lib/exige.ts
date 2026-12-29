import "server-only"; import { notFound, redirect } from "next/navigation"; import { eu } from "./sessao";
/** Toda tela do painel começa por aqui. O layout não basta: ele não roda de novo em cada navegação. */
export async function exige(admin = false) { const e = await eu(); if (!e) redirect("/entrar"); if (admin && e.papel !== "admin") notFound(); return e; }
