-- C8 CRM compatibility with live crm_leads schema
alter table public.crm_leads add column if not exists visitor_id text;
alter table public.crm_leads add column if not exists session_id text;
alter table public.crm_leads add column if not exists utm_source text;
alter table public.crm_leads add column if not exists utm_medium text;
alter table public.crm_leads add column if not exists utm_campaign text;
alter table public.crm_leads add column if not exists utm_term text;
alter table public.crm_leads add column if not exists utm_content text;
alter table public.crm_leads add column if not exists value_cents integer not null default 0;
alter table public.crm_leads add column if not exists notes text;
alter table public.crm_leads add column if not exists email_opt_in_at timestamptz;
alter table public.crm_leads add column if not exists sms_opt_in_at timestamptz;
alter table public.crm_leads add column if not exists whatsapp_opt_in_at timestamptz;
alter table public.crm_leads add column if not exists opt_in_source text;
