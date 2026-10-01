# NINJA PROMAX — B3 Central de Integrações — Checkpoint

Data: 2026-10-01

## Ponto exato
B3 foi iniciada sobre o registry central de integrações e avançou para a primeira camada operacional server-side.

## Implementado
- `src/config/integrations.ts`: registry único de providers, categoria, autenticação, capacidades, requisitos e estado.
- `src/routes/integrations.tsx`: Central de Integrações passou a consumir readiness real por API, exibir última verificação, erro seguro e ação de nova verificação.
- `src/services/integration-readiness.server.ts`: agregador server-side de readiness.
  - Reutiliza probes reais de Meta Ads, Google Ads e TikTok Ads.
  - Reutiliza readiness dos adapters Stripe e Mercado Pago.
  - Providers sem probe não são promovidos para CONECTADO.
  - Razões de erro são sanitizadas para não expor tokens/segredos.
- `src/routes/api/integrations/readiness.ts`: endpoint GET observado para a Central.
- `src/services/integration-readiness.server.test.ts`: cobertura inicial de fail-closed, catálogo e proteção de credenciais.

## Evidência
- Commits:
  - `6c741c75c8046192f87ceb28d610078cfa54ffe0` — registry B3.1
  - `6dfd7247ced84fef51bd5b37860f6fd99f8f4e0b` — Central B3.1
  - `6e26db6f53fe83be11dc5a8902e93070dd0cf9cc` — readiness aggregator B3.2
  - `374a8697e38fe1d0ddb541f6f42509f427c42c93` — API readiness B3.2
  - `4f77a3bc12b35372b78e4d7e473945f4e90cb666` — testes B3.2
  - `8b95b09e95cb3da8cbe82e22ee9353edef1af41b` — UI ligada ao readiness

## Status real
- Registry: 🟢
- Central navegável: 🟢 em código
- Readiness server-side: 🟢 implementado em código
- Ads Meta/Google/TikTok: 🟢 probe reutilizado; conexão externa real depende de credenciais/resposta
- Stripe/Mercado Pago: 🟢 probe reutilizado; conexão externa real depende de credenciais/resposta
- Analytics/SEO (GA/Search Console): 🟡 catálogo sem OAuth/probe operacional
- Shopify/WooCommerce/Hotmart/Kiwify: 🟡 catálogo/credenciais parciais; verificação externa ainda não completa
- Microsoft Ads: 🟡 EM BREVE
- OAuth lifecycle/scopes/refresh: 🟡 ainda não implementado como camada central
- Sync agendado: 🟡
- Logs/auditoria de integração: 🟡
- Webhooks por provider: 🟡; infraestrutura parcial já existe para pagamentos
- CI/build/deploy: 🟡; não declarar verde sem evidência atual

## Regra de verdade
Nunca marcar CONECTADO somente porque existe arquivo, rota, variável de ambiente ou credencial presente. CONECTADO exige probe externo bem-sucedido. CONFIGURADO significa somente configuração/credencial detectada sem validação suficiente.

## Próximo passo exato
1. Criar contrato central de contas/conexões e escopos sem guardar segredos no cliente.
2. Implementar lifecycle OAuth para os providers que realmente suportam OAuth, com callback/state/PKCE quando aplicável e armazenamento seguro server-side.
3. Criar log de integração por projeto/provider com eventos de conexão, refresh, sync, erro e desconexão, sem segredos.
4. Criar camada de sincronização e última atualização por provider.
5. Depois conectar GA/Search Console e os demais providers ao mesmo contrato.
6. Só fechar B3 🟢 quando os providers previstos tiverem fluxo operacional real ou estado EM BREVE honestamente documentado, testes e evidência de execução.

## B3.3 — motor central de contas/OAuth/scopes
- `0016_ninja_integration_accounts.sql`: persistência de conexões e estados OAuth.
- `integration-accounts.server.ts`: contrato central, autorização por papel, state hash/expiração, scopes, troca server-side e AES-256-GCM.
- Rotas `/api/integrations/oauth/start`, `/api/integrations/oauth/callback` e `/api/integrations/connections`.
- Providers preparados: Meta Ads, Google Ads, Google Analytics, Search Console e TikTok.
- Nenhum token real foi adicionado ao repositório.
- Conexão externa continua não verificada até execução real com credenciais e resposta do provider.

### Evidência de implementação
- Teste: `src/services/integration-accounts.server.test.ts`.
- Configuração documentada em `.env.example`.
- Tokens nunca são retornados pelos endpoints de conexão.

### Próximo checkpoint
B3.4 — refresh/expiração: refresh server-side, rotação segura de refresh token, marcação EXPIRED/ERROR, backoff e readiness atualizado.

## B3.4/B3.5/B3.6 — implementação fechada
- Refresh server-side + rotação segura + backoff/retry budget.
- Cron Vercel `*/15 * * * *` para refresh devido.
- Auditoria persistida em `integration_audit_logs`.
- Saúde de sync/refresh persistida em `integration_connections`.
- Readiness agora consegue expor estado de sincronização, último sync e scopes sem tokens.
- Próximo checkpoint: gate técnico + integração visual + probes externos reais.


## B3.7 — Central por projeto + saúde + auditoria
- Readiness agora recebe projectId e o endpoint exige sessão + membership do projeto.
- Conexões persistidas são filtradas por projeto e apenas a versão mais recente por provider é aplicada ao estado da Central.
- UI mostra CONECTADO/CONFIGURADO/NÃO CONECTADO/ERRO/EM BREVE, sincronização, último sync, escopos e auditoria recente.
- OAuth pode entregar a URL oficial em modo JSON para o frontend autenticado iniciar o fluxo sem transportar client secret.
- Regra de verdade permanece ativa: implementação não é conexão externa.


## B3.8 — Google Analytics + Search Console
- Implementados adapters server-only para GA4 Data API e Search Console Search Analytics API.
- Ambos usam `getStoredAccessToken`, portanto passam pelo vault/refresh/permissionamento central.
- Endpoint autenticado: `POST /api/integrations/google/sync`.
- GA4 exige Property ID; Search Console exige URL exata da propriedade verificada.
- Somente leitura nesta etapa; resultados são marcados como `OBSERVADO`.
- Sync bem-sucedido/falho alimenta a saúde e auditoria B3.
