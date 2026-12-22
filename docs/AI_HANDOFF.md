# Guia de continuidade do portfólio de J. V. Dias

Quem recebe um link da [home](https://jvdiasfilms.com.br/) ou de um projeto deve entender o que João fez, ver exemplos do trabalho e encontrar o contato no celular ou no computador. A prioridade é o portfólio para oportunidades profissionais em audiovisual. Os ensaios mostram o olhar autoral sobre cinema e videogames.

## Como retomar o trabalho

1. Confira `git status --short --branch` e `git log --oneline -6`. Preserve edições locais de outras tarefas. Use o [guia de build](BUILD.md) para os procedimentos completos.
2. Em uma cópia limpa, use Git, Node 24 e `npm ci`. Para os testes de navegador, instale um navegador da família Chromium se necessário. `CHROME_PATH` permite indicar o executável.
3. Após editar o site, rode `npm run build` e revise as fontes e as saídas geradas com `git status --short`, `git diff` e `git diff --check`. Uma segunda geração sem mudanças deve gravar zero arquivos de texto e remover zero páginas.
4. Valide com `npm test`, `npm run check:site` e `npm run check:browser`. Este último executa navegação, players, comparador e estabilidade das aberturas, em sessões sem janela. A reprodução externa é simulada nos testes dos players.
5. Para revisão visual, use a prévia e aguarde a aprovação de João antes de publicar. Mantenha o histórico linear, sem commits de merge ou trailers `Co-Authored-By`.

| Preciso conferir | Comando e resultado |
| --- | --- |
| Edição rápida ou comparadores locais | `npm run serve` disponibiliza a pasta de trabalho, inclusive `output/`, em [localhost:3000](http://localhost:3000/). |
| Conteúdo que entraria no pacote local | `npm run check:site` gera as páginas, monta o pacote e verifica referências. O manifesto fica em `output/publicacao/local.json`. |
| Comportamento do pacote com Worker, cabeçalhos e R2 temporário | `npm run preview` abre [localhost:3001](http://localhost:3001/). Reinicie após editar. Para testar o YouTube em Versão Brasileira, use esse nome de host. A reprodução já falhou em `127.0.0.1`. |

O [GitHub Actions](../.github/workflows/navegacao.yml) valida envios a `master` e `codex/testes-navegacao`, pull requests para `master` e execuções manuais. Roda os testes Node, verifica o pacote e a árvore limpa após a geração e executa os quatro roteiros no Chrome. Esse fluxo tem acesso de leitura e não publica.

## Publicação

**Publique somente com `npm run deploy`.** Siga o [fluxo de publicação](BUILD.md#fluxo-de-publicação). Após aprovação, inclua no commit as fontes e as saídas revisadas e envie a atualização a `origin/master`. A publicação exige `master` limpa e no mesmo commit do remoto. `npm run deploy -- --check` executa as verificações sem publicar.

O [script de publicação](../scripts/deploy.mjs) consulta o remoto, gera o site, recusa diferenças, executa `npm test`, valida o pacote do commit e reconfere o Git antes do envio. Os testes de navegador rodam separadamente. Nunca execute `wrangler deploy` diretamente.

- [package-site.mjs](../scripts/package-site.mjs) seleciona os arquivos públicos e aplica as exclusões de `.assetsignore`. A prévia usa a edição em disco. A publicação extrai o commit verificado para uma pasta temporária com os ativos em `dist/` e o Worker e `wrangler.jsonc` ao lado. O manifesto em `output/publicacao/` comprova a preparação do pacote. Confirme o envio pelo resultado do comando e pelas páginas afetadas em produção.
- Para uma nova rota ou extensão, confira a seleção do pacote, os testes e a política de conteúdo em `_headers`. Mantenha originais de trabalho e estudos locais fora do Git e da publicação. Documentos em `docs/` ficam fora do site, mas são públicos no repositório.

## Onde editar

O portfólio usa HTML, CSS e JavaScript escritos à mão. O [gerador Node](../scripts/build-site.mjs) mantém blocos comuns, páginas de ensaios e arquivos de SEO. O Museu usa uma compilação independente.

- **Páginas.** Edite `index.html`, `about.html`, `404.html`, `projects/*.html` e `teleprompter/*.html`. Cadastre novas páginas de topo em `TOP_LEVEL_PAGES`. O gerador descobre os projetos, mantém os links canônicos e atualiza as versões de CSS, JS, rubrica e currículo pelo conteúdo. Revise os metadados sociais e o JSON-LD das páginas manuais.
- **Navegação.** Edite o cabeçalho em `renderHeader` e o rodapé em `renderFooter` e gere o site. Preserve a rubrica central, o destaque ao passar o mouse, o acesso por teclado e a barra retrátil no celular. O gerador usa `aria-current="page"` para a página exata e `"true"` para a seção. Na home, `js/navigation.js` usa `"location"` conforme a rolagem.
- **Contato.** A barra e os atalhos no corpo levam ao mesmo `#contact` local, inclusive sem JavaScript. A home reúne três trabalhos e cada projeto tem uma cena própria. As demais páginas usam um rodapé compacto, sem repetir o retrato do Sobre. Edite as cenas e ações em `scripts/contact.mjs` e os recortes em `css/contato.css`. O Museu mantém sua navegação própria.
- **Ensaios.** Edite `ensaios/posts/posts.json` e o Markdown correspondente. Rode `npm run build` para gerar lista, páginas, capas, RSS, sitemap, robots e a chamada em `/#perfil`. Preserve `data-latest-essay`. Use `draft: true` para rascunhos. A data futura não agenda o texto. Consulte [a chamada da home](BUILD.md#chamada-do-último-ensaio), [as figuras](BUILD.md#leitura-dos-ensaios) e [o ajuste opcional das capas](BUILD.md#capas-de-compartilhamento-dos-ensaios). Preserve o redirecionador legado `ensaios/post.html`.
- **Mídia.** Para novas fotos, use `npm run optimize-image -- <entrada> <nome> [largura]` e confira o par JPEG e WebP em `assets/images/optimized/`. Preserve textos alternativos, foco visível, ampliação e `prefers-reduced-motion`. O [compartilhamento ao final da página](BUILD.md#compartilhamento-no-fim-da-página) envia só a URL canônica.
- **Vídeos.** [videos.js](../js/videos.js) cria players sob demanda. Nas capas da home, mantenha `data-vimeo` ou `data-youtube`, `data-title` e o botão. Nos projetos, o link público identifica o vídeo e `data-video` aponta para o diálogo com `data-player` e `data-external`. Use `data-film` ao alternar títulos. Na home, o trailer aponta para os créditos e o endereço do Vimeo vem de `data-external`. O evento `videoopen` pausa o trecho de Coelho Vermelho. O Museu e os ensaios têm players próprios.

## Museu da Ilusão

A integração está concluída. A seção `/#museu` fica entre os projetos selecionados e o arquivo. João concebeu o mapa, desenhou a interface, desenvolveu a navegação e apresentou o vídeo do taumatrópio. O Atlas abre em `/mapa/` com controles próprios em tela cheia. “Voltar ao mapa” fecha a ficha e “Portfólio” retorna a `/#museu`.

- O build normal, a prévia, a integração contínua e a publicação usam `mapa/` versionado. Para [atualizar o Museu](BUILD.md#atualizar-o-museu), use uma cópia confiável do Atlas privado com `scripts/portfolio.mjs` versão 1. A branch de integração é `codex/importacao-portfolio`. A versão anterior foi preservada em `codex/museu-atlas`.
- Após validar a origem, rode `npm run build:map -- <pasta-do-Atlas>` no portfólio. O caminho explícito evita importar outra edição em `../Mapa`. O importador executa código da origem. Preserve `scripts/map-portfolio.css`, as fontes locais e `data-museum-count`. Confira entrada, módulos, imagens, metadados e contagem da home juntos. Repita a importação e espere zero alterações.
- Confira a abertura centralizada, o zoom por pinça, os controles laterais em paisagem, Índice, busca e retorno do foco. Teste tanto a transição pelo cartão quanto a abertura direta em `/mapa/#mapa/taumatropio`. Preserve o zoom nativo nas fichas, os créditos das imagens históricas e a distinção entre gravuras ilustrativas e documentos.
- Só `/mapa/media/videos/*` passa primeiro pelo Worker. Ele lê o bucket `mapa-videos` por intervalos e pode recorrer à cópia estática se a leitura falhar antes do envio. Ao trocar um vídeo, confira `worker/video-files.mjs` e rode `npm run check:videos`. A atualização do R2 é separada da publicação. Veja [como comparar as cópias](BUILD.md#vídeos-do-museu).

## Decisões a preservar

- Escreva em português brasileiro, com frases diretas e créditos verificáveis. Evite travessões e contrastes do tipo “não é X, é Y”. Use títulos em caixa de frase. Preserve termos profissionais em inglês quando fizerem parte dos créditos. Use “Fotografia” para a função de João.
- **Home.** A sala do trailer de Versão Brasileira abre a página. Mantenha o nome de J. V. Dias acessível no título e a rubrica visível no cabeçalho. Ao reordenar projetos, confira as seções `/#works` e `/#archive`, o `ItemList` e os links Anterior e Próximo. O link Projetos da barra leva a `/#works`.
- Preserve as fontes locais, a composição Sala + Cena a 50% em Máquina de Guerra e Versão Brasileira e o aviso antes de revelar o corte no espelho em Coelho Vermelho. Meça o efeito do grão antes de alterar a textura por razões de desempenho.
- **Sobre.** Concentre o currículo em `/about`. O [modelo Fotogramas](BUILD.md#currículo-fotogramas) usa “Câmera, arte e pós-produção” e os cinco cartazes de Aprendi Vivendo. Só o PDF aprovado entra em `assets/docs/curriculo-j-v-dias.pdf`. A matriz é privada. `scripts/build-cv.py` gera a versão anterior.
- **Máquina de Guerra.** Preserve direção de arte, objetos de cena, operação da FX3 com ZEISS Cine 50 mm e pós-produção. Objetos, gravação e cor levaram uma semana, uma diária e três dias, respectivamente. As horas da luz indicam tempo de set. Os tempos em `#cor` indicam posição no clipe.
- **Comparativos de cor.** Preserve a qualidade. Nos originais locais de `assets/Comparativos/`, os rótulos de antes e depois do Frame9 estão invertidos. Para o Frame10, o resultado veio do quadro 976 de `MaquinaDeGuerra_color_v1_web.mp4`, contando a partir de zero. A ordem das cenas é 5, 10, 1, 9, 3, 2, 8, 6, 7, 4.
- **Versão Brasileira.** No documentário, João cuidou da fotografia, operou a Sony a6400 e trabalhou na assistência de direção e produção. Para o trailer, criou a sala 3D que também abre a home.
- **Aprendi Vivendo.** A planta do percurso é ilustrativa e a troca de cartazes é manual. Preserve “Eu gosto de gente” na lista e “Eu gosto de aprender e gosto de ensinar” na arte.
- **[Teleprompter JVDias](TELEPROMPTER_PRODUCT_BRIEF.md).** A demonstração usa um roteiro temporário no navegador. O aplicativo gratuito para Windows oferece controle pelo celular. Preserve a seta → no link da Microsoft Store.

## Validação adiada

A etapa 6 de acessibilidade no S24 Ultra está em pausa, sem data. A aprovação visual e os testes automatizados não substituem a sessão no aparelho. Ao retomar, teste o TalkBack pelo Índice e pela busca, os comandos por voz, as legendas e as bancadas em paisagem, além de “Toque na água” em VR Zen Garden. Registre navegador, orientação, resultado e passos para reproduzir falhas.

A visita guiada do Museu também segue pausada. O protótipo ficou na branch local `codex/museu-visita` do Atlas. Antes de retomá-la, observe como novos visitantes exploram o mapa.

## Histórico

Para consultar os estudos anteriores, incluindo as decisões visuais do Atlas e os ajustes de julho, use `git show dfd62b7:docs/AI_HANDOFF.md`. Os procedimentos de publicação daquela edição foram substituídos pelo [guia de build](BUILD.md).
