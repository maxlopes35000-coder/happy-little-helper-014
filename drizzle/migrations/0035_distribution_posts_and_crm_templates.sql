-- ───────────── Publishing queue (manual posting to own channels and third-party groups) ─────────────
CREATE TABLE public.distribution_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('instagram','facebook_page','tiktok','youtube','linkedin','x','pinterest','telegram_channel','email_list','blog','whatsapp_group','telegram_group','facebook_group','forum','other')),
  channel_kind text NOT NULL DEFAULT 'own' CHECK (channel_kind IN ('own','third_party')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  link_url text CHECK (link_url IS NULL OR (link_url ~ '^https://' AND char_length(link_url) <= 2000)),
  final_url text CHECK (final_url IS NULL OR (final_url ~ '^https://' AND char_length(final_url) <= 2500)),
  utm_campaign text CHECK (utm_campaign IS NULL OR char_length(utm_campaign) <= 80),
  creator_asset_id uuid REFERENCES public.creator_assets(id) ON DELETE SET NULL,
  scheduled_for timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','published','canceled')),
  published_at timestamptz,
  published_url text CHECK (published_url IS NULL OR (published_url ~ '^https://' AND char_length(published_url) <= 2000)),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.distribution_posts TO authenticated;
GRANT ALL ON public.distribution_posts TO service_role;
ALTER TABLE public.distribution_posts ENABLE ROW LEVEL SECURITY;
CREATE INDEX distribution_posts_project_idx ON public.distribution_posts (project_id, scheduled_for);

CREATE OR REPLACE FUNCTION public.distribution_posts_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE asset_project uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
  END IF;
  NEW.channel_kind := CASE WHEN NEW.channel IN ('whatsapp_group','telegram_group','facebook_group','forum') THEN 'third_party' ELSE 'own' END;
  NEW.body := btrim(NEW.body);
  NEW.utm_campaign := nullif(btrim(coalesce(NEW.utm_campaign, '')), '');
  IF NEW.creator_asset_id IS NOT NULL THEN
    SELECT a.project_id INTO asset_project FROM public.creator_assets a WHERE a.id = NEW.creator_asset_id;
    IF asset_project IS DISTINCT FROM NEW.project_id THEN RAISE EXCEPTION 'asset_not_in_project'; END IF;
  END IF;
  IF NEW.status = 'scheduled' AND NEW.scheduled_for IS NULL THEN RAISE EXCEPTION 'schedule_required'; END IF;
  IF NEW.status = 'published' THEN
    IF NEW.published_url IS NULL AND NEW.channel_kind = 'own' AND NEW.channel NOT IN ('email_list') THEN RAISE EXCEPTION 'published_url_required'; END IF;
    IF TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published' THEN NEW.published_at := now(); ELSE NEW.published_at := OLD.published_at; END IF;
  ELSE
    NEW.published_at := NULL;
    NEW.published_url := NULL;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER distribution_posts_fill BEFORE INSERT OR UPDATE ON public.distribution_posts FOR EACH ROW EXECUTE FUNCTION public.distribution_posts_fill();

CREATE POLICY distribution_posts_read ON public.distribution_posts FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY distribution_posts_insert ON public.distribution_posts FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY distribution_posts_update ON public.distribution_posts FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY distribution_posts_delete ON public.distribution_posts FOR DELETE TO authenticated USING (public.can_write_project(project_id));

-- ───────────── CRM message templates (sent by the person, never by the app) ─────────────
CREATE TABLE public.crm_message_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  channel text NOT NULL CHECK (channel IN ('email','whatsapp')),
  subject text CHECK (subject IS NULL OR char_length(subject) <= 150),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crm_message_templates TO authenticated;
GRANT ALL ON public.crm_message_templates TO service_role;
ALTER TABLE public.crm_message_templates ENABLE ROW LEVEL SECURITY;
CREATE INDEX crm_message_templates_project_idx ON public.crm_message_templates (project_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.crm_message_templates_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid(); NEW.created_at := now();
  END IF;
  NEW.name := btrim(NEW.name);
  NEW.body := btrim(NEW.body);
  NEW.subject := CASE WHEN NEW.channel = 'email' THEN nullif(btrim(coalesce(NEW.subject, '')), '') ELSE NULL END;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER crm_message_templates_fill BEFORE INSERT OR UPDATE ON public.crm_message_templates FOR EACH ROW EXECUTE FUNCTION public.crm_message_templates_fill();

CREATE POLICY crm_message_templates_read ON public.crm_message_templates FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY crm_message_templates_insert ON public.crm_message_templates FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY crm_message_templates_update ON public.crm_message_templates FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY crm_message_templates_delete ON public.crm_message_templates FOR DELETE TO authenticated USING (public.can_write_project(project_id));
