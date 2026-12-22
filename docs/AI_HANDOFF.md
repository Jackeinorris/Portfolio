# AI_HANDOFF.md — portfólio J. V. Dias

## Prioridade do site

Em 11 de dezembro de 2026, João definiu como prioridade principal ter um portfólio profissional fácil de enviar a possíveis empregadores. Quem recebe o link deve conseguir identificar a área de atuação de J. V. Dias, ver os trabalhos mais relevantes, entender o que ele fez em cada projeto e encontrar o contato, inclusive pelo celular.

Os ensaios continuam importantes para apresentar o olhar autoral de João sobre cinema e videogames. A próxima revisão de UX deve priorizar o caminho de quem recebe o portfólio, da home ou de um projeto compartilhado diretamente até o contato.

## Vídeos da home e dos projetos

`js/videos.js` cria os players sob demanda. Nas capas da home, mantenha o ID em `data-vimeo` ou `data-youtube`, o nome em `data-title` e o botão interno. Nos projetos, `data-video` aponta para o ID do diálogo e o endereço público do link determina o vídeo. Para o trailer da home, o link leva aos créditos sem JavaScript e o endereço do Vimeo vem de `data-external`. Cada diálogo tem uma área `data-player` e um link `data-external`. Quando mais de um título usa o mesmo diálogo, defina `data-film` em cada gatilho.

