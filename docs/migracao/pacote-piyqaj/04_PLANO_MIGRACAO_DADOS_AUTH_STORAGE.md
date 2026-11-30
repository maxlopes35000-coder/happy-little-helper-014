# 04 — Plano de Migração de Dados, Preservação de Auth e Migração do Storage (`creator-media`)

> **IMPORTANTE:** Este documento é um **roteiro operacional de preparação**. Nenhuma carga de dados, alteração de Auth ou alteração de Storage foi executada nesta etapa.

## 1. Pré-requisitos Obrigatórios (Portões antes de qualquer escrita)

1. **Validar `happy-little-helper-014_261127.backup`** no computador do dono via `confer-backup.ps1` / `confer-backup.sh` (confirmar cabeçalho `PGDMP` e 131 tabelas).

2. **Rodar diagnóstico somente leitura no destino** (`verificacao/07_relatorio_divergencias.sql` e `verificacao/01_comparar_tabelas_e_colunas.sql`) e inspecionar as 9 tabelas que já contêm dados no `piyqajwbrhewxisgkzgg`.

3. **Fazer backup prévio do destino `piyqajwbrhewxisgkzgg`** (Dashboard → Database → Backups ou `pg_dump` local).

4. **Aplicar estrutura aditiva (Fases 01 a 08)** apenas com autorização expressa e conferir com `sql/10_verificacoes_posteriores.sql`.

## 2. Plano de Migração de Dados (Preservando IDs e Respeitando Dependências)

Na origem auditada em 30/11/2026, existem **41 tabelas com dados** e **90 tabelas vazias**.

### Ordem obrigatória de carga (Níveis Topológicos 0 → 7)

#### Nível 0 (11 tabelas no nível | 6 com dados na origem)
- `audit_events`: **63** registro(s)
- `intelligence_engine_runs`: **670** registro(s)
- `organizations`: **1** registro(s)
- `profiles`: **1** registro(s)
- `radar_countries`: **250** registro(s)
- `radar_sources`: **24** registro(s)
#### Nível 1 (8 tabelas no nível | 7 com dados na origem)
- `onboarding_progress`: **1** registro(s)
- `organization_invitations`: **1** registro(s)
- `organization_members`: **1** registro(s)
- `radar_collections`: **677** registro(s)
- `radar_dates`: **522** registro(s)
- `radar_signals`: **17113** registro(s)
- `workspaces`: **1** registro(s)
#### Nível 2 (1 tabelas no nível | 1 com dados na origem)
- `projects`: **1** registro(s)
#### Nível 3 (50 tabelas no nível | 13 com dados na origem)
- `alerts`: **1** registro(s)
- `caixa_ninja`: **9** registro(s)
- `cerebro_indice`: **1** registro(s)
- `cerebro_trechos`: **4011** registro(s)
- `github_brain_connections`: **1** registro(s)
- `ia_ferramentas_log`: **830** registro(s)
- `idea_batches`: **2** registro(s)
- `inbound_webhook_endpoints`: **1** registro(s)
- `infra_estado`: **1** registro(s)
- `integration_oauth_states`: **2** registro(s)
- `ninja_ai_chat_messages`: **79** registro(s)
- `ninja_api_keys`: **2** registro(s)
- `ninja_security_audit`: **1** registro(s)
#### Nível 4 (28 tabelas no nível | 7 com dados na origem)
- `creator_assets`: **2** registro(s)
- `github_brain_secrets`: **1** registro(s)
- `inbound_webhook_events`: **1** registro(s)
- `inbound_webhook_secrets`: **1** registro(s)
- `ninja_api_audit`: **8** registro(s)
- `offer_ideas`: **6** registro(s)
- `seo_pages`: **2** registro(s)
#### Nível 5 (19 tabelas no nível | 5 com dados na origem)
- `creator_scene_jobs`: **1** registro(s)
- `idea_feedback`: **1** registro(s)
- `offer_plans`: **2** registro(s)
- `sales_page_operations`: **5** registro(s)
- `sales_page_versions`: **3** registro(s)
#### Nível 6 (12 tabelas no nível | 2 com dados na origem)
- `deliverable_kits`: **1** registro(s)
- `offer_plan_versions`: **3** registro(s)
#### Nível 7 (2 tabelas no nível | 0 com dados na origem)
- *(Todas as tabelas deste nível estão vazias na origem)*

### Regras de preservação de IDs e integridade na carga

- **Preservação de UUIDs originais:** todas as 131 tabelas usam chaves primárias `uuid` (ou chaves compostas/textuais). A carga deve inserir os valores exatos de `id`, `organization_id`, `workspace_id`, `project_id` e demais chaves sem regenerar UUIDs.

- **Evitar disparo indevido de triggers de auditoria/automação durante a carga:** durante a restauração `--data-only` (em sessão autorizada e com backup pronto), os triggers de negócio (`audit_log_change`, `automation_on_order`, `automation_on_customer`, `*_fill`) podem rejeitar ou duplicar eventos se disparados em carga histórica. Usar `pg_restore --data-only --disable-triggers --no-owner --no-privileges` (ou carga controlada por tabela em ordem 0→7) **somente após validar que não há conflito nas 9 tabelas já populadas do destino**.

