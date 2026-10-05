# C12 — Infraestrutura e Performance de Backend

## Escopo
Módulos 048, 049, 050, 051, 105, 115, 116, 117, 118, 119, 120, 134, 135 e 136.

## Implementação real
- API / 048: endpoints NINJA V1 documentados em API.md, registrados em ninja_api_endpoint_registry e mantidos em ninja-api-route-map.ts.
- Webhooks / 049: POST /api/webhooks/:provider exige event-id + HMAC-SHA256 e persiste eventos em ninja_webhook_events. Entregas aceitas entram na fila central. Webhooks de pagamento continuam usando a validação nativa específica do provider.
- Ninja Infra / Host / 050–051: arquitetura permanece compatível com domínio/subdomínio, SSL e CDN do host final; nenhum domínio fictício ou certificado inventado é marcado como ativo.
- Integration Center / 105: integrações continuam passando pelo registro central existente (integrations, integration_connections, OAUTH_PROVIDERS). Não foi criado um registro paralelo de providers.
- Duplicate Prevention / 115: ninja_action_idempotency fornece chave por projeto + ação, hash do request, lease e replay. A criação de campanha externa agora exige Idempotency-Key.
- Rate Limit / Backoff / 116: ninja_provider_rate_limits é persistente e atômico por provider; ninja_job_queue usa retry exponencial limitado.
- Sistema de Filas / 117: ninja_job_queue + ninja_job_attempts + claim_ninja_job() usam FOR UPDATE SKIP LOCKED, tentativas, dead-letter lógico e backoff.
- Cron / 118: pg_cron habilitado e job ninja-c12-operational-cleanup registrado a cada hora. O worker Vercel /api/cron/infrastructure também foi agendado a cada 15 minutos.
- Retention / Cleanup / 119–120: políticas configuráveis em ninja_retention_policies; execução em run_ninja_operational_cleanup(); cada execução é registrada em ninja_cleanup_runs.
- Cache / 134: `ninja_cache` persistente + serviço de cache com TTL; Offer Mining usa cache observado de 5 minutos sem inventar métricas.
- Paginação / 135: NINJA API mantém limites por request e as novas consultas densas devem usar limite/paginação; não foi declarado que toda tela existente está 100% paginada sem evidência de runtime.
- Indexes / 136: índices de projeto/status/data foram adicionados às consultas de maior frequência observadas, incluindo campaigns, orders, tracking_events, daily_metrics, integration_connections e fila orgânica.

## Gates
- 🟢 Schema central de idempotência, fila, rate limit, retenção, cleanup, webhook inbox e registry.
- 🟢 Retry exponencial + limite por provider.
- 🟢 Cleanup auditável e cron registrado.
- 🟢 Índices centrais adicionados.
- 🟡 Paginação completa de todas as telas existentes ainda requer auditoria/execução por tela.
- 🟡 Webhook profundo por provider depende dos handlers nativos de cada provider; o endpoint genérico exige assinatura HMAC real.
- 🟡 Domínio final/SSL/CDN continuam dependentes do domínio de produção escolhido.
- 🟡 E2E físico e carga de produção ficam para o gate final.

## Regra de evidência
Não marcar C12 como 100% apenas pela existência de código. CI/build, runtime, provider E2E e validação física permanecem gates separados.
