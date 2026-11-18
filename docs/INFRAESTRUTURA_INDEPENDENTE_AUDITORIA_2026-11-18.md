# Infraestrutura independente — auditoria inicial (2026-11-18)

## Escopo desta branch
Branch isolada: `infra/independencia-cloud-2026-11-18`, criada a partir de `main`.
Nenhuma alteração foi feita em `main`, no deploy publicado, em credenciais, em tabelas ou em dados de usuários.
Este documento registra a auditoria inicial e os bloqueios antes de qualquer migração.

## Evidências do repositório
- `supabase/config.toml` aponta para o projeto Supabase `piyqajwbrhewxisgkzgg`.
- `src/integrations/supabase/client.ts` contém fallback de cliente para esse projeto, mas permite que `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` do ambiente substituam o fallback.
- `src/config/public-backend.ts` injeta como valores públicos padrão um endpoint `*.lovable.cloud` e o project ID `wubpydtahcffuiqpmcrc`.
- `vite.config.ts` aplica esses valores quando o build não recebe variáveis `VITE_*`. Portanto, o build publicado pode apontar para Lovable Cloud mesmo com `supabase/config.toml` apontando para o projeto Supabase independente.
- `src/integrations/lovable/index.ts` usa `@lovable.dev/cloud-auth-js` para OAuth. O fluxo de autenticação ainda possui dependência explícita do SDK de autenticação Lovable.
- `drizzle.config.ts` usa `LOVABLE_DB_MIGRATION_URL`, outro ponto de dependência que precisa ser abstraído e migrado com cuidado.
- `package.json` inclui `@lovable.dev/cloud-auth-js` e `@lovable.dev/mcp-js`; não remover antes de mapear todas as referências e rotas geradas.

## Evidências do projeto Supabase conectado
A conexão administrativa identificou o projeto NINJA PROMAX e tabelas públicas com RLS habilitado, incluindo profiles, organizations, organization_members, workspaces, projects, products, campaigns, CRM, creator, commerce, integrations, Radar, Ninja AI, filas, cache e auditoria.
O inventário retornou registros em profiles, organizations, organization_members, workspaces, projects, onboarding_progress, ninja_retention_policies, ninja_cleanup_runs e ninja_api_endpoint_registry. Várias tabelas operacionais apareceram vazias.
Esses dados confirmam que existe uma base Supabase estruturada, mas NÃO provam que ela contém a conta e todos os dados atualmente utilizados pela aplicação publicada.

## Risco principal
Há três referências diferentes a reconciliar antes de qualquer troca:
1. Projeto Supabase independente indicado pelo config e pelo fallback do cliente.
2. Projeto Lovable Cloud indicado pelos valores injetados no build.
3. Projeto de banco/migração indicado por `LOVABLE_DB_MIGRATION_URL`.

Não presumir que sejam o mesmo banco. Não apontar o frontend para outro projeto antes de identificar o banco autoritativo e comprovar a presença dos dados reais do usuário.

## Plano seguro
1. Inventariar todos os usos de autenticação Lovable, Supabase, banco Postgres, Storage, Edge Functions, cron/jobs, webhooks, secrets e OAuth.
2. Identificar o banco autoritativo da aplicação publicada e obter backup/exportação verificável antes de qualquer mudança.
3. Comparar schema, migrations, RLS, grants, triggers, funções, buckets, policies e contagens/IDs de registros entre origem e destino.
4. Planejar migração de Auth e identidade de usuários separadamente dos dados relacionais; não copiar hashes/tokens de forma improvisada.
5. Migrar Storage com verificação de objetos e permissões.
6. Adaptar OAuth, callbacks, API routes, jobs e webhooks para o novo backend.
7. Executar testes em ambiente isolado e validar login, recuperação de senha, sessões, RLS, CRUD e fluxos críticos.
8. Só propor cutover após validação e plano de rollback. Manter Lovable Cloud intacto até aprovação e confirmação de que o destino contém os dados.
9. Depois do cutover, remover dependências Lovable uma a uma, apenas quando substitutas estiverem testadas.

## Política de custos e limites
A arquitetura deve priorizar cotas gratuitas, cache, tarefas assíncronas e provedores alternativos, mas nunca prometer capacidade infinita ou custo zero garantido. Cada serviço terá limites, política de retenção, alertas e fallback. Geração de IA pesada continuará condicionada a computação disponível.

## Estado
- 🟢 Branch isolada criada.
- 🟢 Auditoria inicial de configuração e inventário de tabelas realizada.
- 🟡 Identificação do banco autoritativo ainda pendente.
- 🔴 Migração de Auth, banco, Storage e funções ainda não iniciada.
- 🔴 Cutover para Supabase independente ainda não autorizado tecnicamente.
- 🟢 Nenhum dado ou ambiente de produção alterado.
