/** Chamada do navegador às ações do servidor. Erro vira mensagem que a pessoa entende. */
export async function api<T = any>(acao: string, corpo: unknown = {}): Promise<T> {
  let r: Response; try { r = await fetch(`/api/${acao}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) }); } catch { throw new Error("Sem conexão. Confira a internet e tente de novo."); }
  const j = await r.json().catch(() => null); if (r.status === 401 && location.pathname.match(/^\/(painel|admin)/)) location.href = "/entrar?volta=" + encodeURIComponent(location.pathname);
  if (!r.ok) throw new Error(j?.erro ?? "Não deu certo agora. Tente de novo em instantes."); return j as T;
}
