CREATE TABLE public.organic_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  url text NOT NULL CHECK (url ~ '^https://' AND char_length(url) <= 500),
  niche text NOT NULL CHECK (char_length(niche) BETWEEN 1 AND 60),
  rules_note text CHECK (rules_note IS NULL OR char_length(rules_note) <= 500),
  allows_links boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, url)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organic_groups TO authenticated;
GRANT ALL ON public.organic_groups TO service_role;
ALTER TABLE public.organic_groups ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.organic_groups_fill() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN NEW.project_id := OLD.project_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  ELSE NEW.created_by := auth.uid(); NEW.created_at := now(); END IF;
  NEW.name := btrim(NEW.name); NEW.niche := lower(btrim(NEW.niche)); NEW.url := btrim(NEW.url);
  RETURN NEW;
END $$;
CREATE TRIGGER organic_groups_fill BEFORE INSERT OR UPDATE ON public.organic_groups FOR EACH ROW EXECUTE FUNCTION public.organic_groups_fill();
CREATE POLICY organic_groups_read ON public.organic_groups FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY organic_groups_insert ON public.organic_groups FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY organic_groups_update ON public.organic_groups FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY organic_groups_delete ON public.organic_groups FOR DELETE TO authenticated USING (public.can_write_project(project_id));
ALTER TABLE public.distribution_posts ADD COLUMN organic_group_id uuid REFERENCES public.organic_groups(id) ON DELETE SET NULL;