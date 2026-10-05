create table if not exists public.payment_provider_setups (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  provider text not null check (provider in ('stripe','mercado_pago')),
  mode text not null default 'sandbox' check (mode in ('sandbox','production')),
  status text not null default 'not_configured' check (status in ('not_configured','ready_for_test','verified','disabled')),
  account_reference text,
  webhook_url text,
  notes text,
  required_secret_names text[] not null default '{}',
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, provider)
);
alter table public.payment_provider_setups enable row level security;
create policy payment_provider_setups_select on public.payment_provider_setups for select using (exists (select 1 from public.organization_members om where om.organization_id = (select p.organization_id from public.projects p where p.id = payment_provider_setups.project_id) and om.user_id = auth.uid()));
create policy payment_provider_setups_insert on public.payment_provider_setups for insert with check (exists (select 1 from public.organization_members om where om.organization_id = (select p.organization_id from public.projects p where p.id = payment_provider_setups.project_id) and om.user_id = auth.uid() and om.role in ('Owner','Admin','Manager')));
create policy payment_provider_setups_update on public.payment_provider_setups for update using (exists (select 1 from public.organization_members om where om.organization_id = (select p.organization_id from public.projects p where p.id = payment_provider_setups.project_id) and om.user_id = auth.uid() and om.role in ('Owner','Admin','Manager'))) with check (exists (select 1 from public.organization_members om where om.organization_id = (select p.organization_id from public.projects p where p.id = payment_provider_setups.project_id) and om.user_id = auth.uid() and om.role in ('Owner','Admin','Manager')));
