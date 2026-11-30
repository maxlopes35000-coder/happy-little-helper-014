# Third-party OAuth providers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrar Webflow, Klaviyo e Canva à Central de Integrações existente por OAuth próprio, com PKCE quando exigido, vault server-side e probes oficiais.

**Architecture:** Reutilizar `integration-accounts.server.ts`, a tabela `integration_connections`, o callback OAuth e a readiness B3. Adicionar configuração específica por provider para URL, scopes, PKCE, autenticação do token endpoint, refresh e identidade; não criar um segundo motor OAuth.

**Tech Stack:** TypeScript, TanStack Start server routes, Node crypto, Supabase server client, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-30-third-party-oauth-providers-design.md`

## Global Constraints

- Secrets de cliente e tokens ficam somente server-side; nunca usar variáveis `VITE_*`.
- A autorização MCP/ChatGPT não é uma conexão OAuth do aplicativo.
- Status `connected` exige probe externo bem-sucedido.
- Iniciar com scopes read-only.
- Nenhuma campanha, design, publicação, post, site ou conteúdo será criado nesta fase.
- Não executar migration remota, deploy, merge ou alterar produção.
- Não declarar CI/testes aprovados enquanto GitHub Actions estiver bloqueado.
- Não implementar produção antes de observar teste RED; não contornar a ausência de runner.

## Review Focus

- Callback malicioso com state inválido, expirado, já consumido ou provider alterado deve falhar fechado.
- PKCE verifier precisa permanecer secreto e o challenge precisa ser S256 base64url sem padding.
- Respostas token sem access_token, scopes inválidos ou erros HTTP não podem persistir conexão.
- Probe de conta vazia ou site vazio não pode criar status conectado.
- Refresh sem token novo/rotação incompleta deve expirar ou exigir reautorização sem sobrescrever credenciais válidas.

---

## Arquivos e responsabilidades

- Modify: `src/services/integration-accounts.server.ts` — tipos/config por provider, PKCE, token exchange/refresh, identidade.
- Modify: `src/routes/api/integrations/oauth/start.ts` — allowlist explícita dos três IDs.
- Modify: `src/config/integrations.ts` — cards e scopes/requisitos.
- Modify: `src/services/integration-readiness.server.ts` — status baseado apenas em conexão persistida e probe; nenhum falso conectado.
- Modify: `.env.example` — nomes de variáveis server-only sem valores.
- Modify: `src/services/integration-accounts.server.test.ts` — testes de contrato e fluxo com fetch controlado.
- Modify: `src/services/integration-readiness.server.test.ts` — readiness fail-closed.
- Modify: `docs/B3_INTEGRATION_CHECKPOINT.md` e `PROGRESS.md` — status e bloqueios observados.

## Task 1: Provider contract e PKCE

**Interfaces:**
- Produces `OAuthProviderId` entries: `webflow`, `klaviyo`, `canva`.
- Produces provider fields: `tokenAuthMethod: "body" | "basic"`, `pkce: boolean`, `supportsRefresh: boolean`, plus provider-specific scopes and endpoints.

- [ ] Write test `creates S256 PKCE challenge from a persisted verifier for Klaviyo and Canva`; assert query has `code_challenge_method=S256`, challenge equals SHA-256/base64url(verifier), and verifier is not in URL.
- [ ] Run focused Vitest and observe RED caused by missing provider/PKCE behavior.
- [ ] Implement a pure PKCE helper and provider configuration.
- [ ] Run focused test and existing integration account tests; observe GREEN.
- [ ] Commit.

## Task 2: Provider-specific token exchange

**Consumes:** Task 1 provider contract.
**Produces:** exchange helper uses Basic auth for Klaviyo and Canva; body credentials only for providers whose official contract requires them.

- [ ] Write tests `sends Klaviyo code_verifier and Basic auth to a.klaviyo.com`, `sends Canva code_verifier and Basic auth to api.canva.com`, and `keeps Webflow exchange contract separate`.
- [ ] Run tests and observe RED.
- [ ] Implement provider-specific exchange without exposing secrets.
- [ ] Run focused and existing OAuth tests; observe GREEN.
- [ ] Commit.

## Task 3: Identity probes and persistence

**Consumes:** Task 2 token exchange.
**Produces:** account identity resolvers for Webflow, Klaviyo and Canva.

- [ ] Write tests `persists Klaviyo account ID only after accounts probe succeeds`, `persists Canva user/team identity from users/me`, `rejects Webflow OAuth when sites probe has no stable site identity`, and `does not persist connection after 401/429/5xx`.
- [ ] Run tests and observe RED.
- [ ] Implement bounded, server-side identity probes with safe error codes.
- [ ] Run focused and existing tests; observe GREEN.
- [ ] Commit.

## Task 4: Refresh, readiness and catalog

**Consumes:** Tasks 1–3.
**Produces:** three integration cards, readiness state, and provider-specific refresh policy.

- [ ] Write tests for Klaviyo/Canva refresh-token rotation and Webflow reauthorization when refresh is unsupported.
- [ ] Run tests and observe RED.
- [ ] Implement refresh handling, readiness and integration registry entries; update OAuth start allowlist.
- [ ] Add only server-side env names to `.env.example`.
- [ ] Run focused tests, full test suite, typecheck and lint; observe GREEN.
- [ ] Commit.

## Task 5: Documentation and handoff

**Consumes:** Tasks 1–4.
- [ ] Update B3 checkpoint and PROGRESS with implementation evidence and remaining provider-app setup.
- [ ] Review every claim against test output and probe evidence.
- [ ] Create/update draft PR; do not merge or deploy.
- [ ] Keep provider status non-connected until user registers apps, adds secrets in hosting settings, completes OAuth and probes successfully.

## Current execution blocker

This plan is prepared but **production-code implementation is not started**. The repository has no currently available verified test runner through the connected GitHub tools, and GitHub Actions is blocked by the previously reported billing/limit condition. Do not skip RED/GREEN. First restore a no-cost test execution path or wait for Actions to be usable; do not recommend raising spending limits as a default.
