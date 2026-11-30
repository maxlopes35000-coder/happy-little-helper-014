-- =============================================================================
-- NINJA PROMAX — Script de Verificação SOMENTE LEITURA (piyqajwbrhewxisgkzgg)
-- Versão: 2026-11-30 | 05 — Verificação de Storage (bucket creator-media, 4 políticas e 3 objetos)
-- 100% READ-ONLY (apenas SELECT). Não altera dados, schema, Auth ou Storage.
-- =============================================================================

WITH expected_objects(bucket_id, name, expected_bytes, expected_mime) AS (
  VALUES
  ('creator-media', 'bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/5e6d39d2-55c7-4190-96ba-df2413211520.png', 190637, 'image/png'),
  ('creator-media', 'bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/e61338b9-9eab-4009-bab7-0f8f2fdb14c6.jpg', 172154, 'image/jpeg'),
  ('creator-media', 'bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/ede20ab5-6a4d-4caf-bc59-49a4bd0555e6.png', 1646747, 'image/png')
),
expected_policies(policyname) AS (
  VALUES
  ('creator_media_read'),
  ('creator_media_insert'),
  ('creator_media_update'),
  ('creator_media_delete')
)
SELECT json_build_object(
  'bucket_creator_media', (
    SELECT json_build_object('exists', count(*) > 0, 'public', bool_or(public), 'file_size_limit', max(file_size_limit))
    FROM storage.buckets WHERE id = 'creator-media'
  ),
  'politicas_storage_ausentes', (
    SELECT COALESCE(json_agg(ep.policyname ORDER BY ep.policyname), '[]'::json)
    FROM expected_policies ep
    LEFT JOIN pg_policies pp ON pp.schemaname = 'storage' AND pp.tablename = 'objects' AND pp.policyname = ep.policyname
    WHERE pp.policyname IS NULL
  ),
  'objetos_esperados_status', (
    SELECT json_agg(json_build_object(
      'name', eo.name,
      'exists', o.name IS NOT NULL,
      'expected_bytes', eo.expected_bytes,
      'actual_bytes', (o.metadata->>'size')::bigint,
      'actual_mime', o.metadata->>'mimetype'
    ) ORDER BY eo.name)
    FROM expected_objects eo
    LEFT JOIN storage.objects o ON o.bucket_id = eo.bucket_id AND o.name = eo.name
  ),
  'alerta_bucket_export_indevido', EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'database_export_27_11_26')
) AS verificacao_storage;