- **Tabelas já populadas no destino (9 tabelas):** nunca sobrescrever automaticamente. Após o relatório `verificacao/02_contagem_registros.sql`, decidir tabela a tabela entre: (a) manter dados do destino, (b) mesclar com `ON CONFLICT DO NOTHING`, ou (c) substituir apenas após backup confirmado e autorização.

- **Validação pós-carga:** rodar `verificacao/02_contagem_registros.sql` e `verificacao/06_verificar_integridade_referencial.sql`.

## 3. Preservação do Usuário de Auth e seus Relacionamentos (SEM ALTERAR AUTH NESTA ETAPA)

- **Estado na origem:** 1 usuário em `auth.users` (provedor `email`), trigger `on_auth_user_created` → `public.handle_new_user()`.

- **10 tabelas `public` referenciam `auth.users(id)`:**

  - `fila_publicacao_organica` (Nível 4): 0 registros
  - `integration_audit_logs` (Nível 4): 0 registros
  - `integration_connections` (Nível 3): 0 registros
  - `integration_oauth_states` (Nível 3): **2 registro(s)** — IMPACTO DIRETO
  - `ninja_ai_audit` (Nível 3): 0 registros
  - `ninja_autopilot_audit` (Nível 3): 0 registros
  - `organization_members` (Nível 1): **1 registro(s)** — IMPACTO DIRETO
  - `organizations` (Nível 0): **1 registro(s)** — IMPACTO DIRETO
  - `plugin_permissions` (Nível 3): 0 registros
  - `profiles` (Nível 0): **1 registro(s)** — IMPACTO DIRETO

### Procedimento seguro planejado (para execução futura autorizada)

1. **Conferir UUID da conta existente no destino** (somente leitura no SQL Editor do destino): `SELECT id, email, created_at FROM auth.users;`.

2. **Cenário A — Mesmo UUID na origem e no destino:** nenhuma alteração de `auth.users` é necessária; as 10 FKs já apontarão para o usuário válido.

3. **Cenário B — UUID diferente no destino:**

   - **Opção preferencial (sem alterar dados do app):** importar o registro original de `auth.users` e `auth.identities` a partir do backup oficial oficializado (preservando o UUID original e o hash de senha) sem apagar contas exclusivas do destino (verificando unicidade de e-mail antes).

   - **Opção alternativa:** se o dono optar por manter exclusivamente o UUID já criado no destino, criar um mapa explícito `old_user_id -> new_user_id` aplicado apenas em uma cópia de staging dos dados das 4 tabelas populadas (`profiles`, `organizations`, `organization_members`, `integration_oauth_states`) antes da carga — nunca rodar UPDATE cego em produção.

4. **Trigger `on_auth_user_created`:** só habilitar (bloco comentado em `sql/07_triggers.sql`) após confirmar que `public.handle_new_user()` existe e após concluir a migração do usuário existente, para evitar recriação duplicada de perfil.

## 4. Migração do Bucket `creator-media` (SEM ALTERAR STORAGE NESTA ETAPA)

- **Bucket do app:** `creator-media` (`public = false`, limite `209715200` bytes = 200 MB).

- **Bucket excluído da migração:** `database_export_27_11_26` (contém apenas `happy-little-helper-014_261127.backup`, 4.353.066 bytes).

- **Estado do pacote `Criador Mídia` do dono:** fornecido anteriormente pela Lovable ao usuário, mas **conteúdo local não validado nesta etapa**.

### Arquivos esperados na origem (3 objetos — caminhos devem ser preservados integralmente)

| # | Caminho exato no bucket `creator-media` | Tamanho (bytes) | MIME |
|---:|---|---:|---|
| 1 | `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/5e6d39d2-55c7-4190-96ba-df2413211520.png` | 190.637 | `image/png` |
| 2 | `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/e61338b9-9eab-4009-bab7-0f8f2fdb14c6.jpg` | 172.154 | `image/jpeg` |
| 3 | `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/ede20ab5-6a4d-4caf-bc59-49a4bd0555e6.png` | 1.646.747 | `image/png` |

### Passo a passo planejado (execução futura autorizada)

1. Aplicar `sql/09_storage.sql` (ou criar o bucket privado `creator-media` com limite de 200 MB pelo painel Storage do `piyqajwbrhewxisgkzgg` e aplicar apenas as 4 políticas `creator_media_*`).

2. Conferir localmente que os 3 arquivos dentro de `Criador Mídia` correspondem aos nomes e tamanhos acima (190.637, 172.154 e 1.646.747 bytes).

3. Fazer upload preservando o prefixo exato `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/` (esse UUID é o `project_id` validado pela função `public.creator_media_project(name)` nas políticas de Storage e referenciado em `public.creator_assets`).

4. Validar executando `verificacao/05_verificar_storage.sql` no destino.
