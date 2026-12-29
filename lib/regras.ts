/** Catálogo das verificações. É a mesma lista que o motor aplica, que o site explica e que a nota usa. */
export type Sev = "critica" | "alta" | "media" | "baixa" | "info";
export type Cat = "indexacao" | "conteudo" | "links" | "imagens" | "desempenho" | "dados" | "social" | "celular" | "seguranca";
export const SEV: Record<Sev, { nome: string; pena: number; tom: "mau" | "b" | "a" | "neutro" }> = {
  critica: { nome: "Crítico", pena: 35, tom: "mau" }, alta: { nome: "Alto", pena: 16, tom: "mau" }, media: { nome: "Médio", pena: 8, tom: "b" }, baixa: { nome: "Baixo", pena: 3, tom: "a" }, info: { nome: "Aviso", pena: 0, tom: "neutro" } };
export const SEVS = Object.keys(SEV) as Sev[];
export const CATS: Record<Cat, { nome: string; peso: number; curto: string }> = {
  indexacao: { nome: "Indexação", peso: 24, curto: "O buscador consegue entrar, ler e guardar a página?" },
  conteudo: { nome: "Conteúdo", peso: 22, curto: "Título, descrição, cabeçalhos e texto dizem do que a página trata?" },
  desempenho: { nome: "Desempenho", peso: 14, curto: "O servidor responde rápido e a página carrega leve?" },
  links: { nome: "Links", peso: 12, curto: "As páginas estão ligadas entre si com textos que fazem sentido?" },
  celular: { nome: "Celular e acesso", peso: 9, curto: "Dá para usar no telefone e com leitor de tela?" },
  imagens: { nome: "Imagens", peso: 6, curto: "As imagens têm descrição, medida e formato leve?" },
  dados: { nome: "Dados estruturados", peso: 5, curto: "A página se explica em uma linguagem que a máquina entende?" },
  social: { nome: "Redes sociais", peso: 4, curto: "O link aparece bem quando alguém compartilha?" },
  seguranca: { nome: "Segurança", peso: 4, curto: "A conexão é cifrada e o navegador recebe as proteções?" },
};
export const CATIDS = Object.keys(CATS) as Cat[];
export type Regra = { id: string; cat: Cat; sev: Sev; site?: boolean; t: string; porque: string; como: string; ex?: string; fonte: string };
const G = "https://developers.google.com/search/docs/", W = "https://web.dev/articles/", M = "https://developer.mozilla.org/pt-BR/docs/Web/";
const F = { titulo: G + "appearance/title-link", trecho: G + "appearance/snippet", canon: G + "crawling-indexing/consolidate-duplicate-urls", bloq: G + "crawling-indexing/block-indexing", robots: G + "crawling-indexing/robots/intro", mapa: G + "crawling-indexing/sitemaps/overview", link: G + "crawling-indexing/links-crawlable", url: G + "crawling-indexing/url-structure", redir: G + "crawling-indexing/301-redirects", http: G + "crawling-indexing/http-network-errors", movel: G + "crawling-indexing/mobile/mobile-sites-mobile-first-indexing", img: G + "appearance/google-images", dados: G + "appearance/structured-data/intro-structured-data", util: G + "fundamentals/creating-helpful-content", guia: G + "fundamentals/seo-starter-guide", exp: G + "appearance/page-experience", inter: G + "specialty/international/localized-versions", icone: G + "appearance/favicon-in-search", ttfb: W + "ttfb", cls: W + "optimize-cls", lcp: W + "optimize-lcp", dom: W + "dom-size-and-interactivity", og: "https://ogp.me/", cache: W + "http-cache", wcag: "https://www.w3.org/WAI/WCAG22/quickref/" };
const r = (id: string, cat: Cat, sev: Sev, t: string, porque: string, como: string, fonte: string, ex?: string, site?: boolean): Regra => ({ id, cat, sev, t, porque, como, fonte, ex, site });
export const REGRAS: Regra[] = [
  /* Indexação */
  r("status-erro", "indexacao", "critica", "Página responde com erro", "Uma página que devolve erro 4xx ou 5xx não entra no índice, e some dele se já estava lá.", "Corrija a rota ou redirecione com 301 para a página que ocupou o lugar dela.", F.http),
  r("noindex", "indexacao", "critica", "Página pede para não ser indexada", "A marca noindex tira a página dos resultados, mesmo que o resto esteja perfeito.", "Se a página deve aparecer na busca, retire noindex da meta robots e do cabeçalho X-Robots-Tag.", F.bloq, `<meta name="robots" content="index, follow">`),
  r("robots-bloqueia", "indexacao", "alta", "Endereço bloqueado no robots.txt", "O buscador não lê o que está bloqueado. O endereço ainda pode aparecer, só que sem título nem descrição.", "Retire a regra Disallow que alcança este endereço, ou tire o link se a página não é para o público.", F.robots, "User-agent: *\nAllow: /"),
  r("sem-canonical", "indexacao", "media", "Sem endereço canônico", "O mesmo conteúdo pode abrir por vários endereços. O canônico diz qual deles vale.", "Declare o endereço oficial no topo da página, completo e com https.", F.canon, `<link rel="canonical" href="https://exemplo.com.br/pagina">`),
  r("canonical-varios", "indexacao", "alta", "Mais de um canônico", "Com dois canônicos diferentes, o buscador costuma ignorar os dois.", "Deixe uma única marca canonical por página.", F.canon),
  r("canonical-relativo", "indexacao", "baixa", "Canônico sem o endereço completo", "Um caminho relativo funciona, mas erra fácil quando o site abre em outro domínio ou em homologação.", "Escreva o endereço inteiro, com https e domínio.", F.canon),
  r("canonical-outra", "indexacao", "info", "Canônico aponta para outra página", "A página diz que a versão oficial é outra, então ela mesma não deve aparecer na busca.", "Confira se é de propósito. Se não for, aponte para o próprio endereço.", F.canon),
  r("cadeia-redir", "indexacao", "media", "Vários redirecionamentos em sequência", "Cada salto custa tempo de quem visita e atrasa a leitura do buscador.", "Aponte o primeiro endereço direto para o destino final.", F.redir),
  r("redir-temporario", "indexacao", "baixa", "Redirecionamento temporário", "302 e 307 dizem que a mudança não é definitiva, e o endereço antigo pode continuar no índice.", "Se a mudança é para valer, use 301 ou 308.", F.redir),
  r("url-longa", "indexacao", "baixa", "Endereço longo demais", "Endereço comprido é cortado nos resultados e difícil de compartilhar.", "Prefira até 100 caracteres, com poucas pastas.", F.url),
  r("url-ruim", "indexacao", "baixa", "Endereço difícil de ler", "Letras maiúsculas, sublinhado, espaço ou acento criam duplicatas e atrapalham a leitura.", "Use minúsculas, sem acento, com hífen entre as palavras.", F.url, "/planos-de-saude em vez de /Planos_de%20Saúde"),
  r("url-parametros", "indexacao", "baixa", "Endereço com muitos parâmetros", "Muitos parâmetros multiplicam endereços para o mesmo conteúdo.", "Tire da indexação as combinações de filtro e declare o canônico da versão limpa.", F.url),
  r("fora-do-mapa", "indexacao", "baixa", "Página fora do sitemap", "O sitemap ajuda o buscador a achar páginas novas mais cedo.", "Inclua no sitemap toda página que deve aparecer na busca.", F.mapa),
  r("hreflang-ruim", "indexacao", "media", "Idiomas declarados com erro", "Código de idioma inválido ou sem referência à própria página faz o buscador ignorar as versões.", "Use códigos como pt-BR e inclua a própria página na lista.", F.inter, `<link rel="alternate" hreflang="pt-BR" href="https://exemplo.com.br/">`),
  r("sem-robots", "indexacao", "baixa", "Site sem robots.txt", "Sem o arquivo, tudo é lido. Ele também é o lugar certo para informar o sitemap.", "Publique um robots.txt simples na raiz do domínio.", F.robots, "User-agent: *\nAllow: /\nSitemap: https://exemplo.com.br/sitemap.xml", true),
  r("robots-fechado", "indexacao", "critica", "robots.txt fecha o site inteiro", "Disallow: / para todos os robôs impede a leitura de todas as páginas. É o esquecimento mais comum ao sair da homologação.", "Troque por Allow: / ou limite o bloqueio às pastas privadas.", F.robots, "User-agent: *\nAllow: /", true),
  r("sem-mapa", "indexacao", "media", "Sitemap não encontrado", "Sem sitemap, o buscador depende só dos links para achar as páginas.", "Gere um sitemap.xml e informe o endereço no robots.txt.", F.mapa, undefined, true),
  r("mapa-fora-robots", "indexacao", "baixa", "Sitemap não citado no robots.txt", "O robots.txt é o primeiro arquivo que o robô lê.", "Acrescente a linha Sitemap com o endereço completo.", F.mapa, "Sitemap: https://exemplo.com.br/sitemap.xml", true),
  r("mapa-com-erro", "indexacao", "media", "Sitemap lista páginas com erro", "O sitemap deve trazer só páginas que abrem e podem ser indexadas.", "Retire dele endereços com erro, com redirecionamento ou com noindex.", F.mapa, undefined, true),
  r("dois-dominios", "indexacao", "media", "Com e sem www abrem os dois", "Se os dois endereços respondem sem redirecionar, o site existe em dobro.", "Escolha um e redirecione o outro com 301.", F.canon, undefined, true),
  r("falso-404", "indexacao", "media", "Página inexistente responde como se existisse", "Quando um endereço inventado devolve 200, o buscador gasta tempo com páginas vazias.", "Devolva o código 404 na página de erro.", F.http, undefined, true),
  /* Conteúdo */
  r("sem-titulo", "conteudo", "critica", "Página sem título", "O título é a linha azul do resultado de busca. Sem ele, o buscador inventa um.", "Escreva um título único, com o assunto principal no começo.", F.titulo, "<title>Conserto de bicicleta em Florianópolis | Pedal Vivo</title>"),
  r("titulo-curto", "conteudo", "media", "Título curto demais", "Um título de poucas letras desperdiça o melhor espaço para dizer do que a página trata.", "Use de 30 a 60 caracteres.", F.titulo),
  r("titulo-longo", "conteudo", "baixa", "Título longo demais", "Acima de uns 60 caracteres o resultado costuma ser cortado.", "Traga o essencial para o início e corte o resto.", F.titulo),
  r("titulo-duplicado", "conteudo", "alta", "Título repetido em outras páginas", "Páginas com o mesmo título competem entre si e confundem quem busca.", "Dê a cada página um título que só serve para ela.", F.titulo),
  r("varios-titulos", "conteudo", "media", "Mais de uma marca title", "Só a primeira costuma valer, e ela pode ser a errada.", "Deixe uma única marca title no head.", F.titulo),
  r("sem-descricao", "conteudo", "alta", "Página sem descrição", "A descrição convida ao clique. Sem ela, o buscador recorta um trecho qualquer.", "Resuma a página em 120 a 160 caracteres, sem repetir o título.", F.trecho, `<meta name="description" content="Consertamos no mesmo dia, com peça original e garantia de 90 dias.">`),
  r("descricao-curta", "conteudo", "baixa", "Descrição curta", "Sobra espaço no resultado e falta motivo para o clique.", "Chegue perto de 120 a 160 caracteres.", F.trecho),
  r("descricao-longa", "conteudo", "baixa", "Descrição longa", "O final será cortado, principalmente no celular.", "Diga o mais importante nos primeiros 120 caracteres.", F.trecho),
  r("descricao-duplicada", "conteudo", "media", "Descrição repetida em outras páginas", "Descrição igual não ajuda a escolher entre as páginas do site.", "Escreva uma para cada página, ou deixe sem quando não houver o que dizer.", F.trecho),
  r("sem-h1", "conteudo", "alta", "Sem título principal (H1)", "O H1 confirma, para pessoas e robôs, o assunto da página.", "Coloque um H1 visível no começo do conteúdo.", F.guia),
  r("varios-h1", "conteudo", "baixa", "Mais de um H1", "Não é proibido, mas costuma indicar que o modelo da página usa H1 para enfeite.", "Mantenha um H1 e use H2 e H3 para as partes.", F.guia),
  r("h1-vazio", "conteudo", "media", "H1 sem texto", "Um H1 só com imagem ou vazio não diz nada.", "Escreva o texto, ou descreva a imagem no alt.", F.guia),
  r("ordem-titulos", "conteudo", "baixa", "Cabeçalhos pulam níveis", "Ir de H2 direto para H4 atrapalha quem navega por leitor de tela.", "Siga a ordem: H1, H2, H3.", F.wcag),
  r("sem-h2", "conteudo", "baixa", "Texto sem subtítulos", "Texto longo em bloco único é difícil de ler e de entender.", "Divida em partes com H2.", F.guia),
  r("conteudo-raso", "conteudo", "alta", "Quase sem texto no HTML", "Com menos de 100 palavras no HTML, sobra pouco para o buscador entender. Também acontece quando o texto só aparece com JavaScript.", "Escreva o que a pessoa precisa saber e entregue esse texto já no HTML.", F.util),
  r("conteudo-pouco", "conteudo", "media", "Pouco texto", "Com menos de 250 palavras, é difícil responder bem a uma busca. Página de contato e de login não precisam de mais.", "Acrescente o que falta para resolver a dúvida, sem encher linguiça.", F.util),
  r("conteudo-duplicado", "conteudo", "alta", "Mesmo texto em outro endereço", "Duas páginas iguais dividem a força, e só uma aparece.", "Junte as duas, redirecione uma delas ou declare o canônico.", F.canon),
  r("titulo-x-texto", "conteudo", "media", "Título não conversa com o texto", "As palavras do título quase não aparecem no corpo da página.", "Ajuste o título ao que a página entrega, ou trate do assunto prometido.", F.titulo),
  r("titulo-igual-h1-falta", "conteudo", "info", "Título e H1 sem palavra em comum", "Quem clica no resultado espera encontrar o mesmo assunto na página.", "Repita a ideia principal nos dois, com palavras parecidas.", F.titulo),
  r("texto-provisorio", "conteudo", "alta", "Texto provisório publicado", "Sobrou texto de enchimento, como lorem ipsum, na página.", "Troque pelo conteúdo real.", F.util),
  r("palavra-forcada", "conteudo", "media", "Palavra repetida demais", "Repetir um termo para tentar subir na busca é tratado como spam.", "Escreva com naturalidade, usando sinônimos.", G + "essentials/spam-policies"),
  /* Links */
  r("link-quebrado", "links", "alta", "Link para página que não abre", "Link quebrado frustra quem visita e desperdiça a leitura do robô.", "Corrija o endereço ou retire o link.", F.link),
  r("link-redir", "links", "baixa", "Link interno passa por redirecionamento", "O link funciona, mas dá uma volta desnecessária.", "Aponte direto para o endereço final.", F.redir),
  r("link-generico", "links", "baixa", "Link com texto genérico", "Clique aqui e saiba mais não dizem para onde o link leva.", "Use o assunto do destino como texto do link.", F.link, `<a href="/horarios">Veja os horários de sábado</a>`),
  r("link-vazio", "links", "media", "Link sem texto", "Um link só com ícone, sem descrição, é mudo para o buscador e para o leitor de tela.", "Escreva um texto, um aria-label ou o alt da imagem.", F.link),
  r("link-sem-href", "links", "baixa", "Botão disfarçado de link", "Marca a sem href, ou com javascript, não é seguida pelo robô.", "Use href com o endereço real, ou um button se não leva a outra página.", F.link),
  r("sem-links", "links", "media", "Página sem links internos", "É um beco sem saída: o visitante e o robô param ali.", "Ligue a página às outras do mesmo assunto.", F.link),
  r("pagina-orfa", "links", "media", "Nenhuma página leva até esta", "Está no sitemap, mas não recebeu link de nenhuma página lida nesta análise.", "Crie um link para ela no menu ou em um texto relacionado.", F.link),
  r("muito-funda", "links", "baixa", "Longe da página inicial", "Está a mais de três cliques do início, o que costuma significar menos visitas.", "Aproxime do menu ou de uma página de índice.", F.link),
  r("nofollow-interno", "links", "baixa", "Link interno com nofollow", "Diz ao robô para não confiar em uma página do próprio site.", "Retire o nofollow dos links internos.", F.link),
  r("externo-inseguro", "links", "baixa", "Link para endereço sem https", "Manda o visitante para uma conexão sem cifra.", "Troque para https quando o destino aceitar.", F.link),
  /* Imagens */
  r("sem-alt", "imagens", "media", "Imagem sem o atributo alt", "Sem alt, o leitor de tela lê o nome do arquivo e o buscador não entende a foto.", "Descreva a imagem. Se for só enfeite, use alt vazio.", F.img, `<img src="ponte.webp" alt="Ponte Hercílio Luz iluminada à noite">`),
  r("alt-ruim", "imagens", "baixa", "Descrição de imagem sem sentido", "O alt repete o nome do arquivo ou diz só imagem.", "Diga o que aparece na foto, em uma frase curta.", F.img),
  r("img-sem-medida", "imagens", "baixa", "Imagem sem largura e altura", "Sem medida, a página pula enquanto carrega (CLS).", "Informe width e height, ou defina a proporção no CSS.", F.cls),
  r("img-formato", "imagens", "baixa", "Imagens em formato pesado", "WebP e AVIF costumam ser bem menores que JPG e PNG com a mesma aparência.", "Converta as fotos e entregue WebP ou AVIF.", F.lcp),
  r("img-sem-lazy", "imagens", "baixa", "Muitas imagens carregam de uma vez", "Fotos abaixo da dobra podem esperar a pessoa chegar nelas.", "Use loading=\"lazy\" nas que ficam abaixo da primeira tela.", F.lcp),
  /* Desempenho */
  r("lento-alto", "desempenho", "alta", "Servidor demora a responder", "O primeiro byte passou de 1,8 segundo, faixa que o Google considera ruim.", "Guarde a página em cache, use uma CDN e revise consultas lentas.", F.ttfb),
  r("lento", "desempenho", "media", "Resposta do servidor pode melhorar", "O primeiro byte passou de 0,8 segundo, acima do recomendado.", "Ligue o cache de página e aproxime o servidor do visitante.", F.ttfb),
  r("sem-compressao", "desempenho", "media", "HTML sem compressão", "O texto viaja inteiro, várias vezes maior do que precisava.", "Ligue Brotli ou gzip no servidor.", M + "HTTP/Reference/Headers/Content-Encoding"),
  r("html-pesado", "desempenho", "media", "HTML pesado", "Um documento acima de 500 KB demora a ser lido, principalmente no celular.", "Retire dados e estilos embutidos que a página não usa.", F.lcp),
  r("muitos-nos", "desempenho", "baixa", "Página com elementos demais", "Acima de 1.500 elementos, o navegador leva mais tempo para montar e responder ao toque.", "Simplifique a marcação e carregue listas longas aos poucos.", F.dom),
  r("script-bloqueia", "desempenho", "media", "Scripts travam o começo da página", "Script no head sem defer ou async segura o desenho da tela.", "Acrescente defer, ou mova para o fim do documento.", W + "efficiently-load-third-party-javascript", `<script src="/app.js" defer></script>`),
  r("css-demais", "desempenho", "baixa", "Muitas folhas de estilo", "Cada arquivo de CSS no topo atrasa o primeiro desenho.", "Junte os arquivos e carregue depois o que não é da primeira tela.", F.lcp),
  r("scripts-demais", "desempenho", "baixa", "Muitos arquivos de script", "Mais de 25 scripts externos pesam no carregamento e na bateria.", "Retire os que não são usados e adie os de terceiros.", W + "efficiently-load-third-party-javascript"),
  r("sem-cache", "desempenho", "baixa", "Sem regra de cache", "Sem Cache-Control, o navegador decide sozinho o que guardar.", "Envie Cache-Control de acordo com o quanto a página muda.", F.cache),
  r("http1", "desempenho", "baixa", "Servidor só fala HTTP/1.1", "HTTP/2 baixa vários arquivos pela mesma conexão.", "Ligue HTTP/2 ou HTTP/3 no servidor ou na CDN.", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Evolution_of_HTTP", undefined, true),
  /* Dados estruturados */
  r("sem-dados", "dados", "baixa", "Sem dados estruturados", "Dados em JSON-LD permitem resultados com estrelas, perguntas, migalhas e outros.", "Comece por Organization na página inicial e pelo tipo de cada conteúdo.", F.dados),
  r("dados-invalidos", "dados", "alta", "JSON-LD com erro de escrita", "Um erro de vírgula ou aspas faz o bloco inteiro ser ignorado.", "Corrija o JSON e confira no teste de pesquisa aprimorada.", F.dados),
  r("dados-incompletos", "dados", "media", "Dados estruturados incompletos", "Faltam campos que o Google exige para este tipo.", "Preencha os campos indicados.", G + "appearance/structured-data/search-gallery"),
  /* Social */
  r("sem-og", "social", "media", "Sem título para compartilhamento", "Sem Open Graph, a rede social decide sozinha o que mostrar.", "Declare og:title, og:description, og:image e og:url.", F.og, `<meta property="og:title" content="Conserto de bicicleta em Florianópolis">`),
  r("sem-og-desc", "social", "baixa", "Sem descrição para compartilhamento", "O cartão do link fica só com o título.", "Declare og:description.", F.og),
  r("sem-og-img", "social", "media", "Sem imagem de compartilhamento", "Link com imagem ocupa mais espaço na conversa e recebe mais cliques.", "Declare og:image com 1200 por 630 pixels.", F.og, `<meta property="og:image" content="https://exemplo.com.br/capa.png">`),
  r("og-img-relativa", "social", "media", "Imagem de compartilhamento sem endereço completo", "Várias redes não abrem caminho relativo.", "Use o endereço inteiro, com https.", F.og),
  r("sem-twitter", "social", "baixa", "Sem cartão grande no X", "Sem twitter:card, a imagem aparece pequena.", "Declare twitter:card com summary_large_image.", "https://developer.x.com/en/docs/x-for-websites/cards/overview/abouts-cards"),
  /* Celular e acesso */
  r("sem-viewport", "celular", "critica", "Página não se adapta ao celular", "Sem viewport, o telefone mostra a página de computador encolhida. O Google lê a versão do celular.", "Acrescente a marca viewport no head.", F.movel, `<meta name="viewport" content="width=device-width, initial-scale=1">`),
  r("sem-zoom", "celular", "media", "Zoom bloqueado", "Quem enxerga pouco precisa aproximar a tela.", "Retire user-scalable=no e maximum-scale.", F.wcag),
  r("sem-idioma", "celular", "media", "Idioma não declarado", "O leitor de tela escolhe a voz pelo idioma da página.", "Declare lang na marca html.", F.wcag, `<html lang="pt-BR">`),
  r("campo-sem-nome", "celular", "media", "Campo de formulário sem rótulo", "Sem rótulo, quem usa leitor de tela não sabe o que preencher.", "Ligue um label a cada campo, ou use aria-label.", F.wcag),
  r("botao-sem-nome", "celular", "media", "Botão sem nome", "Botão só com ícone é anunciado apenas como botão.", "Acrescente texto ou aria-label.", F.wcag),
  r("sem-icone", "celular", "baixa", "Sem ícone do site", "O ícone aparece ao lado do resultado no celular e na aba do navegador.", "Declare um ícone quadrado, de pelo menos 48 pixels.", F.icone, `<link rel="icon" href="/icon.svg">`),
  r("id-repetido", "celular", "baixa", "Identificadores repetidos", "Dois elementos com o mesmo id quebram rótulos e âncoras.", "Dê um id diferente a cada elemento.", F.wcag),
  /* Segurança */
  r("sem-https", "seguranca", "critica", "Página sem conexão cifrada", "O navegador avisa que o site não é seguro, e o Google prefere a versão com https.", "Instale um certificado e redirecione tudo para https.", F.exp),
  r("conteudo-misto", "seguranca", "media", "Página segura chama arquivos sem cifra", "O navegador bloqueia ou avisa quando a página https carrega algo por http.", "Troque os endereços para https.", "https://developer.mozilla.org/en-US/docs/Web/Security/Mixed_content"),
  r("http-nao-desvia", "seguranca", "alta", "http não leva para https", "Quem digita o endereço sem https fica em uma conexão aberta, e o site existe em dobro.", "Redirecione com 301 tudo que chega por http.", F.redir, undefined, true),
  r("sem-hsts", "seguranca", "baixa", "Sem HSTS", "Sem ele, a primeira visita ainda pode passar por http.", "Envie Strict-Transport-Security depois de conferir que tudo funciona em https.", M + "HTTP/Reference/Headers/Strict-Transport-Security", "Strict-Transport-Security: max-age=31536000", true),
  r("sem-protecoes", "seguranca", "baixa", "Faltam cabeçalhos de proteção", "Eles impedem que o site seja aberto dentro de outro e que arquivos sejam lidos como script.", "Envie X-Content-Type-Options, Referrer-Policy e uma CSP com frame-ancestors.", M + "HTTP/Reference/Headers/Content-Security-Policy", undefined, true),
  r("versao-exposta", "seguranca", "baixa", "Versão do servidor à vista", "O número da versão facilita a vida de quem procura falha conhecida.", "Esconda a versão no Server e retire X-Powered-By.", M + "HTTP/Reference/Headers/Server", undefined, true),
];
export const REGRA: Record<string, Regra> = Object.fromEntries(REGRAS.map((x) => [x.id, x]));
export const daCat = (c: Cat) => REGRAS.filter((x) => x.cat === c);
/** Letra a partir da nota, igual à versão anterior do sistema. */
export const letra = (n: number) => (n >= 90 ? "A" : n >= 75 ? "B" : n >= 55 ? "C" : n >= 35 ? "D" : "F");
export const palavraNota = (n: number) => (n >= 90 ? "Muito bom" : n >= 75 ? "Bom" : n >= 55 ? "Precisa de ajustes" : n >= 35 ? "Fraco" : "Ruim");
