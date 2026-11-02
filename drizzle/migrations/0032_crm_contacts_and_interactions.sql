ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS stage text NOT NULL DEFAULT 'lead',
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS consent_status text NOT NULL DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS consent_source text,
  ADD COLUMN IF NOT EXISTS consent_at timestamptz,
  ADD COLUMN IF NOT EXISTS entry_mode text NOT NULL DEFAULT 'MANUAL',
  ADD COLUMN IF NOT EXISTS created_by uuid,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.customers
  ADD CONSTRAINT customers_stage_check CHECK (stage IN ('lead','qualified','proposal','won','lost')),
  ADD CONSTRAINT customers_consent_check CHECK (consent_status IN ('unknown','granted','revoked')),
  ADD CONSTRAINT customers_entry_mode_check CHECK (entry_mode IN ('MANUAL','CHECKOUT','IMPORT')),
  ADD CONSTRAINT customers_notes_len CHECK (notes IS NULL OR char_length(notes) <= 2000),
  ADD CONSTRAINT customers_tags_max CHECK (cardinality(tags) <= 20),
  ADD CONSTRAINT customers_phone_len CHECK (phone IS NULL OR char_length(phone) <= 40);

CREATE UNIQUE INDEX IF NOT EXISTS customers_project_email_uq ON public.customers (project_id, lower(email)) WHERE email IS NOT NULL;

CREATE OR REPLACE FUNCTION public.customers_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.project_id := OLD.project_id;
    NEW.entry_mode := OLD.entry_mode;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  ELSE
    NEW.created_by := auth.uid();
    IF auth.uid() IS NULL THEN
      IF NEW.entry_mode IS DISTINCT FROM 'IMPORT' THEN NEW.entry_mode := 'CHECKOUT'; END IF;
    ELSE
      IF NEW.entry_mode IS DISTINCT FROM 'IMPORT' THEN NEW.entry_mode := 'MANUAL'; END IF;
    END IF;
  END IF;

  NEW.email := nullif(lower(btrim(coalesce(NEW.email, ''))), '');
  NEW.name := nullif(btrim(coalesce(NEW.name, '')), '');
  NEW.phone := nullif(btrim(coalesce(NEW.phone, '')), '');
  NEW.notes := nullif(btrim(coalesce(NEW.notes, '')), '');
  NEW.consent_source := nullif(btrim(coalesce(NEW.consent_source, '')), '');

  IF NEW.email IS NOT NULL AND NEW.email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' THEN
    RAISE EXCEPTION 'invalid_email';
  END IF;
  IF NEW.name IS NULL AND NEW.email IS NULL THEN
    RAISE EXCEPTION 'contact_identity_required';
  END IF;

  IF NEW.consent_status = 'granted' THEN
    IF NEW.consent_source IS NULL THEN RAISE EXCEPTION 'consent_source_required'; END IF;
    IF TG_OP = 'INSERT' OR OLD.consent_status IS DISTINCT FROM 'granted' THEN NEW.consent_at := now();
    ELSE NEW.consent_at := OLD.consent_at; END IF;
  ELSIF NEW.consent_status = 'revoked' THEN
    IF TG_OP = 'INSERT' OR OLD.consent_status IS DISTINCT FROM 'revoked' THEN NEW.consent_at := now();
    ELSE NEW.consent_at := OLD.consent_at; END IF;
  ELSE
    NEW.consent_at := NULL;
    NEW.consent_source := NULL;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS customers_fill ON public.customers;
CREATE TRIGGER customers_fill BEFORE INSERT OR UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.customers_fill();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;

DROP POLICY IF EXISTS cu_all ON public.customers;
CREATE POLICY customers_read ON public.customers FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY customers_insert ON public.customers FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY customers_update ON public.customers FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY customers_delete ON public.customers FOR DELETE TO authenticated USING (public.can_write_project(project_id));

CREATE TABLE public.customer_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('note','call','email','whatsapp','meeting','other')),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_interactions TO authenticated;
GRANT ALL ON public.customer_interactions TO service_role;

ALTER TABLE public.customer_interactions ENABLE ROW LEVEL SECURITY;

CREATE INDEX customer_interactions_customer_idx ON public.customer_interactions (customer_id, occurred_at DESC);
CREATE INDEX customer_interactions_project_idx ON public.customer_interactions (project_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.customer_interactions_fill()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.customer_id := OLD.customer_id;
    NEW.project_id := OLD.project_id;
    NEW.created_by := OLD.created_by;
    NEW.created_at := OLD.created_at;
  ELSE
    SELECT c.project_id INTO NEW.project_id FROM public.customers c WHERE c.id = NEW.customer_id;
    IF NEW.project_id IS NULL THEN RAISE EXCEPTION 'contact_not_found'; END IF;
    NEW.created_by := auth.uid();
  END IF;
  NEW.body := btrim(NEW.body);
  IF NEW.occurred_at > now() + interval '5 minutes' THEN RAISE EXCEPTION 'occurred_at_in_future'; END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER customer_interactions_fill BEFORE INSERT OR UPDATE ON public.customer_interactions FOR EACH ROW EXECUTE FUNCTION public.customer_interactions_fill();

CREATE POLICY customer_interactions_read ON public.customer_interactions FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY customer_interactions_insert ON public.customer_interactions FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY customer_interactions_update ON public.customer_interactions FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));
CREATE POLICY customer_interactions_delete ON public.customer_interactions FOR DELETE TO authenticated USING (public.can_write_project(project_id));