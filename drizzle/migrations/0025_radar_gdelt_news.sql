-- Add the public GDELT DOC 2.0 news-context collector. This is code/schema preparation only;
-- the migration is not applied to any remote database by this change.
INSERT INTO public.radar_sources
  (slug, name, kind, delivers, coverage, doc_url, site_url, doc_confirmed, cadence_minutes, daily_quota, quota_unit, credential_env, collector_status, state, sort_order)
VALUES
  ('gdelt_news', 'GDELT DOC 2.0 — notícias globais', 'api_oficial',
   'Cobertura editorial sobre comércio eletrônico e varejo (contexto, não demanda nem vendas)',
   'Global; artigos recentes em múltiplos idiomas',
   'https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/', 'https://www.gdeltproject.org/', true,
   30, NULL, NULL, '{}', 'pronto', 'aguardando_primeira_coleta', 240)
ON CONFLICT (slug) DO NOTHING;
