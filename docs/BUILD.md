# Build e validação editorial

Execute `npm run build` depois de editar os metadados ou o Markdown dos ensaios.
Execute `npm test` para verificar o gerador com casos isolados em pastas temporárias.
Os testes não alteram as páginas do portfólio e não exigem novas dependências.
O `lastBuildDate` do feed é a data do ensaio mais recente, não o horário do build: rodar o build sem mudar conteúdo não altera nenhum arquivo. O `npm run deploy` depende disso para recusar publicação de um build que não foi commitado.

## Navegação do portfólio

Edite a barra em `renderHeader`, em `scripts/build-site.mjs`. O comando `npm run build` atualiza o bloco `<header class="site-header">` das páginas do portfólio, inclusive a página 404, e gera a mesma barra nos ensaios. A página do mapa mantém a navegação própria em tela cheia.

Rode o build também depois de editar o CSS, a rubrica ou o JavaScript da navegação para atualizar as versões dos arquivos nos links.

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
- Ensaios publicados precisam de título, resumo, data válida em `YYYY-MM-DD`, lista de tags e arquivo `<slug>.md`.
- Imagens de capa devem apontar para arquivos existentes do site, com caminho relativo à pasta `ensaios`. O vídeo opcional deve usar uma URL de vídeo do Vimeo.
- Rascunhos podem ter conteúdo editorial incompleto; precisam de slug válido e único e `draft: true`.
- Remover uma entrada do JSON, trocar seu slug ou marcar como rascunho remove o HTML antigo gerado no próximo build bem-sucedido. O Markdown original é preservado.
- A limpeza reconhece o comentário de geração nos novos HTML e a estrutura dos ensaios antigos. Preserva `ensaios/index.html`, o redirecionador `ensaios/post.html` e HTML avulso sem identificação de ensaio gerado.

## Comportamento em caso de erro

O gerador valida os dados, lê os Markdown e prepara todas as páginas, feeds e canonical antes de gravar as saídas. Erros de conteúdo ou de template deixam os arquivos do último build intactos. Isso não é uma transação de sistema de arquivos: falhas de disco ou interrupções durante a gravação ainda podem exigir executar o build novamente.

Os canonical das páginas autoradas são atualizados conforme o endereço configurado, inseridos quando ausentes e deduplicados. Essa atualização não reescreve outros metadados autorados manualmente, como Open Graph e JSON-LD.
