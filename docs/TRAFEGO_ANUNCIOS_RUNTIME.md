# NINJA PROMAX — Tráfego e Anúncio

## Runtime entregue

- Meta Ads: criação de campanha em modo PAUSED, leitura de insights e pausa/alteração de orçamento.
- Google Ads: criação de campanha Search em PAUSED, leitura de métricas e pausa/alteração de orçamento.
- TikTok Ads: criação de campanha, leitura de relatório e pausa/alteração de orçamento.
- Persistência em `daily_metrics` com identidade nativa do provedor.
- Guardrails persistentes por campanha: teto diário, teto total, pausa automática, ROAS mínimo, percentual de escala e teto de orçamento.
- Ações automáticas auditadas em `ads_control_actions`.
- Endpoint de sincronização autenticado.
- Endpoint de execução automática protegido por `LOVABLE_CRON_SECRET`.
- Cron Vercel configurado para avaliar guardrails a cada 5 minutos.

## Variáveis de ambiente

Meta:
- `NINJA_META_ACCESS_TOKEN`
- `NINJA_META_AD_ACCOUNT_ID`
- `NINJA_META_GRAPH_API_VERSION` (opcional)

Google Ads:
- `NINJA_GOOGLE_ADS_DEVELOPER_TOKEN`
- `NINJA_GOOGLE_ADS_CUSTOMER_ID`
- `NINJA_GOOGLE_ADS_ACCESS_TOKEN`
- `NINJA_GOOGLE_ADS_LOGIN_CUSTOMER_ID` (opcional)
- `NINJA_GOOGLE_ADS_API_VERSION` (opcional; padrão atual do runtime: v25)

TikTok Ads:
- `NINJA_TIKTOK_ACCESS_TOKEN`
- `NINJA_TIKTOK_ADVERTISER_ID`
- `NINJA_TIKTOK_API_VERSION` (opcional; v1.3)

## Segurança operacional

Nenhum token de anúncio é enviado para o frontend. Sem credenciais reais, o NINJA informa "Não conectado" e não fabrica métricas, campanhas ou resultados.

A criação de campanha começa pausada. O usuário pode habilitar depois de revisar orçamento, segmentação e criativos.

## Validação externa pendente

A implementação de código não substitui o teste com contas reais/sandbox. É necessário conectar cada conta e validar permissões, limites, moeda, política da plataforma e respostas reais das APIs antes de declarar uma integração como operacional em produção.
