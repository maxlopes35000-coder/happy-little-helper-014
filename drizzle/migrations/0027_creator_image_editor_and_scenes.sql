-- Creator Studio: image projects share creator_projects (kind) and AI scene jobs are tracked server-side.
ALTER TABLE public.creator_projects ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'video';
ALTER TABLE public.creator_projects DROP CONSTRAINT IF EXISTS creator_projects_kind_check;
ALTER TABLE public.creator_projects ADD CONSTRAINT creator_projects_kind_check CHECK (kind IN ('video','image'));

CREATE TABLE public.creator_scene_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  gateway_job_id text NOT NULL,
  prompt text NOT NULL CHECK (char_length(prompt) BETWEEN 3 AND 2000),
  aspect text NOT NULL CHECK (aspect IN ('9:16','16:9')),
  seconds integer NOT NULL CHECK (seconds BETWEEN 3 AND 10),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','in_progress','completed','failed')),
  progress integer NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  asset_id uuid REFERENCES public.creator_assets(id) ON DELETE SET NULL,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX creator_scene_jobs_project_idx ON public.creator_scene_jobs(project_id, created_at DESC);
GRANT SELECT ON public.creator_scene_jobs TO authenticated;
GRANT ALL ON public.creator_scene_jobs TO service_role;
ALTER TABLE public.creator_scene_jobs ENABLE ROW LEVEL SECURITY;
-- Read-only for members; rows are written only by the server after it checks can_write_project.
CREATE POLICY creator_scene_jobs_read ON public.creator_scene_jobs FOR SELECT TO authenticated USING (public.can_access_project(project_id));