O evento `videoopen` pausa o trecho de estudo de Coelho Vermelho. Preserve os controles das galerias e dos cartazes nos scripts dos projetos. O Museu e os ensaios têm implementações próprias. Confira as mudanças com `npm run check:players` e o [guia de testes](BUILD.md#testes-de-navegador).

## Filmes e navegação em 17 de dezembro de 2026

João aprovou a abertura com cinco cartazes e o percurso interativo em `/projects/aprendi-vivendo`. A página usa `css/filmes.css`, `css/aprendi-vivendo.css` e `js/aprendi-vivendo.js`. A planta é ilustrativa e mostra como João liberava o caminho da câmera e repunha os objetos. A troca de cartazes é manual. Preserve o título “Eu gosto de gente” na lista do primeiro episódio e a frase “Eu gosto de aprender e gosto de ensinar” na arte. O build atualiza os endereços dos arquivos CSS e JS.

João aprovou a composição Sala + Cena a 50% para `/projects/maquina-de-guerra` e `/projects/versao-brasileira`. As páginas usam `css/filmes.css` e `js/filmes.js` em conjunto com os arquivos gerais. A apresentação prioriza a contribuição de João em câmera, arte e pós-produção. Preserve os créditos específicos e a qualidade dos comparativos de cor.

A Rubrica central usa `assets/images/optimized/rubrica.svg` e fica no cabeçalho compartilhado. Edite a marcação em `renderHeader` e siga [as instruções de build](BUILD.md). No desktop, o filete acompanha o mouse e volta à seção ativa ao sair. No celular em pé, Projetos, rubrica e Contato ficam à vista. A segunda linha recolhe ao descer e volta ao subir ou receber foco. Com pouco espaço ou links quebrados em mais linhas, a barra acompanha a página. O Museu mantém os controles próprios em tela cheia.

## Home e Museu da Ilusão em 17 de dezembro de 2026

Na abertura compacta, o título da home apresenta Fotografia, Produção e Arte 3D. O nome de J. V. Dias continua acessível no título e aparece visualmente na rubrica do cabeçalho. O arquivo `assets/images/logo.svg` preserva a marca anterior.

O Museu fica em `/#museu`, entre Projetos selecionados e Outros projetos. João concebeu o mapa, desenhou a interface, desenvolveu a navegação e apresentou o vídeo do taumatrópio. A home usa os arquivos `museu-taumatropio.svg` e `museu-cantoneiras.svg` de `assets/images/optimized/`. O aplicativo abre em `/mapa/`.

O Atlas controla o retorno ao portfólio com opções de compilação. “Voltar ao mapa” fecha a ficha e “Portfólio” leva à seção do Museu na home. Os estilos dessa integração ficam em `scripts/map-portfolio.css`. Versione a entrada, os módulos compilados, as imagens e a contagem da home juntos.

## Portfólio de 12 de dezembro de 2026

A home abre com a sala do trailer de Versão Brasileira. Os quatro projetos selecionados são Máquina de Guerra, Versão Brasileira, Aprendi Vivendo e VR Zen Garden. A seção de experiência e formação fica em `/#perfil` e o contato em `/#contact`.

João prefere o crédito “fotografia”. Preserve as funções específicas de cada trabalho, inclusive a direção de arte em Máquina de Guerra e a assistência de direção em Versão Brasileira.

Em Máquina de Guerra, os objetos de cena levaram uma semana, a gravação ocupou uma diária e o color grading levou três dias. A cronologia de luz indica as horas no set. Já os tempos das dez comparações em `#cor` indicam a posição no clipe.

Os originais em `assets/Comparativos/` ficam só na máquina local. Ao gerar as imagens para a web, preserve duas exceções verificadas no vídeo `MaquinaDeGuerra_color_v1_web.mp4`. No Frame9, o arquivo marcado como `NaoEditado` corresponde ao resultado final e o marcado como `Editado` é o antes. Para o Frame10, o depois veio do quadro 976 do vídeo (contagem a partir de zero, 00:40,707). As cenas aparecem no site na ordem 5, 10, 1, 9, 3, 2, 8, 6, 7, 4.

Ao reordenar os trabalhos, mantenha a mesma sequência na home, no `ItemList` do JSON-LD e nos links Anterior e Próximo de cada projeto. O link Voltar aponta para `/#works` nos destaques e `/#archive` nos demais.

## Histórico da versão publicada em julho

Atualizado em **19 de julho de 2026**.

O portfólio está publicado em [jvdiasfilms.com.br](https://jvdiasfilms.com.br), hospedado como site estático no Cloudflare Workers. A atualização de trabalhos de julho de 2026 está no ar, incluindo as páginas de **Aprendi Vivendo** e **Versão Brasileira**. Não há freeze de atualização ativo.

Em 2026-07-19 foram implementados, commitados, **pushados e deployados** três ciclos de correção derivados da auditoria frontend de 2026-07-18 (`docs/FRONTEND_AUDIT_2026-07-18.md`, relatório da Kimi auditado pelo Claude): galeria de cartazes individuais no Aprendi Vivendo (A1, commit `f5b11bd`), contraste AA + alvos de toque (A2/A3, `463f4e8`) e redirect legado de ensaios + labels de players (A5/A7 parcial, `dbbdc9c`). Em 2026-07-19 o histórico do git foi reescrito para remover trailers "Co-Authored-By" — hashes antigos citados em outros documentos podem estar defasados; **não usar esses trailers em commits novos, nem criar merges** (regras do mantenedor).

Ainda em 2026-07-19, segunda rodada na galeria do Aprendi Vivendo: os recortes do A1 haviam sido feitos em fatias fixas de 480px, mas as emendas reais da composição 2400×864 ficam em x=486/973/1429/1915 (larguras desiguais; o ep3 tem 456px) — os arquivos carregavam fatias dos cartazes vizinhos. Recortados de novo nas emendas reais (`b570853`), com dimensões verdadeiras no HTML e colunas do grid desktop proporcionais (`483fr 481fr 450fr 480fr 482fr`). No mobile o carrossel mostra um cartaz inteiro por tela e **avança sozinho a cada 4s** (`js/main.js`): interação apenas zera o cronômetro — o ciclo nunca para —, só é suspenso fora da viewport, em telas >720px ou com `prefers-reduced-motion`. Altura dos cartazes igualada no mobile via `height: min(143vw, 574px)`. Fechados também A8 (microcopy), A9 (`coverAlt` nos ensaios) e A10 (gatilho dos players documentado) — commits `564be9b`, `b11ee9d`, `250bff0`. **A4 (grão fílmico) foi pulado por decisão do mantenedor** — se algum dia houver sintoma de jank, medir com profiler antes de mexer.

O CSS e o JavaScript têm cache de um dia. Ao alterar esses arquivos, atualize os parâmetros de versão na home e em `projects/aprendi-vivendo.html` quando a mudança afetar essas páginas. O build cuida da versão do CSS nos ensaios.

Antes de começar qualquer trabalho, confira `git status` e `git log --oneline -6`.

## Conteúdo publicado recentemente

- **Aprendi Vivendo** — página da série documental da AMB Digital com Ana Maria Braga. Crédito: assistência geral; cinco diárias, apoio a direção e produção, logística de equipamentos, set, monitor de direção, baterias e organização de mídia.
- **Versão Brasileira** — página do documentário da Farol Filmes. Créditos: assistência de direção, produtor assistente, operador de câmera e fotografia; concepção da identidade visual e trailer 3D.
- Os demais projetos receberam uma apresentação mais consistente: contexto, crédito, função, links e navegação entre trabalhos.
- O visual ganhou uma camada discreta de transição entre páginas, grão fílmico e vinheta no hero. Respeita `prefers-reduced-motion`; em telas pequenas o grão fica estático.
- **Sobre** reúne o retrato, os estudos interativos de cor, enquadramento e arte e a trajetória profissional. A página usa `about.html`, `css/about.css` e `js/about.js`. O botão de download aponta para a cópia pública do currículo em `assets/docs/curriculo-j-v-dias.pdf`.

## Arquitetura

Site estático em pt-BR, sem framework: HTML escrito à mão, CSS e JavaScript vanilla. O build em Node gera a seção de ensaios e os arquivos de SEO.

### Páginas

- Escritas à mão: `index.html`, `about.html`, `404.html`, `projects/*.html` e `teleprompter/*.html`.
- Para atualizar o Museu, siga [Atualizar o Museu](BUILD.md#atualizar-o-museu). A origem em `codex/importacao-portfolio` deriva da versão preservada em `codex/museu-atlas`. Neste computador, use `npm run build:map -- "$HOME/.codex/worktrees/museu-importacao/Mapa"` no PowerShell. O checkout `../Mapa` está em outra versão. O build habitual preserva a edição integrada.
- O catálogo da origem controla as miniaturas e as reproduções de leitura. As imagens dos dois documentos de “Fases e intermitência” vão até 768 px. Huygens, Paris, Stampfer e Horner usam até 960 px na leitura e o original na ampliação. Plateau e Reynaud usam o original. O JPEG é a base e o WebP é oferecido nas reproduções quando menor. Preserve as fontes locais de `/assets/fonts/` e o retorno a `/#museu` também na recuperação da entrada.
- As cinco gravuras douradas dos cartões são ilustrações geradas por IA com a referência visual de João. O Vite importa os WebP transparentes de `src/assets/gravuras/` do Atlas e gera os arquivos com hash em `mapa/assets/`. As imagens históricas em `mapa/media/` continuam nas fichas.
- Cada invenção tem uma transição própria entre cartão e capa do vídeo. Ao trocar uma gravura, confira o alinhamento da íris, dos eixos, das fendas ou dos espelhos na capa 16:9. A lógica está em `src/features/map/transitionInstrument.ts` e os movimentos em `src/styles.css` do Atlas. Uma ficha aberta por link, histórico ou conexão interna vai direto à leitura.
- A primeira direção visual ficou na branch local `codex/museu-mapa` de Mapa, commit `2aac1cd`. A cópia para comparação em `/output/mapa-direcao-1/` só existe neste computador e fica fora do Git e do deploy.
- O build e o deploy habituais usam a versão compilada do mapa que está no Git e dispensam o repositório React.
- Geradas: `ensaios/index.html`, `ensaios/<slug>.html`, `ensaios/feed.xml`, `sitemap.xml` e `robots.txt`.
- Fonte dos ensaios: `ensaios/posts/posts.json` e `ensaios/posts/*.md`. Nunca edite os HTMLs gerados diretamente. O campo opcional `coverAlt` descreve a capa para leitores de tela (índice e post); sem ele o build usa `alt=""` — nunca repita o título no alt.
- A [chamada do último ensaio](BUILD.md#chamada-do-último-ensaio) em `/#perfil` acompanha a lista e o RSS a cada build. Use `homeTeaser` em `posts.json` para completar “No último ensaio, falo de…”. Sem esse campo, entra a pergunta ou o título. Preserve o marcador `data-latest-essay` na home.

`scripts/build-site.mjs` mantém canonicals, sitemap, feed e JSON-LD. Novas páginas de topo precisam ser registradas em `TOP_LEVEL_PAGES`; páginas em `projects/` são descobertas automaticamente.

Header e footer são repetidos nas páginas escritas à mão e também existem como templates no build dos ensaios. Ao alterar navegação, atualize todas as ocorrências e gere o site novamente.

## Comandos

```powershell
npm run build
npm run serve
npm run check:site
npm run preview
npm run optimize-image -- <entrada> <nome-de-saida> [largura-maxima]
npm test
npm run deploy
```

- `npm run build` é obrigatório após qualquer mudança em `ensaios/posts/`; também atualiza canonicals das páginas estáticas.
- `npm run serve` abre a prévia em `http://localhost:3000` e simula URLs sem extensão.
- Os [vídeos do Museu](BUILD.md#vídeos-do-museu) usam trechos do disco na porta 3000 e um R2 temporário na porta 3001. Antes de trocar um MP4, confira o inventário com `npm run check:videos`. A comparação com o R2 de produção requer a opção explícita `--remote` e só faz leitura.
- `npm run check:site` valida o pacote da edição local. `npm run preview` serve esse pacote isolado na porta 3001, com o Worker local. Consulte [a conferência do pacote](BUILD.md#como-conferir-o-pacote) para os critérios de inclusão e a diferença entre a prévia e a publicação.
- Imagens de produção devem ir para `assets/images/optimized/`, normalmente pelo comando `optimize-image`.
- O currículo do Sobre usa a opção B, [Fotogramas](BUILD.md#currículo-fotogramas). O subtítulo é “Câmera, arte e pós-produção”. Preserve o crédito de direção de arte em Máquina de Guerra e a composição dos cinco cartazes de Aprendi Vivendo. A matriz portátil está no acervo privado, fora da árvore servida. O estudo original fica em `output/curriculo/`. O script legado `scripts/build-cv.py` gera a versão anterior.
- Para atualizar o download do Sobre, copie o PDF revisado para `assets/docs/curriculo-j-v-dias.pdf` e rode `npm run build`. O build atualiza a versão do link em `about.html` a partir do conteúdo do PDF. Confira o download local em `/about`.

Não há lint nem CI. `npm test` roda os testes do build, do Worker de vídeos e da trava de deploy. Para mudanças de site, rode `npm run build`, `git diff --check` e faça uma prévia local; depois commit, `git push` e `npm run deploy`.

## Publicação e segurança

- Configuração: `wrangler.jsonc` publica o diretório raiz como assets estáticos no Worker `portfolio`.
- Domínios: `jvdiasfilms.com.br` e `www.jvdiasfilms.com.br`.
- Publique só com `npm run deploy` (`scripts/deploy.mjs`). Ele recusa o deploy se a pasta não for exatamente o `origin/master`: fora do `master`, com mudanças fora de commit, com commits por puxar ou por enviar. Depois roda o build (que não pode deixar nada para commitar), `npm test` e o `wrangler deploy`. `npm run deploy -- --check` faz as verificações sem publicar.
- Nunca rode `wrangler deploy` direto: ele publica a pasta como está, não o commit. Em outubro de 2026 um deploy feito de uma pasta atrasada em relação ao GitHub desfez no ar quatro commits do mapa, inclusive o Worker dos vídeos pelo R2.
- `.assetsignore` define o que não pode chegar à produção. Mantenha alinhado com `.gitignore` para novos arquivos locais. `docs/`, `scripts/`, `tmp/`, `output/`, fontes pesadas e estado do Wrangler devem continuar excluídos.
- `_headers` contém CSP e cache. Se uma página carregar novo iframe ou outro recurso externo, atualize a CSP antes de publicar.
- CSS e JS têm cache de um dia. A página `projects/aprendi-vivendo.html` usa uma query de versão para evitar que visitantes recebam um CSS antigo depois de uma mudança de componente.

## Estilo e acessibilidade

O site tem fundo `#0a0a0a` e texto `#eae6df`. A home, o Sobre e os projetos usam Cormorant Garamond no peso 450 nos títulos. As demais páginas mantêm Fraunces nos títulos. A interface usa Inter. Evite linguagem promocional genérica e mantenha os créditos factuais em pt-BR.

Regras de microcopy (decididas em 2026-07-19): títulos e headings em sentence case (minúscula após dois-pontos); termos de mercado (**Branded content, Lead Artist, Producer, Game VR**) ficam em inglês nos créditos e labels, com o texto corrido em português; sem o prefixo "Case de" em meta descriptions.

Preserve `alt` nas imagens, `aria-current` na navegação de cabeçalho e `prefers-reduced-motion` nos efeitos. O footer não usa `aria-current` e deve permanecer idêntico em todas as páginas.

## Próximos passos possíveis

- [x] Refinar as páginas dos projetos e a página Sobre para quem recebe o link diretamente.
- [x] Integrar o Teleprompter JVDias à home e à página Sobre. A demonstração em `/teleprompter/#demonstracao` usa um roteiro temporário no navegador. O controle pelo celular é um recurso do aplicativo para Windows.
- [x] Primeira revisão visual e de navegação do Museu da Ilusão. Conferir `/mapa/#mapa`, busca, arraste, visão geral e retorno de `/mapa/#mapa/taumatropio`. Em telas estreitas, o minimapa indica a área visível.
- [x] Prévia local da segunda direção. Conferir a leitura das 17 linhas curvas com mouse e toque. O verbo “combinam” destaca os dois caminhos para “Fases e intermitência”.
- [x] Refinar as quatro silhuetas dos cartões do Atlas óptico. O preview atual fica em `/mapa/#mapa`. A cópia anterior às molduras em `/output/mapa-atlas-antes/` é local, fora do Git e do deploy.
- [x] Ajustar a ambientação do Atlas óptico com papel fixo, cantoneiras, sombras e contraste das conexões. A prévia de comparação em `/output/mapa-antes-do-papel/` mantém as quatro silhuetas, sem a nova ambientação. Essa cópia também fica fora do Git e do deploy.
- [x] Prototipar a aproximação com íris só na Lanterna mágica. Para vê-la, abrir o cartão a partir de `/mapa/#mapa`. A ficha por link direto abre sem animação. A cópia anterior em `/output/mapa-antes-da-transicao/` é local e fica fora do Git e do deploy.
- [x] Prototipar a sala de projeção em `/mapa/#mapa/lanterna-magica`. A ficha reúne o atalho do mecanismo e a conexão com Luz e transparências. A fotografia mostra um exemplar de Ernst Plank de cerca de 1890, separado do registro de Huygens em 1659.
- [x] João aprovou o fundo Âmbar + Óptica para as cinco invenções. O estilo compartilhado está em `src/components/ProjectionRoom.css` e os ornamentos em `src/assets/sala/` no Atlas. O comparador do piloto em `/output/ficha-lanterna/fundos/?fundo=ambar-optica#mapa/lanterna-magica` continua disponível só no servidor local. O mapa integrado não leva o seletor.
- [x] O primeiro experimento interativo está em `/mapa/#mapa/duas-imagens-combinadas`, na primeira conexão do Taumatrópio. As duas faces em SVG, o giro e a sobreposição progressiva estão em `src/components/ThaumatropeArt.tsx` e `ThaumatropeBench.tsx` no Atlas. Os cinco níveis são ilustrativos. Preserve a vista “Juntas” sem movimento, a pausa ao abrir Fontes e a gravura de Lutz. O GIF anterior fica no acervo e deixou de ser carregado pela ficha.
- [x] As outras três fichas de mecanismo usam `SequenceBench` e `LanternBench` no Atlas. O link direto `/mapa/#mapa/fases-e-intermitencia` começa no disco. A conexão do Zootrópio abre o tambor na mesma ficha. `/mapa/#mapa/tambor-de-espelhos` começa pelos espelhos. O avanço manual e o giro sincronizado compartilham os 12 quadros da andorinha. Com movimento reduzido, a ficha abre no aparelho escolhido, em pausa. Comparar é opcional. `/mapa/#mapa/luz-e-transparencias` permite trocar três lâminas, acender ou apagar a lanterna e mudar o foco.
- [x] João aprovou a opção Museu para as seis personalidades. O Atlas usa `src/components/PortraitRoom.tsx`, `PortraitRoom.css`, `nogueira.svg` e `damasco.svg`. A ficha de Horner identifica a imagem de Dédalo e Ícaro como ilustração. Plateau e Stampfer têm links recíprocos. Conferir ampliação, créditos, retorno do foco e o botão da invenção em cada ficha. O comparador original em `/output/galeria-plateau/?estudo=museu#mapa/joseph-plateau` é um registro local do piloto anterior à integração, fora do Git e do deploy. O mapa integrado abre em `/mapa/#mapa/christiaan-huygens` sem seletor.
- Na revisão das fichas, conferir as rotas `/mapa/#mapa/lanterna-magica`, `/mapa/#mapa/taumatropio`, `/mapa/#mapa/fenacistoscopio`, `/mapa/#mapa/zootropio` e `/mapa/#mapa/praxinoscopio`. O mecanismo é a primeira conexão de cada peça. A comparação do disco com o tambor deve continuar identificada como curatorial nos dois sentidos.
- [x] João escolheu o Atlas óptico, testou a versão 126 no celular e aprovou a publicação em `/mapa/`. A integração na home fica para a próxima etapa.
- [x] Em 14/12/2026, João aprovou a entrada e a virada de folha do Gabinete de estudos. As quatro fichas estão integradas ao Atlas em `codex/museu-atlas` (D-108) e compiladas no portfólio local. Abrir `/mapa/#mapa/patente-do-zoetrope` para consultar a patente e a dança, ou `/mapa/#mapa/patente-dos-discos` para conferir a distinção entre o pedido de 24 de abril e o início da vigência em 7 de maio de 1833. Os demais capítulos usam desenhos do museu, sem reproduzir as imagens da associação francesa. O comparador em `/output/arquivo-zoetrope/` fica como registro do piloto. Manter as fontes e os créditos em `docs/SOURCES.md` do Atlas. Os 143 testes do Atlas e os 44 do portfólio passaram. Falta validar o toque em aparelho físico e a leitura com leitor de tela. Sem publicação.
- [x] Primeira visita ao Atlas em 14/12/2026, D-109. Em `/mapa/#mapa`, cada categoria abre seu índice. O atalho do rodapé leva à bancada do taumatrópio. A busca permite localizar ou abrir e reconhece “experimentos”, “vídeo” e “livro”. A bibliografia pode ser filtrada pela ficha, pelo capítulo ou pelo nome de uma peça. Na consulta de um capítulo, os documentos principais aparecem primeiro. Foram conferidos 19 tamanhos de janela e passaram 159 testes do Atlas e 44 do portfólio. Prévia local sem publicação.
- [x] Auditoria técnica local do museu em 14/12/2026 e quatro correções prioritárias em 15/12, D-110. O livro e as bancadas têm recuperação de falhas. Links diretos adiam o mapa até a primeira volta. O código das bancadas é carregado sob demanda, as fontes são antecipadas e as teclas de câmera ficam restritas ao mapa. Preservar a virada do caderno, as transições das invenções e as versões atuais das imagens. Passaram 165 testes do Atlas e 44 do portfólio. Relatório inicial em `output/auditoria-atlas-20261214/` e comparação local em `output/otimizacao-atlas-20261215/`. Sem publicação.
- [x] Pinça no mapa em 15/12/2026, D-111. Dois dedos aproximam e afastam o acervo ao redor do ponto entre eles. Um dedo continua o arraste. O zoom nativo fica disponível nas fichas. Passaram 171 testes do Atlas e 44 do portfólio. Os dois contatos foram simulados. Conferir a fluidez e a inversão de direção no celular. Apenas na prévia local.
- [x] Abertura centralizada do mapa em 15/12/2026, D-112. A escala acompanha o espaço disponível. Em sete tamanhos de tela, o navegador mostrou as 19 peças inteiras e centralizadas. Em 384 × 810, “Ampliar” passou de 27% a 84%. A volta da ficha e a alternância com “Ver tudo” preservaram o recorte escolhido. Passaram 177 testes do Atlas e 44 do portfólio. Prévia local sem publicação.
- [x] Dica de rotação do mapa em 15/12/2026, D-113. Em retrato, a primeira visão geral por toque sugere “Para uma visão mais ampla, gire o celular.” A dica sai ao girar ou explorar. Mantivemos o mapa limpo e centralizado. Com toque simulado, a dica coube em uma linha em 320 e 384 px. Passaram 182 testes do Atlas e 44 do portfólio. Apenas na prévia local.
- [x] Controles laterais do mapa em 15/12/2026, D-114. João escolheu a Lateral. No celular em paisagem, Índice, Buscar e Fontes ficam à esquerda e o zoom à direita. Na rotação simulada de 384 × 810 para 747 × 299, o mapa abriu em 41% com as 19 peças visíveis. O print anterior do S24 Ultra mostrava 18%. Passaram 190 testes do Atlas e 44 do portfólio. Prévia local sem publicação.
- [x] Giro do celular e toque nas conexões em 15/12/2026, D-115. O ícone demonstra o giro duas vezes, com alternativa estática para movimento reduzido. Ao soltar o dedo, o mapa identifica a curva ou legenda mais próxima em até 16 px e preserva o toque direto nos cartões. Passaram 204 testes do Atlas e 44 do portfólio. Prévia local sem publicação.
- [x] Navegação do Índice em 15/12/2026, D-116. Na Lateral, “← Índice” retorna à opção consultada. “Como ler o mapa” explica a seta contínua e a linha pontilhada. A grade e a ajuda couberam sem rolagem nos sete tamanhos horizontais testados. Passaram 208 testes do Atlas e 44 do portfólio. Prévia local sem publicação.
- [x] Busca com teclado virtual em 15/12/2026, D-117. A busca acompanha a área visível e permite consultar a lista sem perder a digitação. Em 747 × 299, a lista passou de 141 para 212 px antes do teclado. Conferidas seis alturas de teclado simulado. Passaram 216 testes do Atlas e 44 do portfólio. Prévia local sem publicação.
- [x] Visor de imagens e patente em 15/12/2026, D-118. Pinça e arraste em seis imagens de personalidades, três gravuras e duas páginas da patente. Em 747 × 299, o original passou de 103 para 255 px de altura útil, com os controles ao lado. Huygens e a patente conferidos em dez tamanhos. Passaram 225 testes do Atlas e 44 do portfólio. Prévia local sem publicação.
- [x] João confirmou o funcionamento da prévia D-118 no celular.
- [x] Vídeo e bancadas em 15/12/2026, D-119. As cinco projeções podem ser ampliadas sem perder o ponto de reprodução. As quatro bancadas mostram a cena à esquerda e os comandos à direita em telas baixas. Em 747 × 299, a imagem do vídeo passou de 230 × 130 para 532 × 299 ao ampliar e cada aparelho em Comparar passou de 46 para 121 px de altura. Passaram 227 testes do Atlas e 44 do portfólio. Prévia local sem publicação.
- [ ] Conferir no S24 Ultra a leitura das legendas após os controles sumirem, o retorno à ficha e a operação das bancadas de lado com as barras do navegador abertas.
- [x] Histórico, vídeo e retratos em 15 e 16/12/2026, D-120. A prévia local conserva a ficha ao fechar a ampliação pelo histórico. O vídeo mostra a espera após 600 ms e permite tentar novamente. O retrato de Huygens usa a imagem de 168 KB já carregada e só solicita o original de 4,19 MB ao aproximar com necessidade de mais detalhes. Conferidos Voltar, Avançar, recarregar, falhas HTTP simuladas e o retorno do vídeo. Sem publicação.
- [x] João testou e aprovou D-120. A prévia D-121, de 16/12/2026, pausa a rotação quando a bancada sai da tela, conserva a escolha do aparelho com movimento reduzido e alinha os nomes acessíveis ao texto do mapa, dos retratos e do livro. O giro volta por ação do visitante. Passaram 247 testes do Atlas e 44 do portfólio. Prévia local sem publicação.
- [x] D-122, prévia local de 16/12/2026. Toques sobre legendas redirecionados pelo navegador para cartões vizinhos agora revelam a conexão. O caderno monta primeiro a folha selecionada e prepara as demais após a primeira pintura ou ao folhear. Conferidos 175 alvos por rodada, a altura final em 13 dimensões e a virada nos dois sentidos. Passaram 251 testes do Atlas e 44 do portfólio. Auditoria e medições em `output/auditoria-final-mapa-20261216/` e `output/qa-mapa-v122/`. Sem publicação.
- [x] D-123, prévia local de 17/12/2026. A entrada do Museu oferece saída e recuperação se o módulo principal falhar. Os atalhos de zoom preservam o cartão e o foco volta para Ampliar quando o minimapa desaparece. Emulação com gzip em 360 × 800, primeira pintura de conteúdo de 2,26 s para 1,15 s, com os 19 cartões em cerca de 2,25 s. Verificados 114 enquadramentos, 261 testes do Atlas e 44 do portfólio. Evidências em `output/qa-mapa-v123/`. Sem publicação.
- [x] D-124, prévia local de 17/12/2026. Os itens 5 e 6 preservam a visita nas falhas de script e estilo do caderno e das bancadas, permitem repetir a alta resolução nos retratos e dão foco às áreas de leitura que exigem rolagem. Testes com rede interrompida, recuperação da câmera, retratos e navegação nos quatro documentos em `output/qa-mapa-v124/`. Passaram 272 testes do Museu e 44 do portfólio. Sem publicação.
- [x] D-125, prévia local de 17/12/2026. Avançar recupera a seção do Índice e da patente. A última escolha de ficha prevalece ao sair de Fontes. As 15 divergências entre rótulos e nomes acessíveis foram corrigidas, dois eventos mantêm o nome do cartão no caderno e o Museu ganhou um ícone SVG local. Passaram 278 testes do Museu e 44 do portfólio. Evidências em `output/qa-mapa-v125/`. Sem publicação.
- [x] D-126, aprovada em 17/12/2026. A busca encontra títulos, datas completas e patentes com ou sem pontuação. O zoom lateral mantém o foco nos limites, os resultados usam o texto visível e a Lanterna orienta a troca da lâmina. Textos pequenos ampliados no celular com as mesmas barras. Impeccable e axe na prévia, 288 testes do Museu e 44 do portfólio aprovados. Evidências em `output/qa-mapa-v126/`.
- [x] Conferidas as referências do HTML e dos módulos da v126. Os 17 arquivos usados permanecem em `mapa/assets/`. Os 22 JS e CSS de prévias anteriores estão guardados em `output/arquivo-mapa/antes-v126/assets/` com hashes em `manifesto.json`, fora do Git e da publicação. A versão pública anterior está no commit `52c5e8d`.
- [ ] Complementar a validação com leitor de tela e comandos por voz. A integração à home e a apresentação do projeto no portfólio vêm depois.
- [ ] Retomar a expansão e reavaliar a visita guiada depois da revisão do mapa. A visita está pausada em `codex/museu-visita` (commit local `66403d8` de Mapa). Os links de teste `#visita` abrem o mapa e preservam a peça indicada.
- [x] João aprovou a leitura, a lista e as capas automáticas dos ensaios. O compartilhamento fica no fim da página, com a Linha nos ensaios e o Postal nos projetos. [Como manter o componente](BUILD.md#compartilhamento-no-fim-da-página).
- [ ] Rever as opções de assinatura dos ensaios, preservando o RSS.
- Criar e adicionar um showreel quando houver material finalizado.
- Adicionar screenshots do Teleprompter JVDias quando houver imagens prontas.
- Atualizar currículo e páginas de projeto quando entrarem novos créditos verificáveis.
- Da auditoria frontend (`docs/FRONTEND_AUDIT_2026-07-18.md`) restam apenas as "observações menores" do relatório (header mobile, separador de `<title>`, corpo dos ensaios plano etc.) — todas registradas, nenhuma agendada.
- Decisões registradas da auditoria: **A6 rejeitado** — o esquema `aria-current` (`"page"` página exata / `"true"` seção) é deliberado e correto, não padronizar; a troca da seta `→`→`↗` no CTA da Store em `/teleprompter/` foi **recusada pelo usuário** (link mantém `→`); **A4 pulado** — só medir se houver sintoma real de jank.
