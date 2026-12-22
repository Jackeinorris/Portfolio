# Teleprompter JVDias

**O Teleprompter JVDias está disponível gratuitamente na [Microsoft Store](https://apps.microsoft.com/detail/9PMJD1Q6Z6L0) para Windows.** O celular funciona como controle remoto pelo navegador, sem instalar outro aplicativo.

João criou o teleprompter para gravar um vídeo-ensaio sozinho. No primeiro teste, precisou voltar algumas linhas sem sair da frente da câmera. Essa necessidade levou ao [controle pelo celular](https://jvdiasfilms.com.br/teleprompter/#controle-pelo-celular).

## O que o visitante encontra

| Destino | Função |
| --- | --- |
| [Home](https://jvdiasfilms.com.br/#product) | “Testar a leitura” abre a demonstração. “Baixar na Microsoft Store” abre a ficha do aplicativo. |
| [Página do produto](https://jvdiasfilms.com.br/teleprompter/) | Reúne a história do projeto, a demonstração, as instruções de uso e os links de instalação e privacidade. |
| [Demonstração](https://jvdiasfilms.com.br/teleprompter/#demonstracao) | Permite experimentar a leitura no navegador com um texto temporário. |
| [Política de privacidade](https://jvdiasfilms.com.br/teleprompter/privacy) | Detalha o tratamento dos dados pelo aplicativo e informa o contato [joaodias@jvdias.com](mailto:joaodias@jvdias.com). |

## Aplicativo para Windows

- **Leitura.** Escreva ou cole o roteiro no editor, ou abra um arquivo `.txt` ou `.md`. Selecione **Iniciar Teleprompter**. A barra de espaço inicia ou pausa a rolagem. Ajuste a velocidade e o tamanho das letras durante a leitura.
- **Tela.** Use **Espelhar** para ler o reflexo no vidro e **Inverter** para virar a imagem na vertical. A [ficha da Store](https://apps.microsoft.com/detail/9PMJD1Q6Z6L0) também descreve tela cheia, ajuste de contraste e edição durante a rolagem sem perder a posição.
- **Controle remoto.** Conecte o computador e o celular à mesma rede Wi-Fi. No aplicativo, selecione **Controle no celular**. Escaneie o QR Code ou abra o endereço indicado no navegador do celular e digite o PIN. É possível pausar, retomar, ajustar a velocidade e avançar ou voltar no roteiro.
- **Conexão.** A leitura funciona offline. O controle remoto precisa da rede local e funciona mesmo sem acesso à internet.

Segundo a [política do aplicativo](https://jvdiasfilms.com.br/teleprompter/privacy), o app funciona sem conta, anúncios ou serviços de análise de uso. Ele não coleta dados pessoais. Os roteiros, as preferências e as cópias automáticas ficam no computador. Os comandos circulam na rede local. O usuário decide se compartilha registros de erro com o suporte.

## Demonstração no navegador

A [demonstração](../teleprompter/index.html) usa [JavaScript](../js/teleprompter.js) para rolar o roteiro de exemplo ou um texto de até 3.000 caracteres, só na aba atual. O visitante pode iniciar, pausar, voltar ao início, ajustar a velocidade de 0,5× a 2×, espelhar a leitura e restaurar o exemplo. A rolagem pausa quando a aba fica oculta ou a demonstração sai da área visível.

**Editar texto** pausa a demonstração e **Usar texto** reinicia a leitura. O limite de caracteres vale apenas para a prévia. Reserve as instruções de pareamento, abertura de arquivos e edição durante a rolagem para o aplicativo instalado.

## Manutenção

1. Se a distribuição mudar, confira o identificador `9PMJD1Q6Z6L0` na [home](../index.html) e na [página do produto](../teleprompter/index.html). Os três botões de download e os campos `downloadUrl` e `installUrl` de `SoftwareApplication` devem apontar para a mesma ficha. Confira também `operatingSystem` e o preço em `offers`. Use apenas canais de distribuição confirmados.
2. Se houver mudanças no tratamento de dados, revise a [política publicada](../teleprompter/privacy.html), a resposta sobre roteiros nas perguntas frequentes e a descrição da Store. As declarações da política valem para o aplicativo.
3. Siga o [guia de build e validação](BUILD.md). Teste a leitura e o espelhamento na prévia e abra a ficha da Microsoft Store manualmente. A verificação de referências do pacote cobre os links internos.
4. Quando houver capturas reais do aplicativo, identifique quais recursos vêm do Windows e quais podem ser experimentados na página.

## Histórico da publicação

Em 7 de julho de 2026, o registro da primeira submissão indicava certificação em andamento. O ajuste do `DisplayName` do MSIX para o nome reservado `Teleprompter JVDias` permitiu validar o envio. A submissão incluiu a justificativa da permissão `runFullTrust` no Partner Center. A política pública informa atualização em 8 de julho de 2026. A ficha da Store e a política já estão acessíveis pelos links acima.

O texto da submissão, as propostas de chamada e as referências originais podem ser consultados com `git show dfd62b7:docs/TELEPROMPTER_PRODUCT_BRIEF.md`. A chamada “Em breve” daquela versão perdeu a validade com a publicação do aplicativo.
