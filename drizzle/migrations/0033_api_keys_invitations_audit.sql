-- ───────────── API keys ─────────────
CREATE TABLE public.ninja_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  key_prefix text NOT NULL CHECK (key_prefix ~ '^ninja_live_[A-Za-z0-9_-]{5}$'),
  key_hash text NOT NULL UNIQUE CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  scopes text[] NOT NULL CHECK (cardinality(scopes) BETWEEN 1 AND 6 AND scopes <@ ARRAY['events:write','metrics:read','orders:read','campaigns:read','attribution:read','products:read']::text[]),
  expires_at timestamptz,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.ninja_api_keys TO authenticated;
GRANT ALL ON public.ninja_api_keys TO service_role;
ALTER TABLE public.ninja_api_keys ENABLE ROW LEVEL SECURITY;
CREATE INDEX ninja_api_keys_project_idx ON public.ninja_api_keys (project_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.ninja_api_keys_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_by := auth.uid();
    NEW.revoked_at := NULL;
    NEW.last_used_at := NULL;
    NEW.created_at := now();
    NEW.name := btrim(NEW.name);
    IF NEW.expires_at IS NOT NULL AND NEW.expires_at <= now() THEN RAISE EXCEPTION 'expires_in_past'; END IF;
  ELSE
    NEW.project_id := OLD.project_id; NEW.name := OLD.name; NEW.key_prefix := OLD.key_prefix; NEW.key_hash := OLD.key_hash;
    NEW.scopes := OLD.scopes; NEW.expires_at := OLD.expires_at; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    IF OLD.revoked_at IS NOT NULL THEN NEW.revoked_at := OLD.revoked_at; END IF;
    IF auth.uid() IS NOT NULL THEN NEW.last_used_at := OLD.last_used_at; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER ninja_api_keys_fill BEFORE INSERT OR UPDATE ON public.ninja_api_keys FOR EACH ROW EXECUTE FUNCTION public.ninja_api_keys_fill();

CREATE POLICY ninja_api_keys_read ON public.ninja_api_keys FOR SELECT TO authenticated USING (public.can_write_project(project_id));
CREATE POLICY ninja_api_keys_insert ON public.ninja_api_keys FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY ninja_api_keys_update ON public.ninja_api_keys FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));

CREATE TABLE public.ninja_api_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  api_key_id uuid REFERENCES public.ninja_api_keys(id) ON DELETE SET NULL,
  request_id text NOT NULL,
  method text NOT NULL,
  resource text NOT NULL,
  response_status integer NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ninja_api_audit TO authenticated;
GRANT ALL ON public.ninja_api_audit TO service_role;
ALTER TABLE public.ninja_api_audit ENABLE ROW LEVEL SECURITY;
CREATE INDEX ninja_api_audit_project_idx ON public.ninja_api_audit (project_id, occurred_at DESC);
CREATE POLICY ninja_api_audit_read ON public.ninja_api_audit FOR SELECT TO authenticated USING (public.can_write_project(project_id));

CREATE TABLE public.ninja_api_idempotency (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  idempotency_key text NOT NULL CHECK (char_length(idempotency_key) BETWEEN 1 AND 256),
  request_hash text NOT NULL,
  response_status integer NOT NULL,
  response_body jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, idempotency_key)
);
GRANT ALL ON public.ninja_api_idempotency TO service_role;
ALTER TABLE public.ninja_api_idempotency ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX IF NOT EXISTS tracking_events_project_event_uq ON public.tracking_events (project_id, event_id);

-- ───────────── Team invitations ─────────────
CREATE TABLE public.organization_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  role public.app_role NOT NULL,
  token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by uuid,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days',
  accepted_at timestamptz,
  accepted_by uuid,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.organization_invitations TO authenticated;
