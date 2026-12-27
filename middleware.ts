import { NextRequest, NextResponse } from 'next/server'

/**
 * Porta de entrada: usuário e senha do navegador (Basic).
 *
 * Este sistema envia e-mail ou visita endereços a pedido de quem o usa.
 * Aberto na internet, serviria a qualquer pessoa. Sem a variável
 * ACESSO_SENHA configurada, ninguém entra: esquecer a senha não pode abrir.
 */
export function middleware(req: NextRequest) {
  const usuario = process.env.ACESSO_USUARIO || 'ltd'
  const senha = process.env.ACESSO_SENHA
  if (!senha) {
    return new NextResponse('Acesso ainda não configurado.', { status: 503 })
  }
  const [tipo, dado] = (req.headers.get('authorization') || '').split(' ')
  if (tipo === 'Basic' && dado) {
    let texto = ''
    try { texto = atob(dado) } catch { /* dado malformado: cai no 401 */ }
    if (igual(texto, `${usuario}:${senha}`)) return NextResponse.next()
  }
  return new NextResponse('Acesso restrito.', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="LTD", charset="UTF-8"' },
  })
}

/** Compara sem parar na primeira letra diferente. */
function igual(a: string, b: string) {
  let dif = a.length ^ b.length
  for (let i = 0; i < b.length; i++) dif |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i)
  return dif === 0
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }
