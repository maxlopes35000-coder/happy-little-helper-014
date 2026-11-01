-- Radar de Mercado F1: reference countries, source catalog, collection log, global public-market signals, holidays and the globe view.
CREATE TABLE public.radar_countries (
  iso2 char(2) PRIMARY KEY,
  name_pt text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  continent text NOT NULL,
  subregion text,
  currencies text[] NOT NULL DEFAULT '{}',
  languages text[] NOT NULL DEFAULT '{}',
  timezones text[] NOT NULL DEFAULT '{}'
);
GRANT SELECT ON public.radar_countries TO authenticated;
GRANT ALL ON public.radar_countries TO service_role;
ALTER TABLE public.radar_countries ENABLE ROW LEVEL SECURITY;
CREATE POLICY radar_countries_read ON public.radar_countries FOR SELECT TO authenticated USING (true);

CREATE TABLE public.radar_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('api_oficial','aprovacao','assistido','manual','interno')),
  delivers text NOT NULL,
  coverage text NOT NULL,
  doc_url text,
  site_url text,
  doc_confirmed boolean NOT NULL DEFAULT false,
  cadence_minutes integer CHECK (cadence_minutes IS NULL OR cadence_minutes >= 15),
  daily_quota integer,
  quota_unit text,
  credential_env text[] NOT NULL DEFAULT '{}',
  collector_status text NOT NULL DEFAULT 'planejado' CHECK (collector_status IN ('pronto','planejado','sem_coleta')),
  state text NOT NULL DEFAULT 'aguardando_credenciais' CHECK (state IN ('aguardando_primeira_coleta','aguardando_credenciais','aguardando_aprovacao','conectada','erro','expirada','cota_esgotada','assistido','planejado')),
  last_ok_at timestamptz,
  last_error text,
  next_run_at timestamptz,
  quota_day date,
  quota_used_today integer NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 100,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.radar_sources TO authenticated;
GRANT ALL ON public.radar_sources TO service_role;
ALTER TABLE public.radar_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY radar_sources_read ON public.radar_sources FOR SELECT TO authenticated USING (true);

CREATE TABLE public.radar_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES public.radar_sources(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  status text NOT NULL DEFAULT 'rodando' CHECK (status IN ('rodando','sucesso','erro','parcial')),
  rows_written integer NOT NULL DEFAULT 0,
  quota_used integer NOT NULL DEFAULT 0,
  error text,
  trigger text NOT NULL DEFAULT 'agendada' CHECK (trigger IN ('agendada','manual')),
  requested_by uuid
);
CREATE INDEX radar_collections_source_started_idx ON public.radar_collections (source_id, started_at DESC);
CREATE INDEX radar_collections_running_idx ON public.radar_collections (status) WHERE status = 'rodando';
GRANT SELECT ON public.radar_collections TO authenticated;
GRANT ALL ON public.radar_collections TO service_role;
ALTER TABLE public.radar_collections ENABLE ROW LEVEL SECURITY;
CREATE POLICY radar_collections_read ON public.radar_collections FOR SELECT TO authenticated USING (true);

CREATE TABLE public.radar_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES public.radar_sources(id) ON DELETE CASCADE,
  signal_type text NOT NULL CHECK (signal_type IN ('oferta','busca','video','best_seller','venda_propria','anuncio','interesse','contexto')),
  country_code char(2) REFERENCES public.radar_countries(iso2),
  category text,
  term text NOT NULL,
  trend text CHECK (trend IS NULL OR trend IN ('alta','estavel','baixa')),
  value numeric,
  unit text,
  window_label text,
  entered_at timestamptz NOT NULL DEFAULT now(),
  collected_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  confidence text NOT NULL DEFAULT 'media' CHECK (confidence IN ('alta','media','baixa')),
  methodology text NOT NULL,
  source_type text NOT NULL DEFAULT 'observado' CHECK (source_type IN ('observado','manual','estimado')),
  source_url text,
  natural_key text NOT NULL UNIQUE
);
CREATE INDEX radar_signals_country_type_idx ON public.radar_signals (country_code, signal_type);
CREATE INDEX radar_signals_collected_idx ON public.radar_signals (collected_at DESC);
GRANT SELECT ON public.radar_signals TO authenticated;
GRANT ALL ON public.radar_signals TO service_role;
ALTER TABLE public.radar_signals ENABLE ROW LEVEL SECURITY;
CREATE POLICY radar_signals_read ON public.radar_signals FOR SELECT TO authenticated USING (true);

