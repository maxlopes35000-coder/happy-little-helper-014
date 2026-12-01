-- NINJA PROMAX — Atomic lease for OAuth refresh (rotating refresh tokens: Canva, Klaviyo, TikTok…)
-- STATUS: APLICADO EM 2026-12-01 em drizzle/migrations/0068_oauth_refresh_atomic_lease.sql
-- com autorização do dono e validado no PostgreSQL real. Mantido aqui apenas como referência histórica.
-- Idempotente e aditivo: não apaga nem altera dados existentes.
--
-- Por quê: dois workers renovando a mesma conexão ao mesmo tempo gastam o mesmo refresh token.
-- Em provedores com rotação, o segundo uso invalida a conexão. A lease é adquirida por um único
-- UPDATE ... WHERE ... RETURNING (atômico sob o lock de linha do PostgreSQL) ANTES da chamada externa.

alter table public.integration_connections
  add column if not exists refresh_lock_owner text,
  add column if not exists refresh_lock_expires_at timestamptz;

create index if not exists integration_connections_refresh_lock_idx
  on public.integration_connections (refresh_lock_expires_at)
  where refresh_lock_owner is not null;

-- Adquire a lease. 0 linhas = outro worker tem lease válida, conexão inelegível ou inexistente.
create or replace function public.ninja_claim_integration_refresh(
  p_connection_id uuid,
  p_owner text,
  p_lease_seconds integer default 60
)
returns table (
  id uuid,
  project_id uuid,
  organization_id uuid,
  provider_id text,
  created_by uuid,
  status text,
  refresh_attempts integer,
  refresh_lock_expires_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
begin
  if p_connection_id is null then
    raise exception 'connection_id_required' using errcode = '22023';
  end if;
  if p_owner is null or length(p_owner) < 8 or length(p_owner) > 128 then
    raise exception 'invalid_lease_owner' using errcode = '22023';
  end if;
  if p_lease_seconds is null or p_lease_seconds < 10 or p_lease_seconds > 300 then
    raise exception 'invalid_lease_seconds' using errcode = '22023';
  end if;

  return query
  update public.integration_connections as c
     set refresh_lock_owner = p_owner,
         refresh_lock_expires_at = now() + make_interval(secs => p_lease_seconds),
         sync_status = 'running',
         updated_at = now()
   where c.id = p_connection_id
     and c.status in ('connected', 'error')
     and c.refresh_token_ciphertext is not null
     and (c.refresh_lock_owner is null or c.refresh_lock_expires_at is null or c.refresh_lock_expires_at <= now())
  returning c.id, c.project_id, c.organization_id, c.provider_id, c.created_by,
            c.status, c.refresh_attempts, c.refresh_lock_expires_at;
end;
$$;

-- Libera a lease somente se ainda pertence ao worker informado.
create or replace function public.ninja_release_integration_refresh(
  p_connection_id uuid,
  p_owner text
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_released integer;
begin
  update public.integration_connections as c
     set refresh_lock_owner = null,
         refresh_lock_expires_at = null,
         updated_at = now()
   where c.id = p_connection_id
     and c.refresh_lock_owner = p_owner;
  get diagnostics v_released = row_count;
  return v_released > 0;
end;
$$;

-- Só o servidor (service_role) executa; navegador e usuários logados nunca.
revoke all on function public.ninja_claim_integration_refresh(uuid, text, integer) from public, anon, authenticated;
revoke all on function public.ninja_release_integration_refresh(uuid, text) from public, anon, authenticated;
grant execute on function public.ninja_claim_integration_refresh(uuid, text, integer) to service_role;
grant execute on function public.ninja_release_integration_refresh(uuid, text) to service_role;
