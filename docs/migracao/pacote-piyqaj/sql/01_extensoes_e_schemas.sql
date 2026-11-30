-- =============================================================================
-- NINJA PROMAX — Pacote de Migração Aditivo e Idempotente (piyqajwbrhewxisgkzgg)
-- Versão: 2026-11-30 | Fase: 01 — Extensões e Schemas
-- Origem auditada: Lovable Cloud (131 tabelas, 1.566 colunas, 72+5 funções)
-- REGRAS: 100% ADITIVO e IDEMPOTENTE. Sem DROP TABLE/COLUMN/POLICY/TRIGGER,
--         sem TRUNCATE, sem DELETE de dados. NÃO EXECUTAR SEM AUTORIZAÇÃO E BACKUP.
-- =============================================================================

-- 1. Extensões verificadas na origem (instalação idempotente)
-- Nota: No Supabase gerenciado, extensões costumam residir no schema "extensions".
CREATE SCHEMA IF NOT EXISTS extensions;

CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA extensions;
-- Extensões opcionais de infraestrutura (habilitar se suportadas pelo plano do destino):
-- CREATE EXTENSION IF NOT EXISTS "pg_cron";
-- CREATE EXTENSION IF NOT EXISTS "pg_net";
-- CREATE EXTENSION IF NOT EXISTS "supabase_vault";

-- 2. Schema auxiliar "private" (usado por 5 funções de segurança/governança de comércio)
CREATE SCHEMA IF NOT EXISTS private;

-- Permissões de uso no schema private (sem expor via PostgREST)
GRANT USAGE ON SCHEMA private TO authenticated, service_role;
