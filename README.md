<p align="center"><img src="docs/marca/logo.svg" width="96" alt="Logo do SEO Analyzer"></p>

# SEO Analyzer

Lê um site, diz o que atrapalha na busca e como consertar, com a fonte oficial de cada regra. Projeto do Laboratório de Transformação Digital (LTD) da Estácio, em Florianópolis.

No ar em https://seo.ltdestacio.com.br

## O que faz

- **Verificador aberto**: uma página por vez, sem conta e sem guardar o resultado.
- **Análise do site inteiro**: segue os links e o sitemap, respeita o `robots.txt`, dá nota de 0 a 100 em nove áreas com peso publicado.
- **Painel**: projetos, tarefas que se fecham sozinhas quando o problema some, mapa de links, palavras, comparação, relatórios, repetição automática e avisos.
- **Equipe**: pessoas por convite, mensagens, guias, domínios bloqueados, ajustes e registro.
- **Ferramentas**, guias, glossário e critérios abertos em `/ferramentas`, `/guias`, `/glossario` e `/criterios`.

Não mede posição no Google, tráfego nem links de outros sites: isso o HTML público não mostra.

## Rodar

```bash
npm install
cp .env.example .env.local   # preencher
psql -f banco/seo.sql        # cria as tabelas sa_* e o papel seo_app
npm run dev
```

| Conferência | Comando |
|---|---|
| Tipos | `npx tsc --noEmit` |
| Motor | `npm run testes` |
| Fontes das regras | `npx tsx scripts/fontes.ts` |
| Sistema inteiro, só com banco de teste | `node testes/fluxo.mjs http://localhost:3000` |

## Onde fica cada coisa

| Pasta | Conteúdo |
|---|---|
| `lib/motor` | leitura de páginas, robots, sitemap e a trava contra rede interna |
| `lib/regras.ts` | regras, gravidade, peso e fonte |
| `lib/c` | textos do site |
| `lib/legal.ts` | nove documentos legais: mudou o que o sistema guarda, mudar aqui também |
| `components/bento` | desenho do painel |
| `banco/seo.sql` | tabelas e permissões |

## Publicar

Vercel, time `ssistemas`, a partir de uma cópia limpa (`git archive`). O envio ao GitHub não publica.

## Marca

Uma página que olha para cima, à espera de ser encontrada; a boca é a barra de busca. Roxo `#6C57D2`, laranja `#FF792E`, marinho `#003566`, letra Outfit. Alternativas não usadas em `docs/marca`.

## Autores

Ver [AUTORES.md](AUTORES.md).
