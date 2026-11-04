-- ───────────── NINJA PRODUCT FACTORY ─────────────
-- Research log (written only by the server: counts cannot be faked from the browser)
CREATE TABLE public.product_research_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  query text NOT NULL CHECK (char_length(query) BETWEEN 1 AND 200),
  country text CHECK (country IS NULL OR country ~ '^[A-Z]{2}$'),
  method text NOT NULL CHECK (char_length(method) <= 300),
  sources text[] NOT NULL DEFAULT '{}',
  found integer NOT NULL DEFAULT 0 CHECK (found >= 0),
  imported integer NOT NULL DEFAULT 0 CHECK (imported >= 0),
  duplicates integer NOT NULL DEFAULT 0 CHECK (duplicates >= 0),
  blocked_rights integer NOT NULL DEFAULT 0 CHECK (blocked_rights >= 0),
  errors jsonb NOT NULL DEFAULT '[]'::jsonb,
  needs_review boolean NOT NULL DEFAULT true,
  result jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_research_jobs TO authenticated;
GRANT ALL ON public.product_research_jobs TO service_role;
ALTER TABLE public.product_research_jobs ENABLE ROW LEVEL SECURITY;
CREATE INDEX product_research_jobs_project_idx ON public.product_research_jobs (project_id, created_at DESC);
CREATE POLICY product_research_jobs_read ON public.product_research_jobs FOR SELECT TO authenticated USING (public.can_access_project(project_id));

CREATE OR REPLACE FUNCTION public.product_server_only()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'server_only'; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.product_server_only() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER product_research_jobs_server_only BEFORE INSERT OR UPDATE ON public.product_research_jobs FOR EACH ROW EXECUTE FUNCTION public.product_server_only();

-- Candidates (each row is one observation of a product in a source)
CREATE TABLE public.product_candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 200),
  category text CHECK (category IS NULL OR char_length(category) <= 80),
  niche text CHECK (niche IS NULL OR char_length(niche) <= 120),
  description text CHECK (description IS NULL OR char_length(description) <= 4000),
  audience text CHECK (audience IS NULL OR char_length(audience) <= 500),
  country text CHECK (country IS NULL OR country ~ '^[A-Z]{2}$'),
  language text CHECK (language IS NULL OR language ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  product_kind text NOT NULL DEFAULT 'digital' CHECK (product_kind IN ('digital','fisico')),
  format text NOT NULL DEFAULT 'outro' CHECK (format IN ('ebook','pdf','curso','minicurso','aula','template','planilha','checklist','kit','guia','apostila','fisico','outro')),
  source_id text NOT NULL CHECK (source_id IN ('manual','url_manual','radar_ofertas','radar_sinais','google_ads','oportunidades_renda','drive_de_pobre','ia_hipotese')),
  source_url text CHECK (source_url IS NULL OR (source_url ~ '^https?://' AND char_length(source_url) <= 2000)),
  collected_at timestamptz NOT NULL DEFAULT now(),
  observed_price_cents integer CHECK (observed_price_cents IS NULL OR observed_price_cents BETWEEN 0 AND 100000000),
  currency text CHECK (currency IS NULL OR currency ~ '^[A-Z]{3}$'),
  distribution_model text CHECK (distribution_model IS NULL OR char_length(distribution_model) <= 120),
  confidence text NOT NULL DEFAULT 'observado' CHECK (confidence IN ('observado','estimado','hipotese')),
  status text NOT NULL DEFAULT 'encontrado' CHECK (status IN ('encontrado','em_analise','aguardando_direitos','aprovado','arquivado')),
  dedupe_key text NOT NULL,
  research_job_id uuid REFERENCES public.product_research_jobs(id) ON DELETE SET NULL,
  radar_offer_id uuid REFERENCES public.market_radar_offers(id) ON DELETE SET NULL,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 2000),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_candidates TO authenticated;
GRANT ALL ON public.product_candidates TO service_role;
ALTER TABLE public.product_candidates ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX product_candidates_dedupe_uq ON public.product_candidates (project_id, dedupe_key);
CREATE INDEX product_candidates_project_idx ON public.product_candidates (project_id, status, created_at DESC);

