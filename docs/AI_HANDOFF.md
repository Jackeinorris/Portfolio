# AI_HANDOFF.md — portfólio J. V. Dias

## Prioridade do site

Em 11 de dezembro de 2026, João definiu como prioridade principal ter um portfólio profissional fácil de enviar a possíveis empregadores. Quem recebe o link deve conseguir identificar a área de atuação de J. V. Dias, ver os trabalhos mais relevantes, entender o que ele fez em cada projeto e encontrar o contato, inclusive pelo celular.

Os ensaios continuam importantes para apresentar o olhar autoral de João sobre cinema e videogames. A próxima revisão de UX deve priorizar o caminho de quem recebe o portfólio, da home ou de um projeto compartilhado diretamente até o contato.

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
- `scripts/build-cv.py` gera o currículo audiovisual em PDF. O arquivo de saída padrão fica em `output/pdf/`, que é propositalmente ignorado pelo Git e pelo deploy.

## Arquitetura

Site estático em pt-BR, sem framework: HTML escrito à mão, CSS e JavaScript vanilla. O build em Node gera a seção de ensaios e os arquivos de SEO.

### Páginas

- Escritas à mão: `index.html`, `about.html`, `404.html`, `projects/*.html` e `teleprompter/*.html`.
- Para atualizar o mapa, confira as mídias de `mapa/media/` e rode `npm run build:map -- ../Mapa` com as dependências dos dois projetos instaladas. O comando lê o projeto React de origem, gera os pares de miniaturas em `assets/images/optimized/` e recompila a entrada do portfólio. Os painéis continuam usando as mídias originais. Confira os arquivos com hash em `mapa/assets/` e remova apenas os antigos que ficaram sem referência. Copiar o `dist` diretamente substituiria essa integração.
- O build e o deploy habituais usam a versão compilada do mapa que está no Git e dispensam o repositório React.
- Geradas: `ensaios/index.html`, `ensaios/<slug>.html`, `ensaios/feed.xml`, `sitemap.xml` e `robots.txt`.
- Fonte dos ensaios: `ensaios/posts/posts.json` e `ensaios/posts/*.md`. Nunca edite os HTMLs gerados diretamente. O campo opcional `coverAlt` descreve a capa para leitores de tela (índice e post); sem ele o build usa `alt=""` — nunca repita o título no alt.
- A cada publicação, atualize também a chamada em `index.html`, na seção `#perfil`. Complete “No último ensaio, falo de…” com o tema em poucas palavras e confira se o link leva ao primeiro ensaio de `/ensaios/`.

`scripts/build-site.mjs` mantém canonicals, sitemap, feed e JSON-LD. Novas páginas de topo precisam ser registradas em `TOP_LEVEL_PAGES`; páginas em `projects/` são descobertas automaticamente.

Header e footer são repetidos nas páginas escritas à mão e também existem como templates no build dos ensaios. Ao alterar navegação, atualize todas as ocorrências e gere o site novamente.

## Comandos

```powershell
npm run build
npm run serve
npm run optimize-image -- <entrada> <nome-de-saida> [largura-maxima]
npm test
npm run deploy
```

- `npm run build` é obrigatório após qualquer mudança em `ensaios/posts/`; também atualiza canonicals das páginas estáticas.
- `npm run serve` abre a prévia em `http://localhost:3000` e simula URLs sem extensão.
- Imagens de produção devem ir para `assets/images/optimized/`, normalmente pelo comando `optimize-image`.
- O currículo pode ser gerado com `python scripts/build-cv.py`. Ele requer Python com `reportlab` e fontes padrão do Windows; o PDF fica fora do versionamento em `output/`. Neste computador, o comando `python` não está no `PATH`; use um Python instalado/configurado ou o runtime fornecido pelo ambiente Codex.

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
- [ ] Dedicar uma etapa própria à revisão de interface e experiência do Museu da Ilusão antes de destacá-lo no portfólio. Trabalhar no projeto de origem do mapa e verificar a navegação e a leitura em telas pequenas.
- [ ] **Revamp dos ensaios, para depois da revisão do portfólio.** Rever a leitura longa, as figuras e legendas no celular, as referências, a descoberta de textos no arquivo, a navegação entre ensaios, o compartilhamento e as opções de assinatura. Manter os ensaios fáceis de encontrar na navegação.
- Criar e adicionar um showreel quando houver material finalizado.
- Adicionar screenshots do Teleprompter JVDias quando houver imagens prontas.
- Atualizar currículo e páginas de projeto quando entrarem novos créditos verificáveis.
- Da auditoria frontend (`docs/FRONTEND_AUDIT_2026-07-18.md`) restam apenas as "observações menores" do relatório (header mobile, separador de `<title>`, corpo dos ensaios plano etc.) — todas registradas, nenhuma agendada.
- Decisões registradas da auditoria: **A6 rejeitado** — o esquema `aria-current` (`"page"` página exata / `"true"` seção) é deliberado e correto, não padronizar; a troca da seta `→`→`↗` no CTA da Store em `/teleprompter/` foi **recusada pelo usuário** (link mantém `→`); **A4 pulado** — só medir se houver sintoma real de jank.
