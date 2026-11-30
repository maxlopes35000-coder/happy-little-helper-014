-- Serialize OAuth refreshes before any provider call. This migration is branch-only
-- until explicitly reviewed and applied to the remote database.
ALTER TABLE public.integration_connections
  ADD COLUMN IF NOT EXISTS refresh_lock_owner uuid,
  ADD COLUMN IF NOT EXISTS refresh_lock_expires_at timestamptz;

CREATE INDEX IF NOT EXISTS integration_connections_refresh_lease_idx
  ON public.integration_connections (refresh_lock_expires_at)
  WHERE refresh_lock_owner IS NOT NULL;

CREATE OR REPLACE FUNCTION public.ninja_claim_integration_refresh(
  _connection_id uuid,
  _lock_owner uuid,
  _lease_seconds integer DEFAULT 60
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  claimed_id uuid;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'service_role_required';
  END IF;

  IF _lock_owner IS NULL THEN
    RAISE EXCEPTION 'lock_owner_required';
  END IF;

  UPDATE public.integration_connections
  SET refresh_lock_owner = _lock_owner,
      refresh_lock_expires_at = now() + make_interval(secs => LEAST(120, GREATEST(30, COALESCE(_lease_seconds, 60)))),
      updated_at = now()
  WHERE id = _connection_id
    AND status = 'connected'
    AND refresh_token_ciphertext IS NOT NULL
    AND (
      refresh_lock_owner IS NULL
      OR refresh_lock_expires_at IS NULL
      OR refresh_lock_expires_at <= now()
    )
  RETURNING id INTO claimed_id;

  RETURN claimed_id IS NOT NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.ninja_claim_integration_refresh(uuid, uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ninja_claim_integration_refresh(uuid, uuid, integer) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ninja_claim_integration_refresh(uuid, uuid, integer) TO service_role;
