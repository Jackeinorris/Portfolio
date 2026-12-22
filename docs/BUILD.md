# Build, validação e publicação

Para começar, use Git e Node 24 e execute `npm ci` na raiz do repositório. A versão compilada do Museu já está em `mapa/`. Só a [importação de uma nova edição](#atualizar-o-museu) precisa do código do Atlas.

## Fluxo de publicação

1. Valide as mudanças com `npm test`, `npm run check:site` e `npm run check:browser`. Os [testes de navegador](#testes-de-navegador) precisam de um navegador Chromium e são independentes do comando de publicação.
2. Confira as páginas afetadas com `npm run preview`. Revise `git status --short`, `git diff` e `git diff --check`. Inclua as fontes e as saídas geradas na revisão. Confira os arquivos preparados com `git diff --cached`.
3. Após aprovação, envie o commit revisado à `master`. Acompanhe as verificações do [GitHub Actions](../.github/workflows/navegacao.yml). O fluxo valida as mudanças sem publicá-las.
4. Com a `master` limpa e sincronizada com `origin/master`, use `npm run deploy -- --check` para conferir o pacote sem enviá-lo. Se houver diferenças, revise os arquivos ou commits indicados antes de prosseguir.
5. **Publique somente com `npm run deploy`.** O [script](../scripts/deploy.mjs) refaz as verificações, monta o [pacote do commit](#o-que-entra-no-pacote) e confere o Git de novo antes do envio. Nunca execute o Wrangler diretamente para publicar nem configure a raiz como pasta de ativos.
6. Confira o commit e a confirmação de envio no terminal. Abra as páginas afetadas em [produção](https://jvdiasfilms.com.br/). Se o Worker ou os vídeos mudaram, teste também a reprodução e o salto para outro trecho do vídeo. A atualização do R2 é separada.

O Worker `portfolio` atende `jvdiasfilms.com.br` e `www.jvdiasfilms.com.br`. O [wrangler.jsonc](../wrangler.jsonc) aponta para `./dist` dentro de uma pasta temporária. O manifesto em `output/publicacao/` também é produzido pelo modo de verificação. Ele identifica o pacote preparado e, sozinho, não confirma que o site foi atualizado.

## Geração dos ensaios

Execute `npm run build` depois de editar os metadados ou o Markdown dos ensaios.
Execute `npm test` para verificar o gerador, o pacote, os links internos, o Worker e os bloqueios de publicação.
Os testes não alteram as páginas do portfólio e não exigem novas dependências.

O gerador valida os textos e prepara as páginas a cada execução. Depois de atualizar as versões de CSS e JavaScript, compara o conteúdo final com o disco e grava apenas os arquivos novos ou diferentes. Arquivos iguais conservam a data de modificação. A data `lastBuildDate` do RSS acompanha o ensaio mais recente. As capas têm verificação própria.

Se você rodar `npm run build` duas vezes seguidas, a segunda execução deve indicar zero arquivos de texto gravados e zero páginas removidas. Uma edição no corpo de um ensaio pode afetar também o RSS e a lista, por exemplo se mudar o tempo de leitura. Ao retirar um ensaio, confira a remoção do HTML gerado. O comando `npm run check:site` também grava o manifesto de verificação em `output/`, fora do site.

## Como conferir o pacote

| Comando | Uso |
| --- | --- |
| `npm run serve` | Prévia rápida da pasta de trabalho na porta 3000, inclusive os estudos em `output/`. |
| `npm run check:comparator` | Mede o arraste em Máquina de Guerra a 1280 e 1920 px e nos três estudos do Sobre a 1024, 1280 e 1920 px. Testa teclado, porcentagens acessíveis, troca de cena e de técnica, ampliação e botões. Falha se o desvio chegar a 1 px. |
| `npm run check:openings` | Mede o CLS de Sobre e Friboi em cinco aberturas sem cache a 360 e 1280 px. Inclui Friboi a 960 px. Alterna atrasos de fontes e controles e falha acima de 0,1. |
| `npm run check:navigation` | Percorre a home, dois projetos, Sobre, contatos, currículo, ensaios e Museu. Usa toque emulado a 360 e 768 px e mouse e teclado a 1280 px. |
| `npm run check:players` | Verifica os vídeos da home e dos projetos, a pausa do trecho de Coelho Vermelho, as galerias e os cartazes de Aprendi Vivendo. |
| `npm run check:browser` | Executa em sequência navegação, vídeos, comparador e estabilidade das aberturas. |
| `npm run check:site` | Gera as páginas, monta o pacote da edição local, confere referências e grava `output/publicacao/local.json`. Dispensa acesso ao GitHub. |
| `npm run preview` | Faz a mesma validação e abre a cópia isolada em [localhost:3001](http://localhost:3001/) com o Wrangler local. Reinicie o comando para incluir novas alterações. |
| `npm run deploy -- --check` | Confere o commit em `origin/master`, gera, testa, valida o pacote desse commit e reconfere o Git sem publicar. |
| `npm run deploy` | Único comando de publicação. Repete essas verificações e envia o pacote conferido. |

A prévia da porta 3001 aplica `_headers`, as rotas do Worker e a página 404. Antes de abrir, o Wrangler copia os cinco vídeos para um R2 local descartável. Os arquivos de teste ficam fora de `dist/`.

Para conferir a edição no celular, use a porta 3000 apenas em rede de confiança. O servidor de desenvolvimento lê a pasta de trabalho, inclusive arquivos ignorados pelo Git. Mantenha dados privados e credenciais fora dessa pasta. As regras de `.gitignore` evitam a inclusão acidental de arquivos locais como `.env` e `.dev.vars` em novos commits. Preserve apenas valores fictícios nos modelos `.env.example` e `.dev.vars.example`.

### Testes de navegador

Em uma cópia limpa, use Node 24, Git e um navegador da família Chromium. Execute `npm ci`, `npm test`, `npm run check:site` e `npm run check:browser`. Para escolher o executável do navegador, defina `CHROME_PATH` antes de rodar o comando. A prévia local pode ficar fechada.

Cada roteiro usa Playwright Core, abre um servidor local em porta livre e uma sessão sem janela. Fecha ambos mesmo em caso de falha. As páginas usam o servidor de desenvolvimento com a rede externa bloqueada. Navegação e comparador usam movimento reduzido. A entrada do Sobre é testada nas duas preferências de movimento com o CSS atrasado em 140 ms. A medição de estabilidade mantém as animações.

A navegação simula cópia e compartilhamento, confere os dados enviados a essas APIs e compara o PDF baixado com o arquivo do repositório. Verifica a contagem de fichas do Museu, recarrega o link do Taumatrópio e volta ao mapa e à seção de origem. Gestos, leitor de tela e menu de compartilhamento precisam de conferência em aparelho real.

O teste dos vídeos simula as respostas de Vimeo e YouTube em 360 e 1280 px. Verifica o carregamento sob demanda, os endereços, o foco, a troca de filme e o fechamento. Também atrasa o MP4 local de Coelho Vermelho e confere a pausa e a posição do quadro. Use um navegador com suporte ao codec do arquivo. Para conferir áudio, reprodução externa e tela cheia, abra o trailer na home e alterne o documentário e o trailer em Versão Brasileira com a rede disponível.

Para testar o YouTube neste computador, abra a [home](http://localhost:3001/) e [Versão Brasileira](http://localhost:3001/projects/versao-brasileira) por `localhost`. No Brave e no Edge, o documentário tocou nesse endereço e em produção. Em `127.0.0.1:3001`, o YouTube indicou que o vídeo estava indisponível mesmo com o conteúdo idêntico.

O [fluxo de navegação](../.github/workflows/navegacao.yml) usa o Chrome do ambiente Ubuntu do GitHub Actions. Roda em envios à `master` e à branch de validação `codex/testes-navegacao`, em pull requests para `master` e por acionamento manual. Também verifica se a geração deixou arquivos alterados ou novos. Tem permissão de leitura, dispensa credenciais da Cloudflare e não publica. Os testes de navegador ficam separados de `npm test` para manter o deploy independente do navegador local.

### Atualizar o Museu

O build do portfólio, os testes públicos e o deploy usam a edição compilada em `mapa/`. Só a importação exige uma cópia de confiança do repositório privado do Atlas com a interface `scripts/portfolio.mjs` (versão 1). O importador executa código dessa cópia. Use Node 24 e instale as dependências dos dois projetos com `npm ci`.

1. Na origem, rode `npm test` e `npm run build` para validar a edição acadêmica. Mantenha `public/media/` e `mapa/media/` iguais. Ao mudar o catálogo de vídeos, atualize também o inventário do Worker.
2. No portfólio, rode `npm run build:map -- <pasta-do-Atlas>`. O caminho explícito tem precedência sobre `MAPA_SOURCE` e sobre o padrão `../Mapa`. O Atlas informa fichas, mídias aprovadas e larguras. O Vite recebe as miniaturas, as imagens de leitura, o CSS e o destino de retorno como opções. A quantidade de fichas atualiza a home e os metadados sociais juntos.
3. Repita a importação e espere zero alterações. Confira o diff da home, da entrada, dos arquivos com hash e das imagens. Rode `npm test`, `npm run check:site` e `npm run check:browser`. Abra a ficha por link direto e confira a volta ao mapa e à home em `npm run preview`.

O importador compara os originais, monta a saída em `tmp/` e confere módulos e referências antes de substituir os arquivos locais. Durante a instalação mantém uma cópia de cada arquivo substituído. Em caso de erro tenta restaurá-los. Se a restauração falhar, preserve a pasta indicada no erro, confira o diff e recupere os arquivos pendentes de `anterior/` antes de tentar novamente. Evite importar e publicar ao mesmo tempo.

### Vídeos do Museu

As duas prévias usam a mesma lógica para intervalos de bytes e cache condicional. Na porta 3000, o servidor lê os trechos do disco em fluxo e revalida a cópia a cada edição. Na porta 3001, o Worker usa o R2 local e os cabeçalhos de produção. Abra [Taumatrópio](http://localhost:3001/mapa/#mapa/taumatropio), inicie a reprodução, salte para o meio e amplie o vídeo. Ao voltar à ficha, a posição deve ser mantida.

| Comando | Verificação |
| --- | --- |
| `npm run check:videos` | Calcula tamanho e SHA-256 dos cinco arquivos locais. |
| `npm run check:videos -- ../Mapa` | Compara também os MP4 de `public/media/videos/` do projeto de origem. Substitua o caminho pelo checkout correto. |
| `npm run check:videos -- ../Mapa --remote` | Compara ainda os objetos do R2 de produção, somente para leitura. Exige acesso ao bucket e lê os cinco arquivos, cerca de 103 MB nesta edição. O caminho do projeto é opcional. |

Para trocar um vídeo, confira as cópias do Mapa, do portfólio e do R2. `npm run build:map` verifica os arquivos locais antes de gerar as miniaturas. Use a comparação remota após atualizar o bucket. O deploy do portfólio inclui as cópias estáticas e o Worker. A atualização dos objetos no R2 é uma operação separada.

O inventário em `worker/video-files.mjs` limita as leituras do R2 aos nomes conhecidos em `/mapa/media/videos/`. Se o arquivo estiver ausente ou a leitura falhar antes do envio, o Worker tenta a cópia estática com o pedido original. Essa cópia pode devolver o arquivo completo. O evento `video-fallback` indica o arquivo, a etapa, o motivo e o status devolvido. Se a transferência já começou e o navegador sinalizar erro, o player permite tentar novamente a partir da posição salva.

### O que entra no pacote

`scripts/package-site.mjs` seleciona caminhos e tipos públicos. A lista de arquivos obrigatórios inclui o currículo, as entradas do Museu, o feed e os cinco MP4 de contingência. `.assetsignore` fornece exclusões adicionais antes da cópia. Para disponibilizar um novo tipo de arquivo, confira a lista de caminhos aceitos e acrescente um teste. Fontes de trabalho, documentos internos e comparadores ficam fora da pasta de ativos.

A prévia reflete a edição em disco, incluindo novos arquivos públicos ainda sem commit que o Git não ignora. Para publicar, o script cria um índice Git temporário com o commit aprovado e extrai dele os ativos em `dist/`. O Worker e `wrangler.jsonc` ficam ao lado dessa pasta. A cada execução, o pacote fica em uma pasta temporária exclusiva. A lista de arquivos, tamanhos e hashes SHA-256 fica em `output/publicacao/<commit>.json` depois da validação. Esse manifesto registra o pacote preparado, sem comprovar envio.

`scripts/check-references.mjs` verifica o HTML, figuras e fontes, links, âncoras estáticas, capas sociais, CSS, sitemap, canonical e referências do feed. O destino deve existir no pacote com maiúsculas e minúsculas exatas. Em caso de erro, corrija o caminho na origem ou prepare a mídia pública correspondente. O verificador não acessa sites externos nem executa JavaScript. Rotas dinâmicas das fichas do Museu e ações de interface precisam de um teste no navegador.

## Navegação do portfólio

Edite a barra em `renderHeader` e o rodapé em `renderFooter`, em `scripts/build-site.mjs`. O comando `npm run build` atualiza os blocos `<header class="site-header">` e `<footer class="site-footer">` das páginas do portfólio, inclusive a página 404, e gera os mesmos blocos nos ensaios. O mapa mantém a navegação própria em tela cheia.

Em `scripts/contact.mjs`, `scenes` associa cada projeto à imagem do contato. Use o nome do par JPEG e WebP em `assets/images/optimized/`, sem extensão. A home reúne três planos. As páginas sem cena própria recebem um rodapé compacto, sem imagem. Ajuste o enquadramento em `css/contato.css` e rode `npm run build`. Confira o recorte no celular e no computador.

Todos os links de contato apontam para `#contact` na página atual. Confira a chegada pelo teclado, o retorno pelo histórico, o destino `mailto:` e a seleção manual caso o navegador negue a cópia. O endereço e o LinkedIn continuam disponíveis sem JavaScript.

Rode o build também depois de editar os arquivos em `css/` ou `js/`, a rubrica ou o PDF do currículo. O gerador calcula a versão pelo conteúdo, inclusive no Teleprompter e no redirecionador de ensaios. Os nomes com hash de `mapa/assets/` continuam sob controle do Vite.

## Chamada do último ensaio

Edite `ensaios/posts/posts.json` e o Markdown. Rode `npm run build`. A home, a lista e o RSS usam a mesma ordem de publicação, da data mais recente para a mais antiga. Em caso de empate, vale a ordem no JSON. Para preparar um texto sem publicá-lo, use `draft: true`. Uma data futura por si só não agenda a publicação.

O campo opcional `homeTeaser` completa “No último ensaio, falo de…” no perfil. Escreva apenas a continuação, sem o link. Asteriscos simples marcam itálico e duplos marcam negrito.

```json
{
  "homeTeaser": "como a catarse pode esvaziar a crítica social de *Uma Noite de Crime: Anarquia*"
}
```

Se o campo estiver ausente ou em branco, a chamada usa a pergunta de `openingQuestion`. Se ela também estiver vazia, usa o título. Ao retirar o último ensaio, o anterior volta ao destaque. Com a lista vazia, o link leva a `/ensaios/`.

Mantenha um único `<p data-latest-essay>` em `index.html`. O build substitui o conteúdo desse parágrafo. Confira `/#perfil`, `/ensaios/` e `/ensaios/feed.xml` na prévia.

## Currículo Fotogramas

A matriz editável de 18 de dezembro de 2026 está no arquivo privado `curriculo-fotogramas-2026-12-18.zip`, guardado fora do repositório. O ZIP contém HTML, CSS, fontes, licenças, imagens, PDF de referência e instruções de impressão e conferência. Preserve uma cópia por edição. Um clone do portfólio só traz o PDF final.

Extraia a matriz em uma pasta privada. Siga o `LEIA-ME.md` para imprimir com Node e um navegador Chromium local. Confira o texto, as imagens e os links em uma única página A4. Para trocar o download, copie somente o PDF aprovado para `assets/docs/curriculo-j-v-dias.pdf`, rode `npm run build` e teste o link em `/about`. O gerador legado `scripts/build-cv.py` preserva o modelo anterior.

## Leitura dos ensaios

Em `ensaios/posts/posts.json`, use `openingQuestion` para a pergunta de abertura e `openingText` para a frase que a contextualiza. Se faltar a frase, o gerador usa `excerpt`, que continua sendo o resumo da lista, dos metadados e do RSS. O primeiro `: ` do título separa o subtítulo. Uma ficha ou aviso em itálico no primeiro parágrafo desloca a capitular para o parágrafo seguinte.

Use `coverCaption` para a legenda da capa. Se o arquivo tiver faixas laterais simétricas, `coverCropWidth` indica a largura útil central em pixels. As demais capas aparecem por inteiro. O título `## Referências` no fim do Markdown gera os atalhos para a bibliografia.

O índice de figuras acompanha a ordem das imagens no Markdown. Para separar uma montagem de duas colunas no celular, adicione uma entrada em `montages` com o nome do arquivo, incluindo a extensão. Veja os exemplos em *Um povo sem fissuras*.

- `widths` contém as larguras das duas colunas em pixels e `height` indica a altura de cada quadro. Exclua as divisórias internas das medidas.
- `alts` descreve dois ou quatro quadros da esquerda para a direita, começando pela linha superior. Os recortes partem dos cantos externos da imagem.
- A legenda do Markdown vale para o conjunto. O ampliador e o RSS preservam a montagem original.

Rode `npm run build` também quando mudar `css/ensaio.css` ou `js/ensaio.js` para atualizar as versões nos links.

## Capas de compartilhamento dos ensaios

`npm run build` gera a composição Cena em 1200 × 630 px a partir de `coverImage` e da rubrica. A pergunta de `openingQuestion` vira o título do link. Se ela estiver vazia, vale o título do ensaio. Sem imagem, o link usa a capa da lista. Preencha `coverAlt` para descrever a cena.

O enquadramento automático segue `coverPosition` para palavras-chave e porcentagens. O gerador respeita `coverCropWidth`, preserva cartazes verticais inteiros e dá margem a imagens horizontais com menos de 470 px de largura.

Para ajustar só o compartilhamento, acrescente um campo opcional ao ensaio em `ensaios/posts/posts.json` e rode o build novamente.

```json
"shareCrop": { "x": 77, "y": 30, "zoom": 1.15 }
```

- `x` e `y` aceitam valores de 0 a 100. Em 0, alinham a imagem à esquerda ou ao topo. Em 50, centralizam. Em 100, alinham à direita ou à base. O ajuste só aparece no eixo em que sobra imagem ou margem.
- `zoom` vai de 1 a 3. Use 1.15 para ampliar 15%. Você pode informar só um dos campos e omitir os demais.
- Remova `shareCrop` para voltar ao automático. A foto na lista, a página de leitura e o RSS mantêm o enquadramento editorial.

Inclua os pares JPEG e WebP de `assets/images/optimized/og-ensaios/` junto com o HTML gerado. Os links usam o JPEG. O build reaproveita pares íntegros e remove versões geradas que saíram de uso. Guarde os originais fora dessa pasta.

## Compartilhamento no fim da página

O gerador inclui a Linha junto à assinatura de cada ensaio publicado. Para um novo projeto, siga o exemplo de `projects/maquina-de-guerra.html`. Inclua `css/compartilhar.css` e `js/compartilhar.js` com `defer` no script. Antes da navegação final, insira um único Postal com os créditos da obra.

```html
<div id="compartilhar" data-postal="Videoclipe · Violent Kink · 2026" hidden></div>
```

O Postal usa o título de `og:title` antes de ` | ` e a capa JPEG de `og:image` com um WebP de mesmo nome, ambos em 1200 × 630 px. O botão compartilha só o endereço público de `rel="canonical"`. Use `#compartilhar` para conferir a posição na prévia. O fragmento fica fora da mensagem.

Execute `npm run build` ao alterar o componente para atualizar as versões dos arquivos nas páginas.

## Publicação e remoção de ensaios

- `slug` deve ser único e conter apenas letras minúsculas sem acentos, números e hífens. `index` e `post` são reservados.
- Ensaios publicados precisam de título, resumo, data válida em `YYYY-MM-DD`, lista de tags e arquivo `<slug>.md` com conteúdo.
- Coloque cada figura em sua própria linha, por exemplo `![Descrição](../assets/images/optimized/cena.jpg "Legenda")`. Use caminhos sem espaços. Se a figura for inválida, a mensagem indica o arquivo e a linha.
- Cada chave em `montages` precisa corresponder ao nome de uma figura no Markdown. Confira a extensão, as dimensões e as descrições dos quadros antes de publicar.
- Imagens de capa devem apontar para arquivos existentes do site, com caminho relativo à pasta `ensaios`. O vídeo opcional deve usar uma URL de vídeo do Vimeo.
- Rascunhos podem ter conteúdo editorial incompleto. Precisam de slug válido e único e `draft: true`.
- Remover uma entrada do JSON, trocar seu slug ou marcar como rascunho remove o HTML antigo gerado no próximo build bem-sucedido. O Markdown original é preservado.
- A limpeza reconhece o comentário de geração nos novos HTML e a estrutura dos ensaios antigos. Preserva `ensaios/index.html`, o redirecionador `ensaios/post.html` e HTML avulso sem identificação de ensaio gerado.

## Comportamento em caso de erro

O gerador valida os dados, lê os arquivos Markdown e prepara as páginas, o feed e os endereços canônicos antes de gravar as saídas. Erros de conteúdo ou de template deixam os arquivos do último build intactos. Em caso de falha de disco ou interrupção durante a gravação, confira as saídas e execute o build novamente.

Os canonical das páginas autoradas são atualizados conforme o endereço configurado, inseridos quando ausentes e deduplicados. Essa atualização não reescreve outros metadados autorados manualmente, como Open Graph e JSON-LD.
