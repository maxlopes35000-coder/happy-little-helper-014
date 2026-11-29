-- NINJA PROMAX — Raio-X SOMENTE LEITURA do destino (piyqajwbrhewxisgkzgg)
-- Como usar: cole no SQL Editor do projeto piyqajwbrhewxisgkzgg e clique em Run.
-- Copie o JSON retornado na coluna `raio_x` e cole no chat.
-- Segurança: consulta 100% SELECT. Não altera nada e NÃO retorna e-mails, senhas, segredos ou conteúdo de linhas.

WITH tbls AS (
  SELECT
    t.tablename AS tabela,
    c.relrowsecurity AS rls,
    COALESCE(
      (xpath(
        '/row/cnt/text()',
        query_to_xml(format('SELECT count(*) AS cnt FROM %I.%I', t.schemaname, t.tablename), false, true, '')
      ))[1]::text::bigint,
      0
    ) AS linhas
  FROM pg_tables t
  JOIN pg_class c ON c.relname = t.tablename AND c.relnamespace = 'public'::regnamespace
  WHERE t.schemaname = 'public'
  ORDER BY t.tablename
)
SELECT jsonb_build_object(
  'gerado_em_utc', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  'resumo', jsonb_build_object(
    'tabelas_public', (SELECT count(*) FROM tbls),
    'tabelas_com_rls', (SELECT count(*) FROM tbls WHERE rls),
    'tabelas_com_dados', (SELECT count(*) FROM tbls WHERE linhas > 0),
    'tabelas_vazias', (SELECT count(*) FROM tbls WHERE linhas = 0),
    'funcoes_public', (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public'),
    'triggers_public', (SELECT count(*) FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND NOT t.tgisinternal),
    'politicas_public', (SELECT count(*) FROM pg_policies WHERE schemaname = 'public'),
    'politicas_storage', (SELECT count(*) FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'),
    'auth_usuarios', (SELECT count(*) FROM auth.users)
  ),
  'buckets', COALESCE(
    (SELECT jsonb_agg(jsonb_build_object('id', id, 'public', public, 'limit', file_size_limit) ORDER BY id) FROM storage.buckets),
    '[]'::jsonb
  ),
  'storage_objetos_por_bucket', COALESCE(
    (SELECT jsonb_agg(jsonb_build_object('bucket', bucket_id, 'qtd', qtd) ORDER BY bucket_id)
     FROM (SELECT bucket_id, count(*) AS qtd FROM storage.objects GROUP BY bucket_id) s),
    '[]'::jsonb
  ),
  'tabelas_com_dados', COALESCE(
    (SELECT jsonb_agg(jsonb_build_object('tabela', tabela, 'linhas', linhas, 'rls', rls) ORDER BY tabela) FROM tbls WHERE linhas > 0),
    '[]'::jsonb
  ),
  'tabelas_vazias', COALESCE(
    (SELECT jsonb_agg(tabela ORDER BY tabela) FROM tbls WHERE linhas = 0),
    '[]'::jsonb
  )
) AS raio_x;