-- C8 COMMERCE COMPLETO: base comercial idempotente + Trust + Members + Affiliates + físico/estoque + frete + imposto + câmbio + auditoria.
create schema if not exists private;

create or replace function private.can_manage_project(_project uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.projects p join public.organization_members m on m.organization_id = p.organization_id
    where p.id = _project and m.user_id = auth.uid() and m.role in ('Owner'::public.app_role,'Admin'::public.app_role,'Manager'::public.app_role));
$$;
revoke all on function private.can_manage_project(uuid) from public;
grant usage on schema private to authenticated;
grant execute on function private.can_manage_project(uuid) to authenticated;

-- ---------- base comercial (0013/0014 nunca aplicadas no banco real) ----------
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null, slug text not null,
  status text not null default 'draft' check (status in ('draft','active','archived')),
  price_cents integer not null check (price_cents >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  checkout_path text, payment_provider text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (project_id, slug)
);

alter table public.orders
  add column if not exists offer_id uuid references public.offers(id) on delete set null,
  add column if not exists payment_method text,
  add column if not exists billing_interval text,
  add column if not exists affiliate_id uuid,
  add column if not exists parent_order_id uuid references public.orders(id) on delete set null,
  add column if not exists paid_at timestamptz,
  add column if not exists checkout_completed_at timestamptz,
  add column if not exists visitor_id text,
  add column if not exists session_id text,
  add column if not exists click_id text,
  add column if not exists conversion_id text,
  add column if not exists payment_status text not null default 'pending',
  add column if not exists payment_metadata jsonb not null default '{}'::jsonb,
  add column if not exists checkout_idempotency_key text,
  add column if not exists sku_id uuid,
  add column if not exists quantity integer not null default 1 check (quantity > 0),
  add column if not exists buyer_currency text,
  add column if not exists fulfillment_status text not null default 'not_applicable';

create unique index if not exists orders_provider_payment_unique
  on public.orders(payment_provider, provider_payment_id) where provider_payment_id is not null;
create unique index if not exists orders_checkout_idem_unique
  on public.orders(project_id, checkout_idempotency_key) where checkout_idempotency_key is not null;
create unique index if not exists payment_webhook_events_provider_event_unique
  on public.payment_webhook_events(provider, provider_event_id);
comment on column public.payment_webhook_events.payload is 'Somente payload REDIGIDO (sem tokens, segredos, dados de cartão ou PII bruta).';

create table if not exists public.checkout_offer_steps (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  offer_id uuid not null references public.offers(id) on delete cascade,
  step_type text not null check (step_type in ('upsell','downsell')),
  step_order integer not null default 1 check (step_order > 0),
  target_offer_id uuid not null references public.offers(id) on delete cascade,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique(project_id, offer_id, step_type, step_order)
);

create table if not exists public.customer_subscriptions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  offer_id uuid references public.offers(id) on delete set null,
  provider text not null, provider_subscription_id text,
  status text not null default 'pending' check (status in ('pending','active','past_due','paused','cancelled','expired','failed')),
  currency text not null, amount_cents integer not null check (amount_cents > 0),
  interval text not null check (interval in ('week','month','quarter','year')),
  interval_count integer not null default 1 check (interval_count > 0),
  current_period_start timestamptz, current_period_end timestamptz,
  cancel_at_period_end boolean not null default false, cancelled_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(project_id, provider, provider_subscription_id)
);

create table if not exists public.customer_memberships (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  subscription_id uuid references public.customer_subscriptions(id) on delete set null,
  status text not null default 'active' check (status in ('active','paused','expired','revoked')),
  access_starts_at timestamptz not null default now(), access_ends_at timestamptz,
  revoked_reason text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(project_id, customer_id, product_id, order_id)
);

create table if not exists public.commerce_settings (
  project_id uuid primary key references public.projects(id) on delete cascade,
  seller_currency text check (seller_currency ~ '^[A-Z]{3}$'),
  affiliate_refund_window_days integer check (affiliate_refund_window_days between 0 and 365),
  updated_at timestamptz not null default now()
);
alter table public.products add column if not exists affiliate_refund_window_days integer check (affiliate_refund_window_days between 0 and 365);

