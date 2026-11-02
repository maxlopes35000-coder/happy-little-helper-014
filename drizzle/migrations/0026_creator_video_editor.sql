-- Video editor: timeline saved with the creator project; media files live in the private creator-media bucket under <project_id>/...
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS timeline jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS aspect text NOT NULL DEFAULT '9:16';
ALTER TABLE public.creator_projects DROP CONSTRAINT IF EXISTS creator_projects_aspect_check;
ALTER TABLE public.creator_projects ADD CONSTRAINT creator_projects_aspect_check CHECK (aspect IN ('9:16','1:1','4:5','16:9'));
ALTER TABLE public.creator_projects DROP CONSTRAINT IF EXISTS creator_projects_timeline_size;
ALTER TABLE public.creator_projects ADD CONSTRAINT creator_projects_timeline_size CHECK (pg_column_size(timeline) < 500000);
ALTER TABLE public.creator_assets DROP CONSTRAINT IF EXISTS creator_assets_storage_path_scope;
ALTER TABLE public.creator_assets ADD CONSTRAINT creator_assets_storage_path_scope CHECK (storage_path IS NULL OR storage_path LIKE project_id::text || '/%') NOT VALID;

-- Viewers can read but not change creative work.
DROP POLICY IF EXISTS creator_projects_members_can_access ON public.creator_projects;
CREATE POLICY creator_projects_read ON public.creator_projects FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY creator_projects_insert ON public.creator_projects FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY creator_projects_update ON public.creator_projects FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY creator_projects_delete ON public.creator_projects FOR DELETE TO authenticated USING (public.can_write_project(project_id));

DROP POLICY IF EXISTS creator_assets_members_can_access ON public.creator_assets;
CREATE POLICY creator_assets_read ON public.creator_assets FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY creator_assets_insert ON public.creator_assets FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY creator_assets_update ON public.creator_assets FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY creator_assets_delete ON public.creator_assets FOR DELETE TO authenticated USING (public.can_write_project(project_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.creator_projects, public.creator_assets TO authenticated;

-- Storage: first path segment is the project id.
CREATE OR REPLACE FUNCTION public.creator_media_project(_name text)
RETURNS uuid LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN split_part(_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN split_part(_name, '/', 1)::uuid ELSE NULL END
$$;
GRANT EXECUTE ON FUNCTION public.creator_media_project(text) TO authenticated;

DROP POLICY IF EXISTS creator_media_read ON storage.objects;
DROP POLICY IF EXISTS creator_media_insert ON storage.objects;
DROP POLICY IF EXISTS creator_media_update ON storage.objects;
DROP POLICY IF EXISTS creator_media_delete ON storage.objects;
CREATE POLICY creator_media_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'creator-media' AND public.can_access_project(public.creator_media_project(name)));
CREATE POLICY creator_media_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'creator-media' AND public.can_write_project(public.creator_media_project(name)));
CREATE POLICY creator_media_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'creator-media' AND public.can_write_project(public.creator_media_project(name)));
CREATE POLICY creator_media_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'creator-media' AND public.can_write_project(public.creator_media_project(name)));