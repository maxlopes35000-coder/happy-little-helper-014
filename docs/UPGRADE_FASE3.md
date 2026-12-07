# Fase 3 — fontes que já vêm ligadas, sem chave

## O que mudou

O catálogo de integrações ganhou duas fontes que a **plataforma já alcança com a chave dela**, sem você criar nada:

- **Busca web (Exa)** — pesquisa e leitura de página pública.
- **Ninja AI (modelo)** — modelo usado pelos agentes e pela geração de conteúdo.

As duas entraram com `auth: "none"`. Não existe campo de chave, não existe botão "Conectar" que peça credencial.

## Como o status é decidido

Não é marcado como conectado por existir uma variável de ambiente. É feito um teste real:

- Exa: uma busca mínima em `https://api.exa.ai/search`.
- OpenAI: `GET https://api.openai.com/v1/models`.

Regras:

- Sem chave no servidor → `not_connected` com o nome da variável que falta.
- Chave presente e provedor responde 2xx → `connected`.
- Chave presente e provedor recusa (cota, crédito, bloqueio) → `error` com motivo, sem inventar conexão.
- Resultado do teste fica em cache por 60 minutos, para não gastar chamada em cada carregamento de tela.

## Interface

`connectionMethod` agora trata `auth: "none"` como fonte pública:

- rótulo "Fonte automática da plataforma";
- nenhum passo pede cola/token;
- `canAuthorize: false` — não aparece botão de login onde não há login.

## O que isso não resolve

Meta, Google Ads, Google Analytics, Search Console e TikTok continuam exigindo o **app do provedor registrado uma vez**. Isso não é chave por usuário: é o cadastro do aplicativo no painel de cada provedor, feito pelo dono da conta. Depois de registrado, o fluxo `/api/integrations/oauth/start` → `/callback` funciona no clique, sem ninguém digitar chave.

Não há como pular essa etapa: OAuth exige um `client_id` emitido pelo provedor. Meta/Google/TikTok não oferecem registro automático de aplicativo.

## Verificação

- `vitest platform-sources, connection-method, integration-readiness` → 13 passaram.
- `bun run build` → exit 0.
