CREATE FUNCTION public.a19_scope() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN SELECT workspace_id INTO NEW.workspace_id FROM public.projects WHERE id=NEW.project_id; IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'project_not_found'; END IF; RETURN NEW; END $$;

CREATE TABLE public.seasonal_dates (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE, workspace_id uuid NOT NULL REFERENCES public.workspaces(id), name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80), strength text NOT NULL CHECK (strength IN ('forte','nicho')), category text NOT NULL DEFAULT 'Outra', month int NOT NULL CHECK (month BETWEEN 1 AND 12), day int NOT NULL CHECK (day BETWEEN 1 AND 31), year int CHECK (year BETWEEN 2020 AND 2100), origin text NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual','sugerida_ia')), confirmed boolean NOT NULL DEFAULT true, active boolean NOT NULL DEFAULT true, health boolean NOT NULL DEFAULT false, production_days int CHECK (production_days BETWEEN 1 AND 365), ad_days int CHECK (ad_days BETWEEN 1 AND 365), created_by uuid DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.seasonal_dates TO authenticated; GRANT ALL ON public.seasonal_dates TO service_role;
ALTER TABLE public.seasonal_dates ENABLE ROW LEVEL SECURITY;
CREATE POLICY sd_read ON public.seasonal_dates FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY sd_write ON public.seasonal_dates FOR ALL TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE TRIGGER sd_scope BEFORE INSERT OR UPDATE ON public.seasonal_dates FOR EACH ROW EXECUTE FUNCTION public.a19_scope();

CREATE TABLE public.seasonal_date_overrides (project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE, workspace_id uuid NOT NULL REFERENCES public.workspaces(id), date_key text NOT NULL, active boolean NOT NULL DEFAULT true, production_days int CHECK (production_days BETWEEN 1 AND 365), ad_days int CHECK (ad_days BETWEEN 1 AND 365), updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (project_id, date_key));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.seasonal_date_overrides TO authenticated; GRANT ALL ON public.seasonal_date_overrides TO service_role;
ALTER TABLE public.seasonal_date_overrides ENABLE ROW LEVEL SECURITY;
CREATE POLICY sdo_read ON public.seasonal_date_overrides FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY sdo_write ON public.seasonal_date_overrides FOR ALL TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE TRIGGER sdo_scope BEFORE INSERT OR UPDATE ON public.seasonal_date_overrides FOR EACH ROW EXECUTE FUNCTION public.a19_scope();

CREATE TABLE public.idea_batches (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE, workspace_id uuid NOT NULL REFERENCES public.workspaces(id), date_keys text[] NOT NULL, quantity int NOT NULL CHECK (quantity BETWEEN 1 AND 20), audience text NOT NULL, focus text, provider text, mode text NOT NULL DEFAULT 'ia' CHECK (mode IN ('ia','molde')), created_count int NOT NULL DEFAULT 0, duplicates int NOT NULL DEFAULT 0, created_by uuid DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.idea_batches TO authenticated; GRANT ALL ON public.idea_batches TO service_role;
ALTER TABLE public.idea_batches ENABLE ROW LEVEL SECURITY;
CREATE POLICY ib_read ON public.idea_batches FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY ib_ins ON public.idea_batches FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE TRIGGER ib_scope BEFORE INSERT ON public.idea_batches FOR EACH ROW EXECUTE FUNCTION public.a19_scope();

CREATE TABLE public.offer_ideas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE, workspace_id uuid NOT NULL REFERENCES public.workspaces(id), batch_id uuid REFERENCES public.idea_batches(id) ON DELETE SET NULL, date_key text NOT NULL, date_label text NOT NULL, title text NOT NULL, audience text NOT NULL, audience_type text NOT NULL CHECK (audience_type IN ('cliente_final','profissional','misto')), promise text NOT NULL, delivery_format text NOT NULL, price_min_cents int NOT NULL, price_max_cents int NOT NULL, why_now text NOT NULL, saturation text NOT NULL CHECK (saturation IN ('baixa','media','alta')), tags text[] NOT NULL DEFAULT '{}', seal text NOT NULL CHECK (seal IN ('HIPOTESE_IA','MOLDE')), status text NOT NULL DEFAULT 'nova' CHECK (status IN ('nova','aprovada','descartada','arquivada','em_producao','em_teste','escalando')), discard_reason text, quality smallint CHECK (quality IN (-1,1)), quality_reasons text[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX offer_ideas_project_status ON public.offer_ideas(project_id, status);
GRANT SELECT, INSERT, UPDATE ON public.offer_ideas TO authenticated; GRANT ALL ON public.offer_ideas TO service_role;
ALTER TABLE public.offer_ideas ENABLE ROW LEVEL SECURITY;
CREATE POLICY oi_read ON public.offer_ideas FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY oi_ins ON public.offer_ideas FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY oi_upd ON public.offer_ideas FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE TRIGGER oi_scope BEFORE INSERT OR UPDATE ON public.offer_ideas FOR EACH ROW EXECUTE FUNCTION public.a19_scope();

CREATE TABLE public.idea_feedback (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE, workspace_id uuid NOT NULL REFERENCES public.workspaces(id), idea_id uuid NOT NULL REFERENCES public.offer_ideas(id) ON DELETE CASCADE, user_id uuid NOT NULL DEFAULT auth.uid(), kind text NOT NULL CHECK (kind IN ('ok','nao_ok','up','down','undo')), reason text, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.idea_feedback TO authenticated; GRANT ALL ON public.idea_feedback TO service_role;
ALTER TABLE public.idea_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY if_read ON public.idea_feedback FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY if_ins ON public.idea_feedback FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.can_write_project(project_id));
CREATE TRIGGER if_scope BEFORE INSERT ON public.idea_feedback FOR EACH ROW EXECUTE FUNCTION public.a19_scope();

CREATE TABLE public.taste_settings (project_id uuid PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE, workspace_id uuid NOT NULL REFERENCES public.workspaces(id), paused boolean NOT NULL DEFAULT false, reset_at timestamptz, forgotten text[] NOT NULL DEFAULT '{}', updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE ON public.taste_settings TO authenticated; GRANT ALL ON public.taste_settings TO service_role;
ALTER TABLE public.taste_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY ts_read ON public.taste_settings FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY ts_write ON public.taste_settings FOR ALL TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE TRIGGER ts_scope BEFORE INSERT OR UPDATE ON public.taste_settings FOR EACH ROW EXECUTE FUNCTION public.a19_scope();