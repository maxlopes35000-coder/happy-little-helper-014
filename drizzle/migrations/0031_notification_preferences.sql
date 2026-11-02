CREATE TABLE public.notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  category text NOT NULL CHECK (category IN ('desempenho','conversao','rastreamento','ia','outros')),
  panel boolean NOT NULL DEFAULT true,
  min_severity text NOT NULL DEFAULT 'info' CHECK (min_severity IN ('info','warning','critical')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, user_id, category)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_preferences TO authenticated;
GRANT ALL ON public.notification_preferences TO service_role;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

-- Each person only sees and changes their own choices, and only in projects they can access.
CREATE POLICY notification_preferences_select ON public.notification_preferences FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.can_access_project(project_id));
CREATE POLICY notification_preferences_insert ON public.notification_preferences FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.can_access_project(project_id));
CREATE POLICY notification_preferences_update ON public.notification_preferences FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND public.can_access_project(project_id))
  WITH CHECK (user_id = auth.uid() AND public.can_access_project(project_id));
CREATE POLICY notification_preferences_delete ON public.notification_preferences FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND public.can_access_project(project_id));

-- The owner is always the caller; clients never choose whose preference it is.
CREATE OR REPLACE FUNCTION public.notification_preferences_fill()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.user_id := auth.uid();
  NEW.updated_at := now();
  IF TG_OP = 'UPDATE' THEN NEW.project_id := OLD.project_id; NEW.created_at := OLD.created_at; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER notification_preferences_fill BEFORE INSERT OR UPDATE ON public.notification_preferences
FOR EACH ROW EXECUTE FUNCTION public.notification_preferences_fill();