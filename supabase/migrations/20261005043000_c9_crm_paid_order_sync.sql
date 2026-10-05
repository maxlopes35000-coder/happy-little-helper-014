-- C9 CRM unification: successful orders become real CRM customer records.
create or replace function public.sync_paid_order_to_crm()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  c record;
  lead_id uuid;
begin
  if new.payment_status <> 'paid' or new.customer_id is null then
    return new;
  end if;

  select id, project_id, email, name, phone, first_source
    into c
  from public.customers
  where id = new.customer_id
    and project_id = new.project_id;

  if c.id is null then
    return new;
  end if;

  select id into lead_id
  from public.crm_leads
  where project_id = new.project_id
    and customer_id = c.id
  limit 1;

  if lead_id is null then
    insert into public.crm_leads (
      project_id, customer_id, name, email, phone, source, stage, score, value_cents,
      utm_source, utm_medium, utm_campaign, utm_term, utm_content, notes
    )
    values (
      new.project_id, c.id, c.name, c.email, c.phone, coalesce(c.first_source, 'checkout'),
      'won', 100, new.amount_cents,
      new.utm_source, new.utm_medium, new.utm_campaign, new.utm_term, new.utm_content,
      'Cliente sincronizado a partir de pedido pago.'
    )
    returning id into lead_id;
  else
    update public.crm_leads
      set name = coalesce(c.name, name),
          email = coalesce(c.email, email),
          phone = coalesce(c.phone, phone),
          stage = 'won',
          score = greatest(score, 100),
          value_cents = greatest(value_cents, new.amount_cents),
          updated_at = now()
    where id = lead_id
      and project_id = new.project_id;
  end if;

  insert into public.contact_interactions (
    project_id, lead_id, channel, direction, event_type, summary, occurred_at, metadata
  )
  values (
    new.project_id, lead_id, 'system', 'system', 'order_paid',
    'Pedido pago sincronizado ao CRM.',
    coalesce(new.paid_at, now()),
    jsonb_build_object('order_id', new.id, 'payment_provider', new.payment_provider, 'amount_cents', new.amount_cents, 'currency', new.currency)
  );

  return new;
end;
$$;

drop trigger if exists c9_sync_paid_order_to_crm on public.orders;
create trigger c9_sync_paid_order_to_crm
after insert or update of payment_status on public.orders
for each row
execute function public.sync_paid_order_to_crm();

comment on function public.sync_paid_order_to_crm() is 'C9: synchronizes verified paid orders into the real CRM contact timeline; no synthetic contacts are created.';
