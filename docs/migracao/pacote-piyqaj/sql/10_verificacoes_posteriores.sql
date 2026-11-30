-- =============================================================================
-- NINJA PROMAX — Pacote de Migração Aditivo e Idempotente (piyqajwbrhewxisgkzgg)
-- Versão: 2026-11-30 | Fase: 10 — Verificações Posteriores (100% SOMENTE LEITURA)
-- Origem auditada: Lovable Cloud (131 tabelas, 1.566 colunas, 72+5 funções)
-- REGRAS: 100% ADITIVO e IDEMPOTENTE. Sem DROP TABLE/COLUMN/POLICY/TRIGGER,
--         sem TRUNCATE, sem DELETE de dados. NÃO EXECUTAR SEM AUTORIZAÇÃO E BACKUP.
-- =============================================================================

-- Execute no SQL Editor do destino (piyqajwbrhewxisgkzgg) após aplicar as fases 01..09.
-- Nenhuma instrução abaixo altera dados ou schema.

SELECT json_build_object(
  'checked_at_utc', now(),
  'expected_origin', json_build_object(
    'public_tables', 131,
    'public_views', 1,
    'rls_enabled_tables', 131,
    'public_columns', 1566,
    'public_enums', 4,
    'public_functions', 72,
    'private_functions', 5,
    'public_triggers', 80,
    'auth_triggers', 1,
    'public_policies', 269,
    'storage_policies', 4,
    'public_fks', 250,
    'public_indexes', 287,
    'public_checks', 357,
    'public_uniques', 44,
    'storage_bucket_creator_media', true
  ),
  'observed_destination', json_build_object(
    'public_tables', (SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'),
    'public_views', (SELECT count(*) FROM information_schema.views WHERE table_schema='public'),
    'rls_enabled_tables', (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relrowsecurity),
    'public_columns', (SELECT count(*) FROM information_schema.columns WHERE table_schema='public'),
    'public_enums', (SELECT count(*) FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public' AND t.typtype='e'),
    'public_functions', (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prokind='f'),
    'private_functions', (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='private' AND p.prokind='f'),
    'public_triggers', (SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND NOT t.tgisinternal),
    'auth_triggers', (SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='auth' AND NOT t.tgisinternal),
    'public_policies', (SELECT count(*) FROM pg_policies WHERE schemaname='public'),
    'storage_policies', (SELECT count(*) FROM pg_policies WHERE schemaname='storage'),
    'public_fks', (SELECT count(*) FROM pg_constraint con JOIN pg_namespace n ON n.oid=con.connamespace WHERE n.nspname='public' AND con.contype='f'),
    'public_indexes', (SELECT count(*) FROM pg_indexes WHERE schemaname='public'),
    'public_checks', (SELECT count(*) FROM pg_constraint con JOIN pg_namespace n ON n.oid=con.connamespace WHERE n.nspname='public' AND con.contype='c'),
    'public_uniques', (SELECT count(*) FROM pg_constraint con JOIN pg_namespace n ON n.oid=con.connamespace WHERE n.nspname='public' AND con.contype='u'),
    'storage_bucket_creator_media', EXISTS (SELECT 1 FROM storage.buckets WHERE id='creator-media' AND public = false)
  )
) AS verificacao_posterior;
