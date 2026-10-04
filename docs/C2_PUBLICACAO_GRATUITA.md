# C2 — Publicação gratuita

## Arquitetura
A fila usa `fila_publicacao_organica` com `project_id` + `workspace_id`, quatro vias e estado aguardando/processando/sucesso/erro.

Tokens Google não são duplicados na fila. O vault central `integration_connections` mantém `access_token_ciphertext` e `refresh_token_ciphertext` cifrados por AES-256-GCM. O campo `created_by` vincula a conexão ao usuário que autorizou a conta e o RBAC do projeto é verificado antes do uso.

## Vias
- `search_seo`: sitemap + Search Console; Indexing API somente quando o payload informa tipo elegível.
- `merchant_shopping`: Merchant API `productInputs.insert`.
- `youtube_video`: YouTube Data API `videos.insert`.
- `maps_local`: Google Business Profile `localPosts.create`, bloqueado sem endereço local.

## Worker
`/api/organic-publication/worker` é protegido por `CRON_SECRET`/ `NINJA_INTEGRATION_CRON_SECRET`, processa até 10 itens por execução, usa backoff exponencial para erros recuperáveis e encerra em erro definitivo após `NINJA_ORGANIC_MAX_ATTEMPTS`.

Nenhum token é logado. Mensagens de erro são truncadas e sanitizadas.

## UI
A aba Publicação gratuita fica dentro de Campanhas e mostra as quatro vias, conexão individual, fila e status observado. O texto obrigatório permanece:

> Publicar é grátis, mas o Google decide quando e onde mostrar. Resultados orgânicos levam tempo.

Não existe promessa de indexação instantânea.