CREATE TABLE public.radar_dates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid NOT NULL REFERENCES public.radar_sources(id) ON DELETE CASCADE,
  country_code char(2) NOT NULL REFERENCES public.radar_countries(iso2),
  date date NOT NULL,
  name text NOT NULL,
  local_name text,
  kind text NOT NULL DEFAULT 'feriado' CHECK (kind IN ('feriado','comercial')),
  collected_at timestamptz NOT NULL,
  natural_key text NOT NULL UNIQUE
);
CREATE INDEX radar_dates_country_date_idx ON public.radar_dates (country_code, date);
CREATE INDEX radar_dates_date_idx ON public.radar_dates (date);
GRANT SELECT ON public.radar_dates TO authenticated;
GRANT ALL ON public.radar_dates TO service_role;
ALTER TABLE public.radar_dates ENABLE ROW LEVEL SECURITY;
CREATE POLICY radar_dates_read ON public.radar_dates FOR SELECT TO authenticated USING (true);

CREATE VIEW public.radar_globe_points WITH (security_invoker = true) AS
SELECT s.country_code AS iso2, c.name_pt, c.lat, c.lng, s.signal_type AS layer,
  count(*)::int AS signals, max(s.collected_at) AS last_collected_at,
  array_agg(DISTINCT src.slug) AS sources, max(src.cadence_minutes) AS cadence_minutes,
  count(*) FILTER (WHERE s.trend = 'alta')::int AS trend_up,
  count(*) FILTER (WHERE s.trend = 'estavel')::int AS trend_stable,
  count(*) FILTER (WHERE s.trend = 'baixa')::int AS trend_down,
  NULL::date AS next_date
FROM public.radar_signals s
JOIN public.radar_countries c ON c.iso2 = s.country_code
JOIN public.radar_sources src ON src.id = s.source_id
WHERE s.signal_type <> 'contexto'
GROUP BY s.country_code, c.name_pt, c.lat, c.lng, s.signal_type
UNION ALL
SELECT d.country_code, c.name_pt, c.lat, c.lng, 'data',
  count(*)::int, max(d.collected_at), array_agg(DISTINCT src.slug), max(src.cadence_minutes), 0, 0, 0, min(d.date)
FROM public.radar_dates d
JOIN public.radar_countries c ON c.iso2 = d.country_code
JOIN public.radar_sources src ON src.id = d.source_id
WHERE d.date BETWEEN (now() AT TIME ZONE 'utc')::date AND (now() AT TIME ZONE 'utc')::date + 60
GROUP BY d.country_code, c.name_pt, c.lat, c.lng;
GRANT SELECT ON public.radar_globe_points TO authenticated;
GRANT SELECT ON public.radar_globe_points TO service_role;

