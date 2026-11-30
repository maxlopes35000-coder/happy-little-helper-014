# NINJA PROMAX — Operação Independência (Relatório Sanitizado)

Data UTC: 2026-11-30
Origem (produção ativa, intocada): Lovable Cloud (`happy-little-helper-014.lovable.app`)
Destino independente alvo: projeto já existente (`[IDENTIFICADOR REDIGIDO]`, região `sa-east-1` informada pelo dono; não criado nenhum projeto novo)
Firebase: não conectado e não bloqueante nesta etapa.

---

## 1. Painel de Progresso

### 🟢 Concluído e testado
- **Hospedagem alternativa pronta no código (`vite.config.ts`)**: build já detecta `VERCEL=1` (preset Nitro `vercel`) e `RAILWAY_ENVIRONMENT` (preset `node_server`), mantendo Lovable/Cloudflare como padrão sem alterar produção.
- **Endereçamento de backend configurável (`src/config/public-backend.ts`)**: `missingBackendDefines` respeita `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_PROJECT_ID` quando fornecidos no ambiente de build (Vercel/Railway) e só aplica o fallback do Lovable Cloud quando ausentes (`src/config/public-backend.test.ts` — 4/4 OK).
- **Google OAuth desacoplado do Lovable Cloud (`src/lib/auth-provider-mode.ts` + `src/components/entry/LoginPanel.tsx`)**: mantém `lovable.auth.signInWithOAuth` quando apontado para `*.lovable.cloud` (produção atual intocada) e alterna automaticamente para `supabase.auth.signInWithOAuth({ provider: "google" })` quando apontado para `*.supabase.co` ou com `VITE_AUTH_PROVIDER_MODE=supabase` (`src/lib/auth-provider-mode.test.ts` — 4/4 OK).
- **Autenticação de crons desacoplada (`src/lib/cron-auth.server.ts`)**: todos os 6 endpoints `/api/public/cron/*` e `/api/cron/ads-control` agora aceitam `LOVABLE_CRON_SECRET`, `LOVABLE_CRON_SECRET_PREVIOUS`, `CRON_SECRET` (Vercel Cron) e `NINJA_INTEGRATION_CRON_SECRET` com comparação em tempo constante via WebCrypto, e respondem a `GET` e `POST` (`src/lib/cron-auth.server.test.ts` — 3/3 OK).
- **Origem pública configurável (`src/services/inbound-webhooks.ts`, `src/lib/sales-pages.server.ts`, `src/lib/offer-plans.functions.ts`)**: aceita `VITE_PUBLIC_SITE_URL` e `PUBLIC_SITE_URL` (HTTPS), mantendo `https://happy-little-helper-014.lovable.app` como padrão (`src/services/inbound-webhooks.test.ts` — 12/12 OK).
- **IA gratuita já independente de créditos Lovable**: rotas de chat, diagnóstico, tradução, imagem e transcrição já usam `free-ai.server.ts` e provedores configurados via secrets (`GROQ_API_KEY`, `CLOUDFLARE_*`, `GITHUB_MODELS_TOKEN`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY`).
- **Inventário de origem, backups e mídia lidos nesta janela (somente leitura)**: 1 usuário Auth, 2 buckets de Storage, 4 arquivos, 6 crons ativos e 22 nomes de segredos confirmados.
- **Build e testes locais**: 23/23 testes (4 arquivos) passando e build automático `build OK`.

### 🟡 Parcial ou aguardando validação
- **Pacote SQL aditivo em `docs/migracao/pacote-piyqaj/`**: sintaxe PostgreSQL validada offline e métricas 16/16 conferidas na origem, mas **não executado nem comparado contra o catálogo vivo do destino**.
- **Integridade binária do backup `happy-little-helper-014_261127.backup`**: arquivo localizado no bucket privado `database_export_27_11_26` (`4.353.066 bytes`), mas a leitura interna (`pg_restore --list`) não pode ser feita desta sessão; precisa ser conferida localmente na cópia já baixada por Max via `scripts/verify-dump.sh`.
- **Configuração de `vercel.json`**: hoje lista 2 crons (`/api/cron/ads-control` e `/api/organic-publication/worker`). Os 6 crons de `/api/public/cron/*` precisam ser agendados no plano escolhido (Vercel Pro, cron-job.org ou GitHub Actions) após ativar a hospedagem independente.
- **Conectores Google Ads, Analytics e Search Console**: hoje operam via gateway da Lovable (`LOVABLE_API_KEY` + `GOOGLE_*_API_KEY`). Fora da Lovable, exigem credenciais OAuth/API próprias (já existem segredos `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_API_KEY` e `YOUTUBE_API_KEY` cadastrados na origem).
- **MCP (`/mcp` e `/.well-known/oauth-protected-resource`)**: usa `@lovable.dev/mcp-js` com `VITE_SUPABASE_PROJECT_ID`; funciona no build independente desde que `VITE_SUPABASE_PROJECT_ID`, `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` apontem para o destino, mas exige teste ponta a ponta após deploy.

### 🔴 Bloqueios reais (e ação exata necessária)
1. **Leitura do banco independente (`[IDENTIFICADOR REDIGIDO]`) indisponível nesta sessão** — *Depende de Max*
   - **Causa confirmada pela plataforma**: o conector externo de banco só funciona em projetos sem Lovable Cloud; enquanto este projeto usa Lovable Cloud, a sessão só lê a origem.
   - **Ação exata**: no SQL Editor do projeto independente `[IDENTIFICADOR REDIGIDO]`, executar somente leitura `docs/migracao/pacote-piyqaj/verificacao/07_relatorio_divergencias.sql` e enviar aqui a saída sanitizada (apenas nomes de tabelas/funções/contagens, sem senhas, tokens ou dados pessoais).
2. **Validação binária do backup `.backup` baixado** — *Depende de Max*
   - **Causa**: o arquivo no bucket privado `database_export_27_11_26` não é baixável desta sessão (sem chave de serviço exposta) e não deve ser enviado ao chat/GitHub.
   - **Ação exata**: rodar `scripts/verify-dump.sh` (ou `confer-backup.ps1`) na cópia local `happy-little-helper-014_261127.backup` e compartilhar somente o resumo de saída (sem conteúdo de dados).
3. **Configuração de ambiente e segredos na hospedagem independente (Vercel) e no Auth/Storage do destino** — *Depende de Max (requer autorização antes de aplicar)*
   - **Ação exata**: criar/configurar projeto na Vercel apontando para o repositório GitHub (branch de homologação primeiro), preencher as variáveis de ambiente listadas na Seção 4 e ativar o provedor Google OAuth no Auth do projeto independente com callback `https://<dominio-independente>/auth`.
4. **Transferência de dados, Auth e Storage (`creator-media`) para o destino** — *Depende de autorização específica de Max após bloqueios 1 e 2*
   - **Ação exata**: somente após confirmar as divergências do destino e a integridade do backup, autorizar a aplicação aditiva em etapas e o upload dos 3 arquivos de `creator-media`.

---

## 2. Etapa 1 — Inventário Comparativo (Janela 2026-11-30 UTC)

| Item | Origem (Lovable Cloud — OBSERVADO) | Destino (`[IDENTIFICADOR REDIGIDO]`) |
|---|---|---|
| Tabelas públicas / View | 131 tabelas + 1 view (`radar_globe_points`), 131 com RLS | NÃO VERIFICADO nesta sessão (bloqueio de conector) |
| Colunas / FKs / Índices | 1.551 (tabelas) + 15 (view) / 250 FKs / 287 índices | NÃO VERIFICADO nesta sessão |
| Funções / Triggers / Policies | 72 `public` + 5 `private` / 80 + 1 Auth / 269 + 4 Storage | NÃO VERIFICADO nesta sessão |
| Usuários Auth (sem senhas/hashes) | 1 usuário (`id: [IDENTIFICADOR REDIGIDO]`, `role: authenticated`, `email_confirmed: true`, `provider: email`, criado em `2026-09-12 12:15:57 UTC`) | NÃO VERIFICADO nesta sessão |
| Buckets Storage | 2 privados: `creator-media` e `database_export_27_11_26` | NÃO VERIFICADO nesta sessão |
| Edge Functions | 0 (lógica 100% em TanStack Start `createServerFn` e `src/routes/api/*`) | NÃO APLICÁVEL |
| Tarefas agendadas (crons) | 6 ativas (detalhadas abaixo) | NÃO VERIFICADO / a configurar na hospedagem |
| Segredos cadastrados | 22 nomes verificados (valores nunca lidos) | NÃO VERIFICADO / a cadastrar na Vercel |

### Crons ativos observados na origem
1. `ninja-global-intelligence-hourly` — `0 * * * *` → `/api/public/cron/global-intelligence`
2. `ninja-radar-collect-hourly` — `20 * * * *` → `/api/public/cron/radar-collect`
3. `ninja-organic-publication-10min` — `*/10 * * * *` → `/api/public/cron/organic-publication`
4. `ninja-search-console-hourly` — `40 * * * *` → `/api/public/cron/search-console`
5. `project-brain-reindex` — `*/30 * * * *` → `/api/public/cron/project-brain`
6. `ninja-vigia-hourly` — `50 * * * *` → `/api/public/cron/ninja-vigia`

---

## 3. Etapa 2 — Backups e Mídia (Origem Lovable Cloud — OBSERVADO)

1. **Bucket `database_export_27_11_26`** (`public: false`, criado `2026-11-27 03:36:58 UTC`)
   - `happy-little-helper-014_261127.backup` — `application/octet-stream` — `4.353.066 bytes` (~4,15 MiB) — criado `2026-11-27 03:37:54 UTC`.
   - **Status**: presente e com tamanho compatível com o relatado (~4,2 MB); integridade interna (`pg_restore --list`) aguarda verificação local na máquina do dono.
2. **Bucket `creator-media`** (`public: false`, limite `209.715.200 bytes`, criado `2026-11-02 02:23:58 UTC`)
   - `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/5e6d39d2-55c7-4190-96ba-df2413211520.png` (`image/png`, `190.637 bytes`)
   - `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/e61338b9-9eab-4009-bab7-0f8f2fdb14c6.jpg` (`image/jpeg`, `172.154 bytes`)
   - `bdd3be7e-23fa-47d4-a332-b1b265b38af0/ia/ede20ab5-6a4d-4caf-bc59-49a4bd0555e6.png` (`image/png`, `1.646.747 bytes`)
   - **Total**: 3 arquivos, `2.009.538 bytes` (~1,92 MiB). Nenhuma restauração ou upload realizado.

---

## 4. Etapa 3 — Caminho Mais Curto para Operação Independente (com Rollback)

### Arquitetura independente recomendada (sem depender de créditos Lovable)
- **Código**: GitHub (branch dedicada de homologação → `main` só após validação).
- **Hospedagem**: Vercel (já suportada nativamente em `vite.config.ts` com `VERCEL=1` → Nitro preset `vercel`).
- **Banco / Auth / Storage**: projeto independente `[IDENTIFICADOR REDIGIDO]` (após backup do destino e migração aditiva validada).
- **IA**: provedores gratuitos já integrados (`GROQ_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `GITHUB_MODELS_TOKEN`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY`).

### Variáveis de ambiente necessárias na hospedagem independente (Vercel)
- **Frontend / Build (`VITE_*`)**:
  - `VITE_SUPABASE_URL` = URL do projeto independente `[IDENTIFICADOR REDIGIDO]`
  - `VITE_SUPABASE_PUBLISHABLE_KEY` = chave publishable do destino
  - `VITE_SUPABASE_PROJECT_ID` = `[IDENTIFICADOR REDIGIDO]`
  - `VITE_AUTH_PROVIDER_MODE` = `supabase` (opcional; já detectado automaticamente fora de `*.lovable.cloud`)
  - `VITE_PUBLIC_SITE_URL` = URL HTTPS da hospedagem independente
- **Servidor (privadas, nunca no navegador)**:
  - `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (do destino)
  - `PUBLIC_SITE_URL` = URL HTTPS da hospedagem independente
  - `CRON_SECRET` (e/ou `NINJA_INTEGRATION_CRON_SECRET`)
  - `NINJA_INTEGRATION_ENCRYPTION_KEY` (mesma chave da origem para preservar tokens cifrados, ou reconectar integrações após migração)
  - `GROQ_API_KEY`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `GITHUB_MODELS_TOKEN`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL`
  - Pagamentos/webhooks quando ativos: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ZYPHER_CLIENT_ID`, `ZYPHER_CLIENT_SECRET`
  - Google direto (substituindo gateway Lovable se necessário): `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_API_KEY`, `YOUTUBE_API_KEY`

### Sequência segura de implantação e rollback
1. **Pré-gate (somente leitura)**: Max envia saída sanitizada de `07_relatorio_divergencias.sql` no destino + resultado local de `scripts/verify-dump.sh`.
2. **Backup do destino**: gerar backup prévio do estado atual de `[IDENTIFICADOR REDIGIDO]` antes de qualquer DDL.
3. **Schema aditivo e dados no destino**: aplicar somente objetos ausentes/compatíveis (preservando o UUID `[IDENTIFICADOR REDIGIDO]` e sem sobrescrever tabelas exclusivas do destino) + criar bucket privado `creator-media` e subir os 3 arquivos.
4. **Preview na Vercel (homologação)**: subir branch independente na Vercel apontando para `[IDENTIFICADOR REDIGIDO]`; testar login e-mail/senha, Google OAuth, Dashboard, Radar, Ninja AI, Storage, webhooks e os 6 crons com `CRON_SECRET`.
5. **Cutover controlado (só com autorização explícita)**: apontar domínio/webhooks externos (Stripe/Kiwify/Hotmart/Zypher) para a URL independente e ativar agendador dos 6 crons.
6. **Rollback imediato**: a origem Lovable Cloud (`happy-little-helper-014.lovable.app`) permanece intacta e operacional durante toda a transição; qualquer anomalia volta imediatamente para a origem sem perda de dados.

---

## 5. Observação sobre o erro TS2339 informado na mensagem
- O erro `src/main.tsx(22,4): TS2339 ...` refere-se a um arquivo inexistente (`src/main.tsx` não existe neste projeto TanStack Start). Nenhuma propriedade fictícia foi adicionada em `Window`.