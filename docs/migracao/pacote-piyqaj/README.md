# Pacote Técnico de Migração — NINJA PROMAX (`piyqajwbrhewxisgkzgg`)

**Versão:** 2026-11-30  
**Status:** Preparação offline concluída — **NENHUMA execução feita em banco, Auth, Storage, secrets, OAuth ou produção.**  
**Repositório:** `maxlopes35000-coder/happy-little-helper-014`  
**Destino alvo já existente:** Supabase independente **NINJA PROMAX** (`piyqajwbrhewxisgkzgg`, região `sa-east-1`, `https://piyqajwbrhewxisgkzgg.supabase.co`)

## Regras inegociáveis deste pacote
- **NÃO** executar migrações SQL sem autorização expressa e backup prévio do destino.
- **NÃO** inserir, atualizar, excluir dados ou executar `DROP` / `TRUNCATE` / restauração cega (`pg_restore --clean`).
- **NÃO** sobrescrever as 27 tabelas exclusivas já existentes no destino.
- **NÃO** alterar Auth, Storage, secrets, variáveis de ambiente, OAuth, endpoints, domínio ou tráfego de produção nesta etapa.
- **NÃO** desativar o Lovable Cloud até validação ponta a ponta e autorização de virada.
- **NÃO** declarar a migração concluída — este pacote é **preparação técnica offline**.
- Os arquivos `database_export` (`happy-little-helper-014_261127.backup`) e `Criador Mídia` estão apenas com o dono e **não foram validados** nesta etapa.

## Estrutura do pacote

### Documentação técnica
1. [`01_INVENTARIO_E_COMPARACAO.md`](./01_INVENTARIO_E_COMPARACAO.md) — Inventário completo das 131 tabelas (com contagens reais da origem, colunas, RLS e ordem topológica), comparação origem × destino, funções, triggers, políticas, índices, enums, constraints, Auth e Storage.
2. [`02_ESTRUTURAS_LEGADAS_E_OPERACOES_PERIGOSAS.md`](./02_ESTRUTURAS_LEGADAS_E_OPERACOES_PERIGOSAS.md) — Auditoria dos 68 arquivos do journal Drizzle, 22 SQL extras em `drizzle/migrations/`, 23 arquivos em `supabase/migrations/` e análise de todas as ocorrências de `DROP POLICY`, `DROP TRIGGER`, `REVOKE`, `DELETE`, `TRUNCATE`, `DROP CONSTRAINT` e `DROP INDEX`.
3. [`03_RISCOS_E_INCOMPATIBILIDADES.md`](./03_RISCOS_E_INCOMPATIBILIDADES.md) — Registro completo de riscos técnicos, incompatibilidades conhecidas e itens fora do backup (secrets, OAuth, crons, webhooks, Edge Functions).
4. [`04_PLANO_MIGRACAO_DADOS_AUTH_STORAGE.md`](./04_PLANO_MIGRACAO_DADOS_AUTH_STORAGE.md) — Plano faseado de migração de dados (Níveis 0→7 preservando IDs), preservação da conta Auth e suas 10 FKs, e migração dos 3 arquivos do bucket `creator-media`.

### Scripts SQL aditivos e idempotentes (`sql/`)
| Fase | Arquivo | Conteúdo | Destrutivo? |
|---|---|---|---|
| 01 | `sql/01_extensoes_e_schemas.sql` | Extensões (`IF NOT EXISTS`) + schema `private` | Não |
| 02 | `sql/02_enums_tipos.sql` | 4 enums públicos (`IF NOT EXISTS` + `ADD VALUE`) | Não |
| 03 | `sql/03_tabelas_colunas.sql` | 131 tabelas em ordem topológica (0→7, 1.551 colunas) + 1 view `radar_globe_points` (15 colunas) + `GRANT`s | Não |
| 04 | `sql/04_indices_constraints.sql` | 131 PKs + 44 UNIQUEs + 357 CHECKs + 112 índices extras (`IF NOT EXISTS`) | Não |
| 05 | `sql/05_chaves_estrangeiras.sql` | 250 FKs (240 `public` + 10 `auth.users`) idempotentes | Não |
| 06 | `sql/06_funcoes.sql` | 5 funções `private` + 72 funções `public` (`CREATE OR REPLACE`) + `GRANT EXECUTE` | Não |
| 07 | `sql/07_triggers.sql` | 80 triggers `public` idempotentes + 1 trigger `auth.users` comentado/gated | Não |
| 08 | `sql/08_rls_politicas.sql` | 131 `ENABLE ROW LEVEL SECURITY` + 269 políticas `public` idempotentes | Não |
| 09 | `sql/09_storage.sql` | Bucket privado `creator-media` (`ON CONFLICT DO NOTHING`) + 4 políticas `storage.objects` | Não |
| 10 | `sql/10_verificacoes_posteriores.sql` | Conferência consolidada pós-estrutura (somente leitura) | Não |

### Scripts de verificação somente leitura (`verificacao/`)
1. `verificacao/01_comparar_tabelas_e_colunas.sql` — Compara tabelas e todas as 1.566 colunas (ausentes e tipos divergentes).
2. `verificacao/02_contagem_registros.sql` — Compara contagem exata de linhas tabela a tabela (origem × destino).
3. `verificacao/03_verificar_funcoes_e_triggers.sql` — Confere 72 funções `public` + 5 `private` e 80 triggers `public` + 1 `auth`.
4. `verificacao/04_verificar_rls_e_politicas.sql` — Confere RLS nas 131 tabelas e as 269 políticas públicas.
5. `verificacao/05_verificar_storage.sql` — Confere bucket `creator-media`, 4 políticas e os 3 objetos esperados.
6. `verificacao/06_verificar_integridade_referencial.sql` — Confere as 250 FKs e alerta sobre FKs não validadas.
7. `verificacao/07_relatorio_divergencias.sql` — Relatório consolidado único em JSON (comuns, ausentes, exclusivas e contagens).