INSERT INTO public.radar_sources (slug, name, kind, delivers, coverage, doc_url, site_url, doc_confirmed, cadence_minutes, daily_quota, quota_unit, credential_env, collector_status, state, sort_order) VALUES
('nager_feriados','Nager.Date — feriados por país','api_oficial','Feriados nacionais oficiais por país e ano','Cerca de 120 países','https://date.nager.at/Api','https://date.nager.at',true,1440,NULL,NULL,'{}','pronto','aguardando_primeira_coleta',10),
('banco_mundial','Banco Mundial — contexto de país','api_oficial','Usuários de internet (% da população) e renda por habitante (US$)','Mais de 200 países','https://datahelpdesk.worldbank.org/knowledgebase/articles/889392','https://data.worldbank.org',true,10080,NULL,NULL,'{}','pronto','aguardando_primeira_coleta',20),
('wikimedia_interesse','Wikimedia — assuntos mais vistos por país','api_oficial','Páginas da Wikipédia mais visitadas em cada país (sinal de atenção, não de venda)','Países com volume suficiente (a Wikimedia esconde países pequenos por privacidade)','https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/','https://wikimedia.org',true,1440,NULL,NULL,'{}','pronto','aguardando_primeira_coleta',30),
('youtube_populares','YouTube Data API v3 — vídeos em alta','api_oficial','Vídeos mais populares por país (sinal de atenção, não de venda)','Países atendidos pelo YouTube','https://developers.google.com/youtube/v3/docs/videos/list','https://console.cloud.google.com',true,120,10000,'unidades de cota','{YOUTUBE_API_KEY}','pronto','aguardando_credenciais',40),
('ml_mais_vendidos','Mercado Livre — mais vendidos por categoria','api_oficial','Os 20 produtos mais vendidos de uma categoria no Brasil','Brasil (e outros sites do Mercado Livre)','https://developers.mercadolivre.com.br/mais-vendidos-no-mercado-livre','https://developers.mercadolivre.com.br',false,360,NULL,NULL,'{MERCADOLIVRE_ACCESS_TOKEN}','planejado','aguardando_credenciais',50),
('ml_tendencias','Mercado Livre — tendências de busca','api_oficial','Termos mais pesquisados no Mercado Livre','Brasil (e outros sites do Mercado Livre)','https://developers.mercadolivre.com.br/consulte-as-tendencias-de-busca-com-o-recurso-trends','https://developers.mercadolivre.com.br',false,360,NULL,NULL,'{MERCADOLIVRE_ACCESS_TOKEN}','planejado','aguardando_credenciais',60),
('merchant_best_sellers','Google Merchant Center — mais vendidos','api_oficial','Ranking e demanda relativa de produtos por país e categoria (semanal)','Mundo (países do Merchant Center)','https://developers.google.com/merchant/api','https://merchants.google.com',false,10080,NULL,NULL,'{GOOGLE_MERCHANT_OAUTH}','planejado','aguardando_credenciais',70),
('search_console','Google Search Console — buscas nos meus sites','api_oficial','O que as pessoas buscam para chegar nos seus sites, por país','Só os seus sites verificados','https://developers.google.com/webmaster-tools','https://search.google.com/search-console',false,1440,NULL,NULL,'{GOOGLE_SEARCH_CONSOLE_OAUTH}','planejado','aguardando_credenciais',80),
('google_ads_planejador','Google Ads — Planejador de Palavras-chave','api_oficial','Volume de busca em faixas, por país e idioma','Mundo','https://developers.google.com/google-ads/api/docs/keyword-planning/generate-keyword-ideas','https://ads.google.com',false,10080,NULL,NULL,'{GOOGLE_ADS_DEVELOPER_TOKEN}','planejado','aguardando_credenciais',90),
('meta_biblioteca_api','Biblioteca de Anúncios da Meta — API','api_oficial','Anúncios de política/temas sociais de qualquer país e todos os anúncios entregues na União Europeia e Reino Unido (não entrega anúncio comercial do Brasil)','União Europeia, Reino Unido; política em todos os países','https://www.facebook.com/ads/library/api','https://developers.facebook.com',false,1440,NULL,NULL,'{META_AD_LIBRARY_TOKEN}','planejado','aguardando_credenciais',100),
('google_transparencia_bq','Centro de Transparência de Anúncios do Google (BigQuery)','api_oficial','Estatísticas de criativos de anúncios','Só Europa (EEE) e Turquia','https://console.cloud.google.com/marketplace/product/bigquery-public-data/google-ads-transparency-center','https://console.cloud.google.com',false,10080,NULL,NULL,'{GOOGLE_BIGQUERY_CREDENTIALS}','planejado','aguardando_credenciais',110),
('minhas_vendas','Minhas vendas (checkout próprio)','interno','Cada venda paga acende o país do comprador','Onde você vender','/origem-vendas','/origem-vendas',true,NULL,NULL,NULL,'{}','planejado','planejado',120),
('google_trends_api','Google Trends API (alpha)','aprovacao','Interesse de busca relativo (não é volume), até 1.800 dias, por região','Mundo','https://developers.google.com/search/blog/2025/07/trends-api','https://trends.google.com/trends/',false,1440,NULL,NULL,'{}','planejado','aguardando_aprovacao',130),
('aliexpress_afiliados','AliExpress Afiliados','aprovacao','Produtos e comissões do programa de afiliados','Mundo','https://portals.aliexpress.com','https://portals.aliexpress.com',false,NULL,NULL,NULL,'{}','planejado','aguardando_aprovacao',140),
('amazon_afiliados','Amazon Associados','aprovacao','Produtos do programa de afiliados','Países da Amazon','https://associados.amazon.com.br','https://associados.amazon.com.br',false,NULL,NULL,NULL,'{}','planejado','aguardando_aprovacao',150),
('shopee_afiliados','Shopee Afiliados','aprovacao','Produtos do programa de afiliados','Países da Shopee','https://affiliate.shopee.com.br','https://affiliate.shopee.com.br',false,NULL,NULL,NULL,'{}','planejado','aguardando_aprovacao',160),
('tiktok_creative_center','TikTok Creative Center','assistido','Hashtags, vídeos e anúncios em alta (sem API para uso comercial)','Mundo','https://ads.tiktok.com/business/creativecenter','https://ads.tiktok.com/business/creativecenter',true,NULL,NULL,NULL,'{}','sem_coleta','assistido',170),
('meta_biblioteca_site','Biblioteca de Anúncios da Meta — site','assistido','Anúncios comerciais ativos, inclusive do Brasil (consulta manual)','Mundo','https://www.facebook.com/ads/library','https://www.facebook.com/ads/library',true,NULL,NULL,NULL,'{}','sem_coleta','assistido',180),
('google_transparencia_site','Centro de Transparência de Anúncios do Google — site','assistido','Anúncios do Google no mundo todo (consulta manual)','Mundo','https://adstransparency.google.com','https://adstransparency.google.com',true,NULL,NULL,NULL,'{}','sem_coleta','assistido',190),
('amazon_mais_vendidos','Amazon Mais Vendidos','assistido','Rankings públicos de mais vendidos (consulta manual)','Brasil e EUA','https://www.amazon.com.br/gp/bestsellers','https://www.amazon.com/Best-Sellers/zgbs',true,NULL,NULL,NULL,'{}','sem_coleta','assistido',200),
('ml_tendencias_site','Mercado Livre Tendências — página pública','assistido','Termos em alta (consulta manual)','Brasil','https://tendencias.mercadolivre.com.br','https://tendencias.mercadolivre.com.br',false,NULL,NULL,NULL,'{}','sem_coleta','assistido',210),
('hotmart_mercado','Hotmart Mercado','assistido','Ofertas de infoproduto para afiliados (dentro da sua conta)','Mundo','https://app.hotmart.com/market','https://app.hotmart.com/market',false,NULL,NULL,NULL,'{}','sem_coleta','assistido',220),
('clickbank_marketplace','ClickBank Marketplace','assistido','Ofertas de infoproduto para afiliados','Mundo','https://accounts.clickbank.com/marketplace.htm','https://accounts.clickbank.com/marketplace.htm',true,NULL,NULL,NULL,'{}','sem_coleta','assistido',230);