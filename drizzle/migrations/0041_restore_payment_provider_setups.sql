CREATE TABLE IF NOT EXISTS public.payment_provider_setups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('stripe','mercado_pago')),
  mode text NOT NULL DEFAULT 'sandbox' CHECK (mode IN ('sandbox','production')),
  status text NOT NULL DEFAULT 'not_configured' CHECK (status IN ('not_configured','ready_for_test','verified','disabled')),
  account_reference text,
  webhook_url text,
  notes text,
  required_secret_names text[] NOT NULL DEFAULT '{}',
  last_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, provider)
);

GRANT SELECT, INSERT, UPDATE ON public.payment_provider_setups TO authenticated;
GRANT ALL ON public.payment_provider_setups TO service_role;

ALTER TABLE public.payment_provider_setups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS payment_provider_setups_select ON public.payment_provider_setups;
DROP POLICY IF EXISTS payment_provider_setups_insert ON public.payment_provider_setups;
DROP POLICY IF EXISTS payment_provider_setups_update ON public.payment_provider_setups;

CREATE POLICY payment_provider_setups_select ON public.payment_provider_setups
  FOR SELECT TO authenticated USING (public.can_access_project(project_id));
CREATE POLICY payment_provider_setups_insert ON public.payment_provider_setups
  FOR INSERT TO authenticated WITH CHECK (public.can_write_project(project_id));
CREATE POLICY payment_provider_setups_update ON public.payment_provider_setups
  FOR UPDATE TO authenticated USING (public.can_write_project(project_id)) WITH CHECK (public.can_write_project(project_id));

-- Verification status is never set from the browser: only the server may mark a provider verified.
CREATE OR REPLACE FUNCTION public.payment_provider_setups_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at := now();
  IF current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role'
     AND coalesce(auth.role(), '') <> 'service_role' THEN
    IF NEW.status = 'verified' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'verified') THEN
      NEW.status := 'ready_for_test';
    END IF;
    IF TG_OP = 'INSERT' OR NEW.last_verified_at IS DISTINCT FROM OLD.last_verified_at THEN
      NEW.last_verified_at := CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.last_verified_at END;
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS payment_provider_setups_guard ON public.payment_provider_setups;
CREATE TRIGGER payment_provider_setups_guard BEFORE INSERT OR UPDATE ON public.payment_provider_setups
  FOR EACH ROW EXECUTE FUNCTION public.payment_provider_setups_guard();