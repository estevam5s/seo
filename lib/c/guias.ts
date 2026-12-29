/* Texto simples: linha em branco separa parágrafos, "## " abre um título, "- " abre item de lista e "> " abre um exemplo de código. */
export type Guia = { id: string; titulo: string; resumo: string; tema: string; foto: string; data: string; texto: string; fonte?: [string, string] };
const D = "2026-12-29", G = "https://developers.google.com/search/docs/";
export const GUIAS: Guia[] = [
  { id: "por-onde-comecar", titulo: "Por onde começar quando o site não aparece no Google", resumo: "Cinco conferências, na ordem certa, para descobrir se o problema é de leitura, de permissão ou de conteúdo.", tema: "Indexação", foto: "notebook", data: D, fonte: ["Guia para iniciantes do Google", G + "fundamentals/seo-starter-guide"], texto: `Antes de mexer em texto ou contratar alguém, descubra em que etapa o site parou. São três: o buscador precisa achar a página, ter permissão para ler e decidir que vale a pena guardar.

## 1. O Google conhece o site?

Pesquise por site: seguido do seu domínio, sem espaço.

> site:exemplo.com.br

Se vier alguma página, o Google conhece o site, e o problema é de posição, não de presença. Se não vier nada, siga adiante. O resultado dessa busca é uma amostra: não use o número como contagem.

## 2. Alguma coisa está pedindo para sair?

O esquecimento mais comum é o noindex que ficou da fase de testes. Ele pode estar em dois lugares: em uma marca no HTML e em um cabeçalho do servidor, que não aparece no código da página. O verificador deste site confere os dois.

## 3. O robô pode entrar?

Abra o endereço do seu site seguido de /robots.txt. Se houver a linha Disallow: / logo abaixo de User-agent: *, o site inteiro está fechado.

## 4. A página responde direito?

Ela precisa abrir com o código 200, sem login e com o texto já no HTML. Site que só mostra conteúdo depois do JavaScript demora mais para ser entendido.

## 5. Existe motivo para aparecer?

Se tudo acima está certo, a pergunta muda. A página responde melhor do que as que já estão lá? Pesquise o termo, leia os três primeiros resultados e seja honesto.

## Depois disso

- cadastre o site no Search Console, que é gratuito
- envie o sitemap
- peça a indexação da página inicial
- espere alguns dias antes de mexer de novo` },
  { id: "titulo-e-descricao", titulo: "Como escrever título e descrição que recebem cliques", resumo: "O que cabe, o que é cortado e por que o Google às vezes troca o que você escreveu.", tema: "Conteúdo", foto: "escrita", data: D, fonte: ["Links de título nos resultados", G + "appearance/title-link"], texto: `O título é a sua vitrine na busca. A descrição é a frase que o vendedor diz na porta. Os dois juntos têm um segundo para convencer.

## Título

Escreva para quem está com pressa. O assunto vem primeiro, o que diferencia vem depois e o nome do site fecha.

> Conserto de bicicleta no mesmo dia em Florianópolis | Pedal Vivo

O Google não fixa um número de letras. Ele corta pela largura, em torno de 600 pixels no computador, o que costuma dar uns 60 caracteres. A ferramenta Prévia no Google mede isso.

## Descrição

A descrição não muda a sua posição. Ela muda a chance de clique. De 120 a 160 caracteres bastam para dizer o que a pessoa encontra e o que ela ganha ao entrar.

> Trocamos câmara, freio e corrente em até três horas. Orçamento por foto no WhatsApp e garantia de 90 dias.

## Por que o Google troca o meu título

Ele faz isso quando o título é longo demais, igual em várias páginas, cheio de palavras repetidas ou diferente do que a página mostra. Quase sempre a troca usa o H1. Mantenha os dois próximos.

## Erros que aparecem toda semana

- Início, Home ou Página 1 como título
- o mesmo título em todas as páginas de produto
- só o nome da empresa, sem dizer o que ela faz
- descrição copiada do primeiro parágrafo, cortada no meio` },
  { id: "robots-noindex-canonico", titulo: "robots.txt, noindex e canônico: qual usar em cada caso", resumo: "Os três parecem fazer a mesma coisa. Trocar um pelo outro é a causa de muita página sumida.", tema: "Indexação", foto: "codigo", data: D, fonte: ["Bloquear a indexação com noindex", G + "crawling-indexing/block-indexing"], texto: `São três pedidos diferentes ao buscador. O robots.txt fala de leitura. O noindex fala de presença na busca. O canônico fala de repetição.

## robots.txt: não leia isto

Serve para poupar o servidor e evitar que o robô se perca em filtros e buscas internas. Ele não esconde a página: se outro site apontar para ela, o endereço pode aparecer sem descrição.

## noindex: não mostre isto

É o pedido certo para tirar uma página da busca. Tem uma condição: o robô precisa conseguir ler a página para ver o pedido.

> <meta name="robots" content="noindex">

Aqui mora o erro clássico. Quem bloqueia no robots.txt e coloca noindex ao mesmo tempo impede o robô de ver o noindex, e a página continua lá.

## Canônico: isto é uma cópia daquilo

Use quando o mesmo conteúdo abre por mais de um endereço, como com filtros, parâmetros de campanha ou versão para impressão.

> <link rel="canonical" href="https://exemplo.com.br/camiseta-azul">

O canônico é uma indicação forte, não uma ordem. O Google pode escolher outro endereço se os sinais forem contraditórios.

## Resumo para decidir

- quer que suma da busca: noindex, com leitura liberada
- quer poupar leitura de páginas sem valor: robots.txt
- quer juntar cópias em uma: canônico, ou 301 se a cópia não precisa existir
- é assunto privado: senha. Nenhum dos três protege conteúdo` },
  { id: "links-internos", titulo: "Links internos: o conserto barato que quase ninguém faz", resumo: "Como descobrir páginas esquecidas e distribuir a força que o site já tem.", tema: "Links", foto: "equipe", data: D, fonte: ["Links rastreáveis", G + "crawling-indexing/links-crawlable"], texto: `Conseguir que outro site indique o seu depende dos outros. Ligar as suas próprias páginas depende só de você e costuma ser esquecido.

## O que o link interno faz

Ele leva pessoas, mostra ao robô que a página existe e passa adiante um pouco da importância de quem aponta. O texto do link ainda conta do que trata o destino.

## Encontre as órfãs

Página órfã está no sitemap, mas nenhuma outra leva até ela. Em uma análise completa deste sistema, elas aparecem marcadas. Para cada uma, decida: merece um link ou não precisa existir?

## Use a página forte para puxar a fraca

A página inicial costuma ser a mais forte. Um link dela vale mais do que dez do rodapé. Escolha as três páginas que mais importam para você e garanta que elas estejam a um clique do início.

## Escreva o link como quem explica

> Veja a tabela de preços do conserto

Isso informa. Clique aqui não informa ninguém, e quem usa leitor de tela ouve uma lista de cliques aqui sem saber para onde vão.

## Cuidados

- o link precisa ser uma marca a com href de verdade
- aponte para o endereço final, sem passar por redirecionamento
- não use nofollow em link do seu próprio site
- links demais na mesma página perdem o sentido` },
  { id: "velocidade", titulo: "Core Web Vitals em português claro", resumo: "LCP, INP e CLS: o que cada um mede, qual o número bom e o que costuma resolver.", tema: "Desempenho", foto: "servidor", data: D, fonte: ["Web Vitals", "https://web.dev/articles/vitals"], texto: `O Google mede a experiência com três números, colhidos de visitas reais no Chrome. Vale o resultado de 75% das visitas, em 28 dias. Por isso o conserto de hoje demora a aparecer no relatório.

## LCP: quando o principal aparece

É o tempo até o maior elemento da primeira tela surgir, quase sempre uma foto ou um título. Bom: até 2,5 segundos.

- entregue a foto principal em WebP ou AVIF
- não use carregamento tardio justamente nela
- reduza o tempo do primeiro byte com cache

## INP: quando a página responde

É a demora entre tocar e ver algo acontecer. Bom: até 200 milissegundos. Substituiu o FID em março de 2024.

- retire scripts que ninguém usa
- adie os de terceiros, como conversas e pixels
- divida tarefas longas

## CLS: quanto a página pula

Sabe quando você vai tocar em um botão e ele foge? É isso. Bom: até 0,1.

- informe largura e altura das imagens
- reserve espaço para anúncios e avisos
- não insira nada acima do que já está na tela

## Onde ver os seus números

No PageSpeed Insights, na parte de cima, estão os dados de visitas reais. A nota colorida de baixo é um teste de laboratório: ajuda a achar o problema, mas não é ela que o Google usa. Este sistema mede só o que vem do servidor, então use os dois.` },
  { id: "dados-estruturados", titulo: "Dados estruturados sem mistério", resumo: "O que são, quais valem a pena e o que mudou nos resultados de perguntas.", tema: "Dados estruturados", foto: "grafico", data: D, fonte: ["Introdução aos dados estruturados", G + "appearance/structured-data/intro-structured-data"], texto: `Uma pessoa olha para 25/12, 20h e entende que é a data de um evento. A máquina precisa que alguém diga. Dados estruturados fazem isso, em um bloco de JSON-LD que não aparece na tela.

> {"@context":"https://schema.org","@type":"Restaurant","name":"Cantina da Praia","address":"Rua das Rendeiras, 100"}

## Quais usar

- Organization, na página inicial, com nome, logo e redes
- LocalBusiness ou um tipo mais específico, para quem atende em um endereço
- BreadcrumbList, para mostrar o caminho no lugar do endereço
- Article, em textos assinados
- Product, em páginas de venda, com preço de verdade
- Event, para o que tem data e lugar

## E as perguntas frequentes?

Desde agosto de 2023, o Google só mostra o resultado de perguntas para sites reconhecidos de governo e de saúde. Marcar com FAQPage não prejudica, mas não espere ver as perguntas na busca.

## Regras que evitam punição

O que está no bloco precisa estar visível na página. Nota de avaliação inventada, preço que não existe e evento falso são motivo de punição manual.

## Antes de publicar

Cole o endereço no teste de pesquisa aprimorada do Google. Ele diz se o bloco está correto e se rende algum resultado especial. Um erro de vírgula invalida tudo.` },
  { id: "seo-local", titulo: "SEO para quem atende no bairro", resumo: "Perfil da empresa, página de contato e avaliações: o que faz diferença para negócio local.", tema: "Conteúdo", foto: "rua", data: D, fonte: ["Como melhorar a classificação local", "https://support.google.com/business/answer/7091?hl=pt-BR"], texto: `Quem pesquisa padaria perto de mim vê um mapa antes dos sites. Ali valem três coisas, segundo o próprio Google: relevância, distância e destaque.

## Comece pelo perfil

O Perfil da Empresa no Google é gratuito e pesa mais do que o site nessa busca. Preencha tudo: categoria certa, horário, telefone, fotos recentes e feriados.

## O site confirma o perfil

Nome, endereço e telefone devem ser iguais no perfil, no site e nas redes. Coloque os três em texto, não só em imagem, e acrescente dados estruturados do tipo do seu negócio.

## Uma página para cada serviço

Uma página que lista vinte serviços em tópicos não responde bem a nenhum. Escreva uma para cada serviço importante, com preço ou faixa, prazo, bairro atendido e foto do trabalho.

## Não faça páginas de bairro copiadas

Trocar só o nome do bairro em trinta páginas iguais é tratado como página de entrada, uma prática proibida. Só crie a página se houver algo próprio para dizer ali.

## Avaliações

- peça a quem saiu satisfeito, com um link direto
- responda a todas, inclusive às ruins, com calma
- nunca compre nem ofereça desconto em troca` },
  { id: "mudar-de-endereco", titulo: "Como mudar de domínio sem perder visitas", resumo: "O roteiro de antes, durante e depois, com o mapa de redirecionamento.", tema: "Indexação", foto: "mesa", data: D, fonte: ["Mudança de site com alteração de URL", G + "crawling-indexing/site-move-with-url-changes"], texto: `Trocar de domínio ou refazer a estrutura do site é o momento em que mais se perde visita. Quase sempre por um motivo só: os endereços antigos deixaram de levar a algum lugar.

## Antes

- faça uma análise completa do site antigo e guarde a lista de endereços
- monte uma tabela com duas colunas: endereço antigo e endereço novo
- cada página antiga leva à equivalente, não à página inicial
- confirme a posse dos dois domínios no Search Console

## No dia

- publique os redirecionamentos 301
- atualize canônicos, sitemap e links internos para o endereço novo
- retire o noindex que protegia o site novo durante os testes
- use a ferramenta de mudança de endereço do Search Console

## Depois

Mantenha os redirecionamentos por pelo menos um ano. O Google recomenda o maior tempo possível. Se o domínio antigo expirar, tudo o que ele ganhou de indicação se perde.

## O que esperar

É normal a posição balançar por algumas semanas. Se depois de um mês as visitas não voltaram, refaça a análise e procure por páginas antigas que devolvem 404.` },
  { id: "imagens-na-busca", titulo: "Fotos que trazem visitas", resumo: "Descrição, nome de arquivo, formato e tamanho para aparecer na busca por imagens.", tema: "Imagens", foto: "mesa2", data: D, fonte: ["Práticas recomendadas de imagens", G + "appearance/google-images"], texto: `Para receitas, roupas, lugares e consertos, muita gente procura direto na aba de imagens. Suas fotos podem estar lá.

## Descreva como quem conta para alguém ao telefone

> alt="Bolo de cenoura com cobertura de chocolate em um prato branco"

Diga o que aparece. Não comece com imagem de. Se a foto é só enfeite, deixe o alt vazio, com as aspas, para o leitor de tela pular.

## O nome do arquivo conta

bolo-de-cenoura.webp diz alguma coisa. IMG_4821.jpg, não. Troque antes de enviar, porque mudar depois exige redirecionamento.

## Formato e tamanho

- foto: WebP ou AVIF
- logo e ícone: SVG
- largura máxima: a que aparece na tela, vezes dois
- acima de 200 KB, desconfie

## Texto dentro da foto

O buscador entende mal, o leitor de tela não lê e o celular encolhe até sumir. Escreva o texto na página.

## A foto precisa de contexto

O buscador lê o que está em volta: legenda, título e parágrafo. Uma foto boa em uma página que não fala dela tem pouca chance.` },
  { id: "ia-na-busca", titulo: "Respostas de IA na busca: o que muda para o seu site", resumo: "O que o Google recomenda, como controlar o uso do seu conteúdo e o que não funciona.", tema: "Indexação", foto: "celular", data: D, fonte: ["Recursos de IA e o seu site", G + "appearance/ai-features"], texto: `Os buscadores passaram a mostrar respostas prontas, com links para as fontes. A dúvida é como continuar recebendo visitas.

## Não existe marcação secreta

O Google afirma que não há exigência extra para aparecer nesses recursos: vale o mesmo que já vale para a busca. A página precisa estar indexada e poder ter um trecho mostrado.

## O que ajuda

- responder à pergunta logo no início, com clareza
- trazer o que só você tem: preço, medida, foto, experiência própria
- manter datas e números em dia
- assinar o texto e dizer de onde veio a informação

## Como controlar

Para limitar o trecho usado pelo Google, existem nosnippet e max-snippet na meta robots. Elas também reduzem o seu resultado normal, então pense antes.

> <meta name="robots" content="max-snippet:150">

Para robôs de treinamento, o caminho é o robots.txt. GPTBot, da OpenAI, e Google-Extended, do Google, podem ser bloqueados sem afetar a busca do Google.

> User-agent: GPTBot
> Disallow: /

## E o texto escrito por IA?

O Google não proíbe a ferramenta. Proíbe produzir página em massa sem acrescentar nada, seja qual for o método. Se o texto poderia estar em qualquer site, ele não ajuda o seu.` },
  { id: "checklist-publicar", titulo: "Lista de conferência antes de publicar uma página", resumo: "Quinze itens para passar os olhos em cinco minutos.", tema: "Conteúdo", foto: "lista", data: D, texto: `Guarde esta lista perto de onde você publica. Ela evita a maior parte dos problemas que o analisador encontra.

## O texto

- a primeira frase responde ao que o título promete
- há um H1 e os subtítulos seguem a ordem
- nenhum trecho provisório ficou para trás
- alguém de fora leu e entendeu

## A busca

- o título tem até uns 60 caracteres e é único
- a descrição tem até uns 160 e convida ao clique
- o endereço é curto, sem acento e com hífen
- o canônico aponta para a própria página
- não há noindex

## Os links

- pelo menos duas páginas do site apontam para esta
- esta página aponta para o próximo passo
- todos os links abrem

## As imagens e o compartilhamento

- as fotos têm alt, largura e altura
- a imagem de compartilhamento existe e tem 1200 por 630
- você colou o link em uma conversa e o cartão apareceu

## Depois de publicar

Passe a página no verificador, inclua no sitemap e peça a indexação no Search Console. Volte em um mês para ver por quais buscas ela apareceu: é dali que sai a próxima melhoria.` },
];
