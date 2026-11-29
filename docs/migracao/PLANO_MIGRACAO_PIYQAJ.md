# Plano operacional — Migração do NINJA PROMAX para `piyqajwbrhewxisgkzgg`

Aprovado em 29/11/2026 UTC. Substitui `GUIA_NOVO_PROJETO_E_RESTORE.md` (não criar projeto "ninja-teste" nem novo projeto Lovable).
O app publicado e o Lovable Cloud continuam intactos até a autorização final da virada.

## Inventário verificado da origem (29/11/2026 UTC)
- Banco (`public`): 131 tabelas (131 com RLS, 41 com dados, 90 vazias), 72 funções, 80 triggers, 269 políticas.
- Contas (`auth.users`): 1 conta.
- Storage:
  - **`creator-media`** (bucket do app, `public: false`, limite 200 MB) — 3 arquivos:
    - `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/5e6d39d2-55c7-4190-96ba-df2413211520.png` (190.637 bytes)
    - `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/e61338b9-9eab-4009-bab7-0f8f2fdb14c6.jpg` (172.154 bytes)
    - `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/ede20ab5-6a4d-4caf-bc59-49a4bd0555e6.png` (1.646.747 bytes)
  - Políticas `storage.objects` (4): `creator_media_read`, `creator_media_insert`, `creator_media_update`, `creator_media_delete` (usando `can_access_project` / `can_write_project` + `creator_media_project(name)`).
  - `database_export_27_11_26` (`happy-little-helper-014_261127.backup`, 4.353.066 bytes) é apenas o bucket temporário da exportação oficial — **não migrar** como bucket do app.
- Migrações no repositório: 91 arquivos em `drizzle/migrations/` e 23 em `supabase/migrations/`.
- Conexão atual do app:
  - `src/config/public-backend.ts` (endereço e chave pública de reserva quando o build não recebe `VITE_SUPABASE_*`).
  - `vite.config.ts` (injeta `missingBackendDefines`).
  - `src/integrations/supabase/client.ts` (gerado automaticamente; não editar).
  - `src/integrations/lovable/index.ts` (gerado automaticamente; usado apenas em `src/components/entry/LoginPanel.tsx:83` para login social Google via Cloud).

## Etapa 1 — Conferir o backup no computador (Max)
1. Na pasta `Downloads`, rode `confer-backup.ps1` (Windows) ou `confer-backup.sh` (Mac/Linux), já entregues.
2. Cole nesta conversa **somente o texto que aparecer na tela**.
3. **Nunca anexe o arquivo `.backup` no chat** (contém dados e hashes de senha).

## Etapa 2 — Raio-X somente leitura do destino `piyqajwbrhewxisgkzgg` (Max roda → agente compara)
> Nota técnica confirmada: o conector externo de Supabase não pode ser ligado em projetos que já usam Lovable Cloud. Por isso, a leitura do destino é feita de forma segura e 100% somente leitura via SQL Editor no próprio projeto `piyqajwbrhewxisgkzgg`.

1. Abra o painel do projeto `piyqajwbrhewxisgkzgg` → **SQL Editor**.
2. Cole o conteúdo de `docs/migracao/raio-x-destino.sql` e clique em **Run**.
3. Copie o JSON retornado na coluna `raio_x` e cole nesta conversa.
4. Com esse JSON (zero dados pessoais, zero senhas), eu gero o mapa exato de:
   - Tabelas que faltam no destino (~49);
   - Tabelas que existem vazias;
   - Tabelas que já têm dados (para o Max decidir se são testes ou dados reais).

## Etapa 3 — Cópia de segurança do destino (Max, obrigatório antes de escrever)
Antes de qualquer escrita no `piyqajwbrhewxisgkzgg`, faça um backup no painel do projeto (**Database → Backups**) ou via `pg_dump` local.

## Etapa 4 — Completar a estrutura no destino sem apagar nada (autorização explícita)
Aplicar apenas as migrações faltantes (aditivo, sem `DROP`/`TRUNCATE`) para completar 131 tabelas com RLS, 72 funções, 80 triggers, 269 políticas, GRANTs e índices. Reconferir com `docs/migracao/validacao-pos-restauracao.sql`.

## Etapa 5 — Importar dados do `.backup` (Max roda no computador com comando preparado)
- Conta do Max (`auth.users` / `auth.identities`) preservando o mesmo `id`.
- Tabelas vazias: `pg_restore --data-only --no-owner --no-privileges` (sem `--clean`).
- Tabelas com dados no destino: conforme decisão da Etapa 2 (substituição só com backup da Etapa 3 + autorização; ou junção sem sobrescrever).

## Etapa 6 — Migrar "Criador Mídia" para o bucket `creator-media`
1. Criar no destino o bucket privado `creator-media` (`public: false`, limite 200 MB) e aplicar as 4 políticas `creator_media_*` em `storage.objects`.
2. Enviar os 3 arquivos preservando o caminho exato `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/...` pela tela **Storage** do destino.
3. Conferir que os 3 caminhos batem com `public.creator_assets`.

## Etapa 7 — Itens fora do `.backup` (reconfigurar à mão)
- **Secrets**: Groq, Cloudflare, chaves de cifra do GitHub Brain e dos webhooks (mesma chave de cifra para não invalidar segredos já salvos).
- **Login**: e-mail/senha funciona direto; Google OAuth exige configuração no destino e caminho alternativo fora de `@lovable.dev/cloud-auth-js` em `LoginPanel.tsx`.
- **6 cron jobs**: `global-intelligence`, `ninja-vigia`, `organic-publication`, `project-brain`, `radar-collect`, `search-console` (com segredo novo e sem duplicar enquanto o Cloud estiver ativo).
- **Edge Function legada**: `supabase/functions/payment-webhook` (publicar só se ainda estiver em uso).
- **Webhooks e OAuth externos**: Stripe, Kiwify, Hotmart, MCP OAuth, Google Ads/Search Console — atualizar URLs apenas na virada.

## Etapas 8 e 9 — Validação isolada e virada gradual
- Etapa 8: testar prévia com `VITE_SUPABASE_*` apontando para o destino, rodar a suíte de 30 testes e smoke autenticado nas telas principais sem alterar a produção.
- Etapa 9: somente com autorização final, atualizar `src/config/public-backend.ts` e variáveis do host, mantendo o Lovable Cloud ligado como plano de volta até validação completa.