create table if not exists public.affiliate_partners (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  name text not null, email text, code text not null check (code ~ '^[A-Za-z0-9_-]{3,40}$'),
  commission_type text not null default 'percentage' check (commission_type in ('percentage','fixed')),
  commission_value integer not null default 0 check (commission_value >= 0),
  status text not null default 'active' check (status in ('pending','active','paused','blocked')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(project_id, code),
  check (commission_type <> 'percentage' or commission_value <= 100)
);

create table if not exists public.affiliate_conversions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  affiliate_id uuid not null references public.affiliate_partners(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  commission_cents integer not null default 0 check (commission_cents >= 0),
  currency text,
  status text not null default 'pending' check (status in ('pending','approved','paid','reversed')),
  eligible_at timestamptz, approved_at timestamptz, paid_at timestamptz,
  payout_reference text, reversed_reason text,
  created_at timestamptz not null default now(),
  unique(project_id, affiliate_id, order_id),
  check (status <> 'paid' or (payout_reference is not null and paid_at is not null))
);

create table if not exists public.abandoned_carts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  offer_id uuid references public.offers(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  visitor_id text, session_id text, email text, currency text,
  amount_cents integer not null default 0 check (amount_cents >= 0),
  status text not null default 'open' check (status in ('open','recovered','expired','cancelled')),
  recovery_attempts integer not null default 0, last_recovery_at timestamptz,
  recovered_order_id uuid references public.orders(id) on delete set null,
  expires_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.checkout_sessions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  offer_id uuid not null references public.offers(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  visitor_id text, session_id text, affiliate_code text, country_code text, currency text, payment_method text,
  status text not null default 'started' check (status in ('started','payment_pending','paid','failed','expired','cancelled')),
  idempotency_key text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(project_id, idempotency_key)
);

-- ---------- Trust ----------
create table public.trust_policies (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  kind text not null check (kind in ('guarantee','refund','privacy','terms','shipping','other')),
  title text not null check (length(trim(title)) between 3 and 160),
  body text not null check (length(trim(body)) >= 40),
  period_days integer check (period_days between 0 and 3650),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  effective_from timestamptz, effective_until timestamptz, published_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (effective_until is null or effective_from is null or effective_until > effective_from)
);
create table public.trust_seals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  policy_id uuid not null references public.trust_policies(id) on delete restrict,
  product_id uuid references public.products(id) on delete cascade,
  label text not null check (length(trim(label)) between 2 and 80),
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- ---------- Físico / estoque ----------
create table public.physical_skus (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null check (sku ~ '^[A-Za-z0-9._-]{2,64}$'),
  price_cents integer not null check (price_cents >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  weight_grams integer check (weight_grams >= 0),
  stock_on_hand integer not null default 0 check (stock_on_hand >= 0),
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(project_id, sku)
);
alter table public.orders add constraint orders_sku_fk foreign key (sku_id) references public.physical_skus(id) on delete set null;
create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  sku_id uuid not null references public.physical_skus(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  kind text not null check (kind in ('adjustment','sale','return')),
  delta integer not null check (delta <> 0),
  reason text,
  actor_user_id uuid,
  created_at timestamptz not null default now()
);
create unique index stock_movements_order_kind_unique on public.stock_movements(order_id, sku_id, kind) where order_id is not null;

-- ---------- Frete / imposto / câmbio ----------
create table public.shipping_rules (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  region text, postal_prefix text check (postal_prefix is null or postal_prefix ~ '^[A-Za-z0-9-]{1,12}$'),
  method text not null check (length(trim(method)) between 2 and 60),
  min_weight_grams integer not null default 0 check (min_weight_grams >= 0),
  max_weight_grams integer check (max_weight_grams is null or max_weight_grams >= min_weight_grams),
  min_order_cents integer not null default 0 check (min_order_cents >= 0),
  max_order_cents integer check (max_order_cents is null or max_order_cents >= min_order_cents),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  price_cents integer not null check (price_cents >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.tax_rules (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  country_code text not null check (country_code ~ '^[A-Z]{2}$'),
  region text, name text not null check (length(trim(name)) between 2 and 80),
  rate_bps integer check (rate_bps between 0 and 10000),
  fixed_cents integer check (fixed_cents >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  min_order_cents integer not null default 0 check (min_order_cents >= 0),
  max_order_cents integer check (max_order_cents is null or max_order_cents >= min_order_cents),
  valid_from date not null, valid_until date check (valid_until is null or valid_until >= valid_from),
  source_note text not null check (length(trim(source_note)) >= 3),
  active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check ((rate_bps is not null) <> (fixed_cents is not null)),
  check (fixed_cents is null or currency is not null)
);
create table public.fx_rates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  base_currency text not null check (base_currency ~ '^[A-Z]{3}$'),
  quote_currency text not null check (quote_currency ~ '^[A-Z]{3}$'),
  rate numeric(20,10) not null check (rate > 0),
  source text not null check (length(trim(source)) >= 3),
  observed_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (base_currency <> quote_currency)
);

-- ---------- Auditoria ----------
create table public.commerce_audit_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  entity text not null, entity_id uuid, action text not null,
  origin text not null check (origin in ('verified_webhook','server_function','db_trigger','manager_rpc')),
  actor_user_id uuid,
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index commerce_audit_project_idx on public.commerce_audit_events(project_id, created_at desc);

-- ---------- Grants ----------
grant select on public.offers, public.checkout_offer_steps, public.customer_subscriptions, public.customer_memberships,
  public.affiliate_partners, public.affiliate_conversions, public.abandoned_carts, public.checkout_sessions,
  public.commerce_settings, public.trust_policies, public.trust_seals, public.physical_skus, public.stock_movements,
  public.shipping_rules, public.tax_rules, public.fx_rates, public.commerce_audit_events to authenticated;
grant insert, update, delete on public.offers, public.checkout_offer_steps, public.affiliate_partners, public.commerce_settings,
  public.trust_policies, public.trust_seals, public.shipping_rules, public.tax_rules, public.fx_rates to authenticated;
grant insert, update on public.physical_skus to authenticated;
grant all on public.offers, public.checkout_offer_steps, public.customer_subscriptions, public.customer_memberships,
  public.affiliate_partners, public.affiliate_conversions, public.abandoned_carts, public.checkout_sessions,
  public.commerce_settings, public.trust_policies, public.trust_seals, public.physical_skus, public.stock_movements,
  public.shipping_rules, public.tax_rules, public.fx_rates, public.commerce_audit_events to service_role;
revoke insert, update, delete on public.orders, public.customer_memberships, public.customer_subscriptions,
  public.affiliate_conversions, public.checkout_sessions, public.abandoned_carts, public.stock_movements,
  public.commerce_audit_events, public.payment_webhook_events from authenticated, anon;

-- ---------- RLS ----------
do $$ declare t text; begin
  foreach t in array array['offers','checkout_offer_steps','customer_subscriptions','customer_memberships','affiliate_partners',
    'affiliate_conversions','abandoned_carts','checkout_sessions','commerce_settings','trust_policies','trust_seals','physical_skus',
    'stock_movements','shipping_rules','tax_rules','fx_rates','commerce_audit_events'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t||'_select', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.can_access_project(project_id))', t||'_select', t);
  end loop;
  foreach t in array array['offers','checkout_offer_steps','affiliate_partners','commerce_settings','trust_policies','trust_seals',
    'shipping_rules','tax_rules','fx_rates'] loop
    execute format('drop policy if exists %I on public.%I', t||'_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (private.can_manage_project(project_id)) with check (private.can_manage_project(project_id))', t||'_write', t);
  end loop;
end $$;
create policy physical_skus_insert on public.physical_skus for insert to authenticated with check (private.can_manage_project(project_id) and stock_on_hand = 0);
create policy physical_skus_update on public.physical_skus for update to authenticated using (private.can_manage_project(project_id)) with check (private.can_manage_project(project_id));

-- ---------- Auditoria helper ----------
create or replace function private.commerce_audit(_project uuid, _entity text, _entity_id uuid, _action text, _origin text, _meta jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.commerce_audit_events(project_id, entity, entity_id, action, origin, actor_user_id, safe_metadata)
  values (_project, _entity, _entity_id, _action, _origin, auth.uid(), coalesce(_meta,'{}'::jsonb));
$$;
revoke all on function private.commerce_audit(uuid,text,uuid,text,text,jsonb) from public;

-- Estoque: cliente não altera stock_on_hand diretamente (somente via RPC auditada)
create or replace function private.physical_skus_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.stock_on_hand <> old.stock_on_hand and current_setting('ninja.stock_rpc', true) is distinct from 'on'
     and current_user = 'authenticated' then
    raise exception 'stock_changes_require_rpc';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger physical_skus_guard before update on public.physical_skus for each row execute function private.physical_skus_guard();

create or replace function public.commerce_adjust_stock(_sku uuid, _delta integer, _reason text)
returns integer language plpgsql security definer set search_path = public as $$
declare v public.physical_skus;
begin
  select * into v from public.physical_skus where id = _sku for update;
  if v.id is null then raise exception 'sku_not_found'; end if;
  if not private.can_manage_project(v.project_id) then raise exception 'forbidden'; end if;
  if _delta = 0 or coalesce(trim(_reason),'') = '' then raise exception 'delta_and_reason_required'; end if;
  if v.stock_on_hand + _delta < 0 then raise exception 'insufficient_stock'; end if;
  perform set_config('ninja.stock_rpc','on', true);
  update public.physical_skus set stock_on_hand = stock_on_hand + _delta where id = _sku;
  insert into public.stock_movements(project_id, sku_id, kind, delta, reason, actor_user_id) values (v.project_id, _sku, 'adjustment', _delta, left(_reason,200), auth.uid());
  perform private.commerce_audit(v.project_id, 'physical_sku', _sku, 'stock_adjusted', 'manager_rpc', jsonb_build_object('delta', _delta));
  return v.stock_on_hand + _delta;
end $$;
revoke all on function public.commerce_adjust_stock(uuid,integer,text) from public, anon;
grant execute on function public.commerce_adjust_stock(uuid,integer,text) to authenticated;

-- Baixa de estoque idempotente por pedido pago (somente service_role / webhook verificado)
create or replace function public.commerce_commit_order_stock(_order uuid)
returns text language plpgsql security definer set search_path = public as $$
declare o public.orders; updated integer;
begin
  select * into o from public.orders where id = _order for update;
  if o.id is null then return 'order_not_found'; end if;
  if o.sku_id is null then return 'not_physical'; end if;
  if o.payment_status <> 'paid' then return 'order_not_paid'; end if;
  if exists (select 1 from public.stock_movements where order_id = _order and sku_id = o.sku_id and kind = 'sale') then return 'already_committed'; end if;
  update public.physical_skus set stock_on_hand = stock_on_hand - o.quantity
    where id = o.sku_id and project_id = o.project_id and stock_on_hand >= o.quantity;
  get diagnostics updated = row_count;
  if updated = 0 then
    update public.orders set fulfillment_status = 'stock_conflict' where id = _order;
    perform private.commerce_audit(o.project_id, 'order', _order, 'stock_conflict', 'verified_webhook', jsonb_build_object('sku_id', o.sku_id, 'quantity', o.quantity));
    return 'insufficient_stock';
  end if;
  insert into public.stock_movements(project_id, sku_id, order_id, kind, delta, reason) values (o.project_id, o.sku_id, _order, 'sale', -o.quantity, 'verified_payment');
  update public.orders set fulfillment_status = 'awaiting_shipment' where id = _order;
  perform private.commerce_audit(o.project_id, 'order', _order, 'stock_committed', 'verified_webhook', jsonb_build_object('sku_id', o.sku_id, 'quantity', o.quantity));
  return 'committed';
end $$;
create or replace function public.commerce_release_order_stock(_order uuid)
returns text language plpgsql security definer set search_path = public as $$
declare m public.stock_movements;
begin
  select * into m from public.stock_movements where order_id = _order and kind = 'sale' limit 1;
  if m.id is null then return 'nothing_to_release'; end if;
  if exists (select 1 from public.stock_movements where order_id = _order and sku_id = m.sku_id and kind = 'return') then return 'already_released'; end if;
  update public.physical_skus set stock_on_hand = stock_on_hand - m.delta where id = m.sku_id;
  insert into public.stock_movements(project_id, sku_id, order_id, kind, delta, reason) values (m.project_id, m.sku_id, _order, 'return', -m.delta, 'verified_refund_or_cancel');
  update public.orders set fulfillment_status = 'cancelled' where id = _order;
  perform private.commerce_audit(m.project_id, 'order', _order, 'stock_released', 'verified_webhook', jsonb_build_object('sku_id', m.sku_id));
  return 'released';
end $$;
revoke all on function public.commerce_commit_order_stock(uuid) from public, anon, authenticated;
revoke all on function public.commerce_release_order_stock(uuid) from public, anon, authenticated;
grant execute on function public.commerce_commit_order_stock(uuid) to service_role;
grant execute on function public.commerce_release_order_stock(uuid) to service_role;

-- ---------- Trust: selo exige política publicada e vigente ----------
create or replace function private.trust_seal_guard() returns trigger language plpgsql security definer set search_path = public as $$
declare p public.trust_policies;
begin
  select * into p from public.trust_policies where id = new.policy_id;
  if p.id is null or p.project_id <> new.project_id then raise exception 'trust_policy_not_found'; end if;
  if new.status = 'active' and (p.status <> 'published'
      or (p.effective_from is not null and p.effective_from > now())
      or (p.effective_until is not null and p.effective_until <= now())) then
    raise exception 'trust_seal_requires_active_published_policy';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger trust_seal_guard before insert or update on public.trust_seals for each row execute function private.trust_seal_guard();

create or replace function private.trust_policy_audit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    if new.status = 'published' and old.status <> 'published' then new.published_at := now(); end if;
    if new.status <> 'published' then
      update public.trust_seals set status = 'inactive' where policy_id = new.id and status = 'active';
    end if;
    new.updated_at := now();
  elsif new.status = 'published' then new.published_at := now();
  end if;
  perform private.commerce_audit(new.project_id, 'trust_policy', new.id, lower(tg_op)||':'||new.status, 'db_trigger', jsonb_build_object('kind', new.kind));
  return new;
end $$;
create trigger trust_policy_audit before insert or update on public.trust_policies for each row execute function private.trust_policy_audit();

-- ---------- Afiliados ----------
create or replace function public.commerce_promote_affiliate_commissions(_project uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if current_user <> 'service_role' and not private.can_manage_project(_project) then raise exception 'forbidden'; end if;
  with promoted as (
    update public.affiliate_conversions c set status = 'approved', approved_at = now()
    from public.orders o
    where c.project_id = _project and c.status = 'pending' and c.order_id = o.id
      and c.eligible_at is not null and c.eligible_at <= now()
      and o.payment_status = 'paid' and o.status not in ('refunded','cancelled')
    returning c.id
  ) select count(*) into n from promoted;
  perform private.commerce_audit(_project, 'affiliate_conversion', null, 'promote_batch', case when current_user='service_role' then 'server_function' else 'manager_rpc' end, jsonb_build_object('promoted', n));
  return n;
end $$;
create or replace function public.commerce_mark_commission_paid(_conversion uuid, _payout_reference text)
returns void language plpgsql security definer set search_path = public as $$
declare c public.affiliate_conversions; o public.orders;
begin
  select * into c from public.affiliate_conversions where id = _conversion for update;
  if c.id is null then raise exception 'conversion_not_found'; end if;
  if not private.can_manage_project(c.project_id) then raise exception 'forbidden'; end if;
  if coalesce(trim(_payout_reference),'') = '' then raise exception 'payout_reference_required'; end if;
  select * into o from public.orders where id = c.order_id;
  if c.status <> 'approved' or c.eligible_at is null or c.eligible_at > now()
     or o.payment_status <> 'paid' or o.status in ('refunded','cancelled') then
    raise exception 'commission_not_eligible';
  end if;
  update public.affiliate_conversions set status = 'paid', paid_at = now(), payout_reference = left(trim(_payout_reference),120) where id = _conversion;
  perform private.commerce_audit(c.project_id, 'affiliate_conversion', _conversion, 'marked_paid_manual', 'manager_rpc', jsonb_build_object('commission_cents', c.commission_cents));
end $$;
revoke all on function public.commerce_promote_affiliate_commissions(uuid) from public, anon;
revoke all on function public.commerce_mark_commission_paid(uuid,text) from public, anon;
grant execute on function public.commerce_promote_affiliate_commissions(uuid) to authenticated, service_role;
grant execute on function public.commerce_mark_commission_paid(uuid,text) to authenticated;