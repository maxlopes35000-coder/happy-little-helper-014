-- Register two public, keyless context collectors. This migration is code-only until explicitly applied.
INSERT INTO public.radar_sources
  (slug, name, kind, delivers, coverage, doc_url, site_url, doc_confirmed, cadence_minutes, daily_quota, quota_unit, credential_env, collector_status, state, sort_order)
VALUES
  ('ibge_sidra_populacao', 'IBGE SIDRA — população municipal', 'api_oficial',
   'Estimativa oficial anual da população residente por município; contexto territorial, não demanda nem vendas',
   'Brasil; municípios com observação publicada na tabela 6579',
   'https://sidra.ibge.gov.br/tabela/6579', 'https://www.ibge.gov.br/', true,
   10080, NULL, NULL, '{}', 'pronto', 'aguardando_primeira_coleta', 250),
  ('bcb_sgs_contexto', 'Banco Central — SGS macroeconômico', 'api_oficial',
   'Câmbio USD/BRL e indicadores IPCA nacionais; contexto macroeconômico, não demanda nem vendas',
   'Brasil; séries SGS 1, 433 e 4447',
   'https://dadosabertos.bcb.gov.br/dataset/1-taxa-de-cambio---livre---dolar-americano-venda---diario', 'https://www.bcb.gov.br/', true,
   1440, NULL, NULL, '{}', 'pronto', 'aguardando_primeira_coleta', 260)
ON CONFLICT (slug) DO NOTHING;
