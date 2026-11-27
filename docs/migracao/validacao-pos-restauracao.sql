-- Operação Elite — validação SOMENTE LEITURA depois de restaurar o export em ambiente isolado.
-- Rodar no banco de DESTINO (staging), nunca no banco original em produção.
-- Nenhum comando abaixo escreve, apaga ou altera dados.

-- 1. Tabelas do schema public
select count(*) as tabelas_public
from pg_tables
where schemaname = 'public';

-- 2. RLS ligado em todas as tabelas
select count(*) as tabelas_sem_rls
from pg_tables t
join pg_class c on c.relname = t.tablename and c.relnamespace = 'public'::regnamespace
where t.schemaname = 'public' and c.relrowsecurity = false;

-- 3. Políticas por tabela
select count(*) as politicas_public
from pg_policies where schemaname = 'public';

-- 4. Triggers não internos
select count(*) as triggers_public
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and not t.tgisinternal;

-- 5. Funções do schema public
select count(*) as funcoes_public
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public';

-- 6. Registro de migrações Drizzle (a tabela pode não existir no destino: nesse caso a consulta falha e o item fica "não verificado")
select count(*) as migracoes_drizzle from drizzle.__drizzle_migrations;

-- 7. Contagens de referência (conferir contra docs/auditoria-elite/README.md)
select
  (select count(*) from public.profiles) as profiles,
  (select count(*) from public.orders) as orders,
  (select count(*) from public.customers) as customers,
  (select count(*) from public.market_signals) as market_signals,
  (select count(*) from public.geo_demand_index) as geo_demand_index;

-- 8. Contas de login (contagem apenas; nunca listar e-mails ou hashes)
select count(*) as auth_usuarios from auth.users;

-- 9. Estruturas que o export NÃO traz e precisam ser recriadas à parte
--    arquivos do Storage, código das edge functions, segredos, provedores de login, chaves de API.
--    Ver docs/auditoria-elite/README.md e docs/MAPA_DEPENDENCIAS_CLOUD.md.