CREATE OR REPLACE FUNCTION public.product_dedupe_key(_title text, _url text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT regexp_replace(lower(btrim(coalesce(_title, ''))), '[^a-z0-9à-ÿ]+', ' ', 'g')
    || '|' || coalesce(regexp_replace(regexp_replace(lower(btrim(_url)), '^https?://(www\.)?', ''), '[?#].*$|/+$', ''), '')
$$;
GRANT EXECUTE ON FUNCTION public.product_dedupe_key(text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.product_candidates_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE offer_project uuid; job_project uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    NEW.source_id := OLD.source_id; NEW.collected_at := OLD.collected_at; NEW.research_job_id := OLD.research_job_id;
  ELSE
    IF auth.uid() IS NOT NULL THEN NEW.created_by := auth.uid(); END IF;
    NEW.created_at := now();
    IF NEW.collected_at IS NULL OR NEW.collected_at > now() THEN NEW.collected_at := now(); END IF;
  END IF;
  NEW.title := btrim(NEW.title);
  NEW.dedupe_key := public.product_dedupe_key(NEW.title, NEW.source_url);
  IF NEW.source_id = 'ia_hipotese' THEN NEW.confidence := 'hipotese'; NEW.observed_price_cents := NULL; END IF;
  IF NEW.observed_price_cents IS NOT NULL AND NEW.currency IS NULL THEN RAISE EXCEPTION 'currency_required'; END IF;
  IF NEW.radar_offer_id IS NOT NULL THEN
    SELECT o.project_id INTO offer_project FROM public.market_radar_offers o WHERE o.id = NEW.radar_offer_id;
    IF offer_project IS DISTINCT FROM NEW.project_id THEN NEW.radar_offer_id := NULL; END IF;
  END IF;
  IF NEW.research_job_id IS NOT NULL THEN
    SELECT j.project_id INTO job_project FROM public.product_research_jobs j WHERE j.id = NEW.research_job_id;
    IF job_project IS DISTINCT FROM NEW.project_id THEN NEW.research_job_id := NULL; END IF;
  END IF;
  IF NEW.status = 'aprovado' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'aprovado') THEN
    IF NOT EXISTS (SELECT 1 FROM public.product_analyses a WHERE a.candidate_id = NEW.id) THEN RAISE EXCEPTION 'analysis_required'; END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.product_candidates_fill() FROM PUBLIC, anon, authenticated;

CREATE POLICY product_candidates_read ON public.product_candidates FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY product_candidates_insert ON public.product_candidates FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY product_candidates_update ON public.product_candidates FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY product_candidates_delete ON public.product_candidates FOR DELETE TO authenticated USING (public.can_write_project(project_id));

-- Rights evidence (one per candidate). Reference-only classes can never unlock resale.
CREATE TABLE public.product_rights_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  candidate_id uuid NOT NULL UNIQUE REFERENCES public.product_candidates(id) ON DELETE CASCADE,
  rights_class text NOT NULL DEFAULT 'unknown' CHECK (rights_class IN ('own_content','plr_verified','mrr_verified','resale_verified','public_domain_verified','free_no_resale','unknown','protected')),
  holder text CHECK (holder IS NULL OR char_length(holder) <= 200),
  origin text CHECK (origin IS NULL OR char_length(origin) <= 200),
  url text CHECK (url IS NULL OR (url ~ '^https://' AND char_length(url) <= 2000)),
  license_doc_url text CHECK (license_doc_url IS NULL OR (license_doc_url ~ '^https://' AND char_length(license_doc_url) <= 2000)),
  can_modify boolean NOT NULL DEFAULT false,
  can_distribute boolean NOT NULL DEFAULT false,
  can_resell boolean NOT NULL DEFAULT false,
  restrictions text CHECK (restrictions IS NULL OR char_length(restrictions) <= 1000),
  valid_until date,
  verified_at timestamptz,
  confirmed boolean NOT NULL DEFAULT false,
  approved_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_rights_evidence TO authenticated;
GRANT ALL ON public.product_rights_evidence TO service_role;
ALTER TABLE public.product_rights_evidence ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.product_rights_evidence_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.candidate_id := OLD.candidate_id; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_at := now();
  END IF;
  SELECT c.project_id INTO NEW.project_id FROM public.product_candidates c WHERE c.id = NEW.candidate_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'candidate_not_found'; END IF;
  IF NEW.rights_class IN ('free_no_resale','unknown','protected') THEN
    NEW.can_resell := false; NEW.can_modify := false; NEW.can_distribute := false;
  ELSIF NEW.rights_class IN ('plr_verified','mrr_verified','resale_verified','public_domain_verified') THEN
    IF NEW.license_doc_url IS NULL THEN RAISE EXCEPTION 'license_doc_required'; END IF;
    IF NEW.verified_at IS NULL THEN NEW.verified_at := now(); END IF;
  END IF;
  IF NEW.confirmed THEN
    IF TG_OP = 'INSERT' OR NOT OLD.confirmed OR NEW.rights_class IS DISTINCT FROM OLD.rights_class OR NEW.license_doc_url IS DISTINCT FROM OLD.license_doc_url OR NEW.can_resell IS DISTINCT FROM OLD.can_resell THEN
      NEW.approved_by := auth.uid();
    ELSE
      NEW.approved_by := OLD.approved_by;
    END IF;
  ELSE
    NEW.approved_by := NULL;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.product_rights_evidence_fill() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER product_rights_evidence_fill BEFORE INSERT OR UPDATE ON public.product_rights_evidence FOR EACH ROW EXECUTE FUNCTION public.product_rights_evidence_fill();
CREATE TRIGGER audit_product_rights_evidence AFTER INSERT OR UPDATE OR DELETE ON public.product_rights_evidence FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();

CREATE POLICY product_rights_read ON public.product_rights_evidence FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY product_rights_insert ON public.product_rights_evidence FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY product_rights_update ON public.product_rights_evidence FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY product_rights_delete ON public.product_rights_evidence FOR DELETE TO authenticated USING (public.can_write_project(project_id));

-- Analyses (append-only history, computed and written by the server)
CREATE TABLE public.product_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  candidate_id uuid NOT NULL REFERENCES public.product_candidates(id) ON DELETE CASCADE,
  verdict text NOT NULL CHECK (verdict IN ('promissora','mais_dados','teste_limitado','risco_elevado','nao_recomendado')),
  inputs jsonb NOT NULL,
  result jsonb NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_analyses TO authenticated;
GRANT ALL ON public.product_analyses TO service_role;
ALTER TABLE public.product_analyses ENABLE ROW LEVEL SECURITY;
CREATE INDEX product_analyses_candidate_idx ON public.product_analyses (candidate_id, created_at DESC);
CREATE POLICY product_analyses_read ON public.product_analyses FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE TRIGGER product_analyses_server_only BEFORE INSERT OR UPDATE ON public.product_analyses FOR EACH ROW EXECUTE FUNCTION public.product_server_only();

CREATE TRIGGER product_candidates_fill BEFORE INSERT OR UPDATE ON public.product_candidates FOR EACH ROW EXECUTE FUNCTION public.product_candidates_fill();

-- Builds (products being created). Sale approval only from the server after every check passes.
CREATE TABLE public.product_builds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  candidate_id uuid REFERENCES public.product_candidates(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 160),
  product_type text NOT NULL CHECK (product_type IN ('ebook','guia','apostila','manual','livro','curso','minicurso','template','planilha','checklist','caderno_exercicios','kit','material_apoio','fisico')),
  audience text CHECK (audience IS NULL OR char_length(audience) <= 500),
  goal text CHECK (goal IS NULL OR char_length(goal) <= 500),
  depth text NOT NULL DEFAULT 'completo' CHECK (depth IN ('essencial','completo','aprofundado')),
  language text NOT NULL DEFAULT 'pt-BR' CHECK (language ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  rights_basis text NOT NULL DEFAULT 'own_content' CHECK (rights_basis IN ('own_content','licensed_candidate')),
  own_content_confirmed boolean NOT NULL DEFAULT false,
  theme jsonb NOT NULL DEFAULT '{}'::jsonb,
  doc jsonb NOT NULL DEFAULT '{}'::jsonb,
  manual_checks jsonb NOT NULL DEFAULT '{}'::jsonb,
  quality jsonb,
  quality_checked_at timestamptz,
  status text NOT NULL DEFAULT 'em_preparacao' CHECK (status IN ('em_preparacao','pronto_revisao','aprovado_venda','publicado','arquivado')),
  planned_price_cents integer CHECK (planned_price_cents IS NULL OR planned_price_cents BETWEEN 0 AND 100000000),
  unit_cost_cents integer CHECK (unit_cost_cents IS NULL OR unit_cost_cents BETWEEN 0 AND 100000000),
  payment_fee_pct numeric(5,2) CHECK (payment_fee_pct IS NULL OR payment_fee_pct BETWEEN 0 AND 100),
  tax_pct numeric(5,2) CHECK (tax_pct IS NULL OR tax_pct BETWEEN 0 AND 100),
  currency text NOT NULL DEFAULT 'BRL' CHECK (currency ~ '^[A-Z]{3}$'),
  sales_product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  approval_checks jsonb,
  approved_by uuid,
  approved_at timestamptz,
  published_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_builds TO authenticated;
GRANT ALL ON public.product_builds TO service_role;
ALTER TABLE public.product_builds ENABLE ROW LEVEL SECURITY;
CREATE INDEX product_builds_project_idx ON public.product_builds (project_id, status, updated_at DESC);

CREATE OR REPLACE FUNCTION public.product_builds_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE ref_project uuid; is_user boolean := auth.uid() IS NOT NULL;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    IF OLD.status = 'publicado' AND (NEW.doc IS DISTINCT FROM OLD.doc OR NEW.title IS DISTINCT FROM OLD.title) THEN RAISE EXCEPTION 'build_published'; END IF;
    IF is_user THEN
      -- quality and approval are server-written
      NEW.quality := OLD.quality; NEW.quality_checked_at := OLD.quality_checked_at;
      NEW.approval_checks := OLD.approval_checks; NEW.approved_by := OLD.approved_by; NEW.approved_at := OLD.approved_at;
      IF NEW.status IN ('pronto_revisao','aprovado_venda') AND NEW.status IS DISTINCT FROM OLD.status THEN RAISE EXCEPTION 'server_check_required'; END IF;
      IF NEW.status = 'publicado' AND OLD.status NOT IN ('aprovado_venda','publicado') THEN RAISE EXCEPTION 'approval_required'; END IF;
      IF NEW.status = 'publicado' AND NEW.sales_product_id IS NULL THEN RAISE EXCEPTION 'sales_product_required'; END IF;
    END IF;
    -- any content change invalidates review and approval
    IF NEW.doc IS DISTINCT FROM OLD.doc OR NEW.title IS DISTINCT FROM OLD.title OR NEW.theme IS DISTINCT FROM OLD.theme OR NEW.manual_checks IS DISTINCT FROM OLD.manual_checks
       OR NEW.rights_basis IS DISTINCT FROM OLD.rights_basis OR NEW.candidate_id IS DISTINCT FROM OLD.candidate_id OR NEW.own_content_confirmed IS DISTINCT FROM OLD.own_content_confirmed THEN
      IF is_user THEN NEW.quality := NULL; NEW.quality_checked_at := NULL; END IF;
      NEW.approval_checks := NULL; NEW.approved_by := NULL; NEW.approved_at := NULL;
      IF NEW.status IN ('pronto_revisao','aprovado_venda') AND is_user THEN NEW.status := 'em_preparacao'; END IF;
    END IF;
    IF is_user AND (NEW.planned_price_cents IS DISTINCT FROM OLD.planned_price_cents OR NEW.unit_cost_cents IS DISTINCT FROM OLD.unit_cost_cents
       OR NEW.payment_fee_pct IS DISTINCT FROM OLD.payment_fee_pct OR NEW.tax_pct IS DISTINCT FROM OLD.tax_pct OR NEW.currency IS DISTINCT FROM OLD.currency OR NEW.sales_product_id IS DISTINCT FROM OLD.sales_product_id)
       AND NEW.status = 'aprovado_venda' THEN
      NEW.status := 'pronto_revisao'; NEW.approval_checks := NULL; NEW.approved_by := NULL; NEW.approved_at := NULL;
    END IF;
    IF NEW.status = 'publicado' AND OLD.status IS DISTINCT FROM 'publicado' THEN NEW.published_at := now(); END IF;
    IF NEW.status IS DISTINCT FROM 'publicado' THEN NEW.published_at := NULL; END IF;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
    IF is_user THEN
      NEW.quality := NULL; NEW.quality_checked_at := NULL; NEW.approval_checks := NULL; NEW.approved_by := NULL; NEW.approved_at := NULL; NEW.published_at := NULL;
      NEW.status := 'em_preparacao';
    END IF;
  END IF;
  IF NEW.candidate_id IS NOT NULL THEN
    SELECT c.project_id INTO ref_project FROM public.product_candidates c WHERE c.id = NEW.candidate_id;
    IF ref_project IS DISTINCT FROM NEW.project_id THEN RAISE EXCEPTION 'candidate_not_in_project'; END IF;
  END IF;
  IF NEW.rights_basis = 'licensed_candidate' AND NEW.candidate_id IS NULL THEN RAISE EXCEPTION 'candidate_required'; END IF;
  IF NEW.sales_product_id IS NOT NULL THEN
    SELECT p.project_id INTO ref_project FROM public.products p WHERE p.id = NEW.sales_product_id;
    IF ref_project IS DISTINCT FROM NEW.project_id THEN RAISE EXCEPTION 'product_not_in_project'; END IF;
  END IF;
  NEW.title := btrim(NEW.title);
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.product_builds_fill() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER product_builds_fill BEFORE INSERT OR UPDATE ON public.product_builds FOR EACH ROW EXECUTE FUNCTION public.product_builds_fill();
CREATE TRIGGER audit_product_builds AFTER UPDATE OF status, planned_price_cents, sales_product_id, rights_basis ON public.product_builds FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();

CREATE POLICY product_builds_read ON public.product_builds FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY product_builds_insert ON public.product_builds FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY product_builds_update ON public.product_builds FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY product_builds_delete ON public.product_builds FOR DELETE TO authenticated USING (public.can_write_project(project_id) AND status <> 'publicado');

-- Versions (append-only snapshots; exported PDF stored in creator-media/<project>/factory/<build>/)
CREATE TABLE public.product_build_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  build_id uuid NOT NULL REFERENCES public.product_builds(id) ON DELETE CASCADE,
  version integer NOT NULL,
  doc jsonb NOT NULL,
  note text CHECK (note IS NULL OR char_length(note) <= 300),
  file_path text CHECK (file_path IS NULL OR char_length(file_path) <= 400),
  file_bytes integer CHECK (file_bytes IS NULL OR file_bytes BETWEEN 1 AND 52428800),
  page_count integer CHECK (page_count IS NULL OR page_count BETWEEN 1 AND 2000),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (build_id, version)
);
GRANT SELECT, INSERT ON public.product_build_versions TO authenticated;
GRANT ALL ON public.product_build_versions TO service_role;
ALTER TABLE public.product_build_versions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.product_build_versions_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN RAISE EXCEPTION 'versions_are_immutable'; END IF;
  SELECT b.project_id INTO NEW.project_id FROM public.product_builds b WHERE b.id = NEW.build_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'build_not_found'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(NEW.build_id::text));
  SELECT coalesce(max(v.version), 0) + 1 INTO NEW.version FROM public.product_build_versions v WHERE v.build_id = NEW.build_id;
  IF NEW.file_path IS NOT NULL AND NEW.file_path NOT LIKE (NEW.project_id::text || '/factory/' || NEW.build_id::text || '/%') THEN RAISE EXCEPTION 'invalid_file_path'; END IF;
  NEW.created_by := auth.uid(); NEW.created_at := now();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.product_build_versions_fill() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER product_build_versions_fill BEFORE INSERT OR UPDATE ON public.product_build_versions FOR EACH ROW EXECUTE FUNCTION public.product_build_versions_fill();
