CREATE TABLE public.radar_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  platform text NOT NULL,
  product_kind text NOT NULL DEFAULT 'info' CHECK (product_kind IN ('info','fisico')),
  country_code text NOT NULL,
  title text NOT NULL,
  title_lang text,
  price numeric,
  currency text,
  commission_pct numeric,
  affiliate_url text,
  sales_signal numeric,
  sales_signal_label text,
  origin text NOT NULL DEFAULT 'MANUAL' CHECK (origin IN ('OBSERVED','MANUAL')),
  natural_key text NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, natural_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.radar_products TO authenticated;
GRANT ALL ON public.radar_products TO service_role;
ALTER TABLE public.radar_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read products" ON public.radar_products FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY "insert products" ON public.radar_products FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id) AND origin = 'MANUAL');
CREATE POLICY "update products" ON public.radar_products FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id) AND origin = 'MANUAL');
CREATE POLICY "delete products" ON public.radar_products FOR DELETE TO authenticated USING (public.can_write_project(project_id));

CREATE TABLE public.radar_translations (
  text_hash text PRIMARY KEY,
  target_lang text NOT NULL DEFAULT 'pt-BR',
  translated text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.radar_translations TO authenticated;
GRANT ALL ON public.radar_translations TO service_role;
ALTER TABLE public.radar_translations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read translations" ON public.radar_translations FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert translations" ON public.radar_translations FOR INSERT TO authenticated WITH CHECK (true);