-- Register two keyless, official Brazil macro-context collectors.
-- This migration only seeds catalog metadata; it does not run collectors or create external side effects.
INSERT INTO public.radar_sources (
  slug, name, kind, delivers, coverage, doc_url, site_url, doc_confirmed,
  cadence_minutes, daily_quota, quota_unit, credential_env, collector_status, state, sort_order
) VALUES
(
  'ibge_sidra',
  'IBGE SIDRA — IPCA mensal',
  'api_oficial',
  'Variação mensal do IPCA (indicador macroeconômico; não mede demanda por produto)',
  'Brasil — agregado nacional; tabela 1737, variável 63',
  'https://servicodados.ibge.gov.br/api/docs/agregados',
  'https://sidra.ibge.gov.br/tabela/1737',
  true, 1440, NULL, NULL, '{}', 'pronto', 'aguardando_primeira_coleta', 240
),
(
  'bcb_sgs',
  'Banco Central SGS — câmbio e juros',
  'api_oficial',
  'Dólar venda, meta Selic e Selic efetiva em séries diárias (contexto macro, não demanda)',
  'Brasil — séries SGS 1, 432 e 11; janela móvel de 30 dias',
  'https://dadosabertos.bcb.gov.br/',
  'https://www.bcb.gov.br/',
  true, 1440, NULL, NULL, '{}', 'pronto', 'aguardando_primeira_coleta', 250
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  kind = EXCLUDED.kind,
  delivers = EXCLUDED.delivers,
  coverage = EXCLUDED.coverage,
  doc_url = EXCLUDED.doc_url,
  site_url = EXCLUDED.site_url,
  doc_confirmed = EXCLUDED.doc_confirmed,
  cadence_minutes = EXCLUDED.cadence_minutes,
  credential_env = EXCLUDED.credential_env,
  collector_status = 'pronto',
  state = CASE WHEN public.radar_sources.state = 'planejado' THEN 'aguardando_primeira_coleta' ELSE public.radar_sources.state END,
  updated_at = now();
