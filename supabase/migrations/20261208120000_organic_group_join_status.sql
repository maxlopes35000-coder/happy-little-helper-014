-- =====================================================================
-- NINJA PROMAX · Status de vínculo nos grupos do Facebook (manual)
-- Projeto: piyqajwbrhewxisgkzgg
--
-- O Facebook não oferece API para buscar grupos nem para pedir entrada
-- (a publicação em grupos foi removida em 22/04/2024). Este campo só registra
-- o que o dono já fez na própria conta: pediu entrada, foi aceito, etc.
-- Grupos antigos entram como 'member' para não sumirem do planejamento.
-- =====================================================================

alter table public.organic_groups
  add column if not exists join_status text not null default 'member';

do $$ begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'organic_groups_join_status_check'
      and conrelid = 'public.organic_groups'::regclass
  ) then
    alter table public.organic_groups
      add constraint organic_groups_join_status_check
      check (join_status in ('member', 'requested', 'accepted', 'declined'));
  end if;
end $$;

comment on column public.organic_groups.join_status is
  'Vínculo informado manualmente: member, requested, accepted ou declined. Nenhuma chamada ao Facebook.';
