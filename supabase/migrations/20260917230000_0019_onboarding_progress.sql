create table if not exists public.onboarding_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_step integer not null default 1 check (current_step between 1 and 8),
  data jsonb not null default '{}'::jsonb,
  completed boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.onboarding_progress enable row level security;

create policy "Users can read their own onboarding progress"
  on public.onboarding_progress
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can create their own onboarding progress"
  on public.onboarding_progress
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update their own onboarding progress"
  on public.onboarding_progress
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists onboarding_progress_updated_at_idx
  on public.onboarding_progress (updated_at);