CREATE INDEX product_build_versions_build_idx ON public.product_build_versions (build_id, version DESC);
CREATE POLICY product_build_versions_read ON public.product_build_versions FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY product_build_versions_insert ON public.product_build_versions FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));

-- Launch kit (offer texts) — one per build; never publishes anything by itself
CREATE TABLE public.product_launches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  build_id uuid NOT NULL UNIQUE REFERENCES public.product_builds(id) ON DELETE CASCADE,
  offer jsonb NOT NULL DEFAULT '{}'::jsonb,
  campaign_draft_id uuid REFERENCES public.campaign_drafts(id) ON DELETE SET NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_launches TO authenticated;
GRANT ALL ON public.product_launches TO service_role;
ALTER TABLE public.product_launches ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.product_launches_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE draft_project uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.build_id := OLD.build_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
  END IF;
  SELECT b.project_id INTO NEW.project_id FROM public.product_builds b WHERE b.id = NEW.build_id;
  IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'build_not_found'; END IF;
  IF NEW.campaign_draft_id IS NOT NULL THEN
    SELECT d.project_id INTO draft_project FROM public.campaign_drafts d WHERE d.id = NEW.campaign_draft_id;
    IF draft_project IS DISTINCT FROM NEW.project_id THEN RAISE EXCEPTION 'draft_not_in_project'; END IF;
  END IF;
  -- changing the offer page invalidates a sale approval
  IF TG_OP = 'UPDATE' AND NEW.offer IS DISTINCT FROM OLD.offer THEN
    UPDATE public.product_builds SET status = 'pronto_revisao', approval_checks = NULL, approved_by = NULL, approved_at = NULL
      WHERE id = NEW.build_id AND status = 'aprovado_venda';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.product_launches_fill() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER product_launches_fill BEFORE INSERT OR UPDATE ON public.product_launches FOR EACH ROW EXECUTE FUNCTION public.product_launches_fill();
CREATE POLICY product_launches_read ON public.product_launches FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY product_launches_insert ON public.product_launches FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY product_launches_update ON public.product_launches FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY product_launches_delete ON public.product_launches FOR DELETE TO authenticated USING (public.can_write_project(project_id));