CREATE TABLE public.ninja_ai_chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  message_id text NOT NULL,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  parts jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, user_id, message_id)
);

GRANT SELECT, INSERT, DELETE ON public.ninja_ai_chat_messages TO authenticated;
GRANT ALL ON public.ninja_ai_chat_messages TO service_role;

ALTER TABLE public.ninja_ai_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY ninja_ai_chat_select_own ON public.ninja_ai_chat_messages FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.can_access_project(project_id));
CREATE POLICY ninja_ai_chat_insert_own ON public.ninja_ai_chat_messages FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.can_access_project(project_id));
CREATE POLICY ninja_ai_chat_delete_own ON public.ninja_ai_chat_messages FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND public.can_access_project(project_id));

CREATE INDEX ninja_ai_chat_messages_owner_idx ON public.ninja_ai_chat_messages(project_id, user_id, created_at);