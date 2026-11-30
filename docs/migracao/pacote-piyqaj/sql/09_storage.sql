-- =============================================================================
-- NINJA PROMAX — Pacote de Migração Aditivo e Idempotente (piyqajwbrhewxisgkzgg)
-- Versão: 2026-11-30 | Fase: 09 — Storage (bucket creator-media + 4 políticas)
-- Origem auditada: Lovable Cloud (131 tabelas, 1.566 colunas, 72+5 funções)
-- REGRAS: 100% ADITIVO e IDEMPOTENTE. Sem DROP TABLE/COLUMN/POLICY/TRIGGER,
--         sem TRUNCATE, sem DELETE de dados. NÃO EXECUTAR SEM AUTORIZAÇÃO E BACKUP.
-- =============================================================================

-- ATENÇÃO:
-- 1. Apenas o bucket "creator-media" pertence ao aplicativo (privado, limite 200 MB).
-- 2. O bucket "database_export_27_11_26" da origem é artefato temporário de exportação e NÃO deve ser criado.
-- 3. Este script é para o SQL Editor do Supabase independente (piyqajwbrhewxisgkzgg) na etapa autorizada.
--    Alternativamente, crie o bucket "creator-media" (Private, 209715200 bytes) pelo painel Storage do destino.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('creator-media', 'creator-media', false, 209715200, NULL)
ON CONFLICT (id) DO NOTHING;

-- Políticas em storage.objects (4) — idempotentes, sem DROP POLICY
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'creator_media_delete'
  ) THEN
    CREATE POLICY creator_media_delete ON storage.objects AS PERMISSIVE FOR DELETE TO authenticated USING (((bucket_id = 'creator-media'::text) AND can_write_project(creator_media_project(name))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'creator_media_insert'
  ) THEN
    CREATE POLICY creator_media_insert ON storage.objects AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'creator-media'::text) AND can_write_project(creator_media_project(name))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'creator_media_read'
  ) THEN
    CREATE POLICY creator_media_read ON storage.objects AS PERMISSIVE FOR SELECT TO authenticated USING (((bucket_id = 'creator-media'::text) AND can_access_project(creator_media_project(name))));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'creator_media_update'
  ) THEN
    CREATE POLICY creator_media_update ON storage.objects AS PERMISSIVE FOR UPDATE TO authenticated USING (((bucket_id = 'creator-media'::text) AND can_write_project(creator_media_project(name))));
  END IF;
END $$;