GRANT ALL ON public.organization_invitations TO service_role;
ALTER TABLE public.organization_invitations ENABLE ROW LEVEL SECURITY;
CREATE INDEX organization_invitations_org_idx ON public.organization_invitations (organization_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.organization_invitations_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.email := lower(btrim(NEW.email));
    IF NEW.email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN RAISE EXCEPTION 'invalid_email'; END IF;
    IF NEW.role = 'Owner' THEN RAISE EXCEPTION 'owner_not_invitable'; END IF;
    NEW.invited_by := auth.uid();
    NEW.accepted_at := NULL; NEW.accepted_by := NULL; NEW.revoked_at := NULL;
    NEW.created_at := now();
    NEW.expires_at := least(greatest(coalesce(NEW.expires_at, now() + interval '7 days'), now() + interval '1 hour'), now() + interval '30 days');
  ELSE
    NEW.organization_id := OLD.organization_id; NEW.email := OLD.email; NEW.role := OLD.role; NEW.token_hash := OLD.token_hash;
    NEW.invited_by := OLD.invited_by; NEW.expires_at := OLD.expires_at; NEW.created_at := OLD.created_at;
    IF OLD.revoked_at IS NOT NULL THEN NEW.revoked_at := OLD.revoked_at; END IF;
    IF coalesce(current_setting('app.invite_accept', true), 'off') <> 'on' THEN
      NEW.accepted_at := OLD.accepted_at; NEW.accepted_by := OLD.accepted_by;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER organization_invitations_fill BEFORE INSERT OR UPDATE ON public.organization_invitations FOR EACH ROW EXECUTE FUNCTION public.organization_invitations_fill();

CREATE POLICY organization_invitations_read ON public.organization_invitations FOR SELECT TO authenticated USING (public.has_org_role(organization_id, ARRAY['Owner','Admin']::public.app_role[]));
CREATE POLICY organization_invitations_insert ON public.organization_invitations FOR INSERT TO authenticated WITH CHECK (public.has_org_role(organization_id, ARRAY['Owner','Admin']::public.app_role[]));
CREATE POLICY organization_invitations_update ON public.organization_invitations FOR UPDATE TO authenticated USING (public.has_org_role(organization_id, ARRAY['Owner','Admin']::public.app_role[])) WITH CHECK (public.has_org_role(organization_id, ARRAY['Owner','Admin']::public.app_role[]));

CREATE OR REPLACE FUNCTION public.accept_organization_invitation(_token text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'extensions' AS $$
DECLARE inv public.organization_invitations; uemail text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_authenticated'; END IF;
  IF _token IS NULL OR char_length(_token) < 20 OR char_length(_token) > 200 THEN RAISE EXCEPTION 'invite_not_found'; END IF;
  SELECT * INTO inv FROM public.organization_invitations WHERE token_hash = encode(extensions.digest(_token, 'sha256'), 'hex') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'invite_not_found'; END IF;
  IF inv.revoked_at IS NOT NULL THEN RAISE EXCEPTION 'invite_revoked'; END IF;
  IF inv.accepted_at IS NOT NULL THEN RAISE EXCEPTION 'invite_already_used'; END IF;
  IF inv.expires_at < now() THEN RAISE EXCEPTION 'invite_expired'; END IF;
  SELECT lower(u.email) INTO uemail FROM auth.users u WHERE u.id = auth.uid();
  IF uemail IS DISTINCT FROM inv.email THEN RAISE EXCEPTION 'invite_email_mismatch'; END IF;
  INSERT INTO public.organization_members (organization_id, user_id, role)
    VALUES (inv.organization_id, auth.uid(), inv.role)
    ON CONFLICT (organization_id, user_id) DO NOTHING;
  PERFORM set_config('app.invite_accept', 'on', true);
  UPDATE public.organization_invitations SET accepted_at = now(), accepted_by = auth.uid() WHERE id = inv.id;
  PERFORM set_config('app.invite_accept', 'off', true);
  RETURN inv.organization_id;
END $$;
REVOKE ALL ON FUNCTION public.accept_organization_invitation(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_organization_invitation(text) TO authenticated;

-- Team directory: e-mails only for Owner/Admin
CREATE OR REPLACE FUNCTION public.organization_member_directory(_org uuid)
RETURNS TABLE (member_id uuid, user_id uuid, role public.app_role, email text, full_name text, joined_at timestamptz, is_me boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT m.id, m.user_id, m.role,
         CASE WHEN public.has_org_role(_org, ARRAY['Owner','Admin']::public.app_role[]) OR m.user_id = auth.uid() THEN u.email::text ELSE NULL END,
         p.full_name, m.created_at, m.user_id = auth.uid()
  FROM public.organization_members m
  LEFT JOIN auth.users u ON u.id = m.user_id
  LEFT JOIN public.profiles p ON p.id = m.user_id
  WHERE m.organization_id = _org AND public.is_org_member(_org)
  ORDER BY m.created_at;
$$;
REVOKE ALL ON FUNCTION public.organization_member_directory(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.organization_member_directory(uuid) TO authenticated;

-- Owner protection on memberships
CREATE OR REPLACE FUNCTION public.organization_members_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE org uuid; touches_owner boolean; owners int;
BEGIN
  IF TG_OP = 'INSERT' THEN
    org := NEW.organization_id; touches_owner := NEW.role = 'Owner';
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.organization_id := OLD.organization_id; NEW.user_id := OLD.user_id; NEW.created_at := OLD.created_at;
    org := OLD.organization_id; touches_owner := (NEW.role = 'Owner' OR OLD.role = 'Owner') AND NEW.role IS DISTINCT FROM OLD.role;
  ELSE
    org := OLD.organization_id; touches_owner := OLD.role = 'Owner';
  END IF;

  IF auth.uid() IS NOT NULL AND touches_owner THEN
    -- the very first membership of a new organization is its creator
    IF NOT (TG_OP = 'INSERT' AND NOT EXISTS (SELECT 1 FROM public.organization_members WHERE organization_id = org))
       AND NOT public.has_org_role(org, ARRAY['Owner']::public.app_role[]) THEN
      RAISE EXCEPTION 'only_owner_can_manage_owners';
    END IF;
  END IF;

  IF auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.organizations WHERE id = org)
     AND ((TG_OP = 'DELETE' AND OLD.role = 'Owner') OR (TG_OP = 'UPDATE' AND OLD.role = 'Owner' AND NEW.role <> 'Owner')) THEN
    SELECT count(*) INTO owners FROM public.organization_members WHERE organization_id = org AND role = 'Owner' AND id <> OLD.id;
    IF owners = 0 THEN RAISE EXCEPTION 'last_owner_required'; END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER organization_members_guard BEFORE INSERT OR UPDATE OR DELETE ON public.organization_members FOR EACH ROW EXECUTE FUNCTION public.organization_members_guard();

-- ───────────── Audit trail ─────────────
CREATE TABLE public.audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  project_id uuid,
  actor_user_id uuid,
  action text NOT NULL CHECK (action IN ('insert','update','delete')),
  target_table text NOT NULL,
  target_id uuid,
  changed_fields text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.audit_events TO authenticated;
GRANT ALL ON public.audit_events TO service_role;
ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;
CREATE INDEX audit_events_org_idx ON public.audit_events (organization_id, created_at DESC);
CREATE POLICY audit_events_read ON public.audit_events FOR SELECT TO authenticated USING (public.has_org_role(organization_id, ARRAY['Owner','Admin']::public.app_role[]));

CREATE OR REPLACE FUNCTION public.audit_log_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE o jsonb; n jsonb; r jsonb; org uuid; proj uuid; fields text[] := '{}'; k text;
BEGIN
  IF TG_OP IN ('UPDATE','DELETE') THEN o := to_jsonb(OLD); END IF;
  IF TG_OP IN ('INSERT','UPDATE') THEN n := to_jsonb(NEW); END IF;
  r := coalesce(n, o);
  proj := nullif(r->>'project_id', '')::uuid;
  org := nullif(r->>'organization_id', '')::uuid;
  IF org IS NULL AND proj IS NOT NULL THEN SELECT p.organization_id INTO org FROM public.projects p WHERE p.id = proj; END IF;
  IF org IS NULL THEN RETURN NULL; END IF;
  IF TG_OP = 'UPDATE' THEN
    FOR k IN SELECT jsonb_object_keys(n) LOOP
      IF k NOT IN ('updated_at','last_used_at','last_verified_at','last_sync_at','next_refresh_at','last_refresh_at','refresh_attempts','sync_status')
         AND (o->k) IS DISTINCT FROM (n->k) THEN fields := fields || k; END IF;
    END LOOP;
    IF cardinality(fields) = 0 THEN RETURN NULL; END IF;
  END IF;
  INSERT INTO public.audit_events (organization_id, project_id, actor_user_id, action, target_table, target_id, changed_fields)
  VALUES (org, proj, auth.uid(), lower(TG_OP), TG_TABLE_NAME, nullif(r->>'id', '')::uuid, fields);
  RETURN NULL;
END $$;

CREATE TRIGGER audit_organization_members AFTER INSERT OR UPDATE OR DELETE ON public.organization_members FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();
CREATE TRIGGER audit_organization_invitations AFTER INSERT OR UPDATE ON public.organization_invitations FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();
CREATE TRIGGER audit_ninja_api_keys AFTER INSERT OR UPDATE ON public.ninja_api_keys FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();
CREATE TRIGGER audit_products_update AFTER UPDATE OF price_cents, cost_cents, status ON public.products FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();
CREATE TRIGGER audit_products_delete AFTER DELETE ON public.products FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();
CREATE TRIGGER audit_customers_delete AFTER DELETE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();
CREATE TRIGGER audit_integration_connections_change AFTER INSERT OR DELETE ON public.integration_connections FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();
CREATE TRIGGER audit_integration_connections_status AFTER UPDATE OF status ON public.integration_connections FOR EACH ROW EXECUTE FUNCTION public.audit_log_change();