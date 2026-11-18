# Mapa de dependências Lovable — preparação de migração (2026-11-18)

## Objetivo e limites
Este mapa identifica dependências técnicas que precisam ser substituídas ou reconfiguradas antes de retirar o Lovable Cloud. Foi preparado em branch isolada, sem alterar produção.

**Não é uma migração.** Não houve leitura do banco Cloud pausado, cópia de dados, alteração de autenticação, troca de endpoint, remoção de pacote, mudança de secrets, publicação ou deploy.

## Dependências confirmadas no código

| Área | Evidência | Impacto | Tratamento futuro |
|---|---|---|---|
| Endpoint e projeto do backend | `src/config/public-backend.ts` define endpoint `*.lovable.cloud`, publishable key e project ID `wubpydtahcffuiqpmcrc`. | O navegador pode continuar apontando para Lovable Cloud. | Tornar configuração exclusivamente por ambiente; validar URL/projeto no build e falhar de forma explícita se faltar configuração. |
| Injeção de ambiente no build | `vite.config.ts` chama `missingBackendDefines` para preencher valores públicos ausentes. | Build sem variáveis injeta o backend antigo como fallback. | Remover fallback Lovable somente depois de preparar e testar ambiente de staging no Supabase independente. |
| Cliente Supabase do frontend | `src/integrations/supabase/client.ts` usa `VITE_SUPABASE_URL`, `SUPABASE_URL` e uma constante de reserva. | Há mais de uma fonte possível para a URL; risco de build apontar para projeto diferente do pretendido. | Unificar fonte de configuração e validar projeto/ambiente no arranque. |
| OAuth Lovable | `src/integrations/lovable/index.ts` chama `createLovableAuth` de `@lovable.dev/cloud-auth-js`; `src/components/entry/LoginPanel.tsx` usa `lovable.auth.signInWithOAuth("google")`. | Login Google tem dependência explícita de autenticação Lovable e precisa ser migrado separadamente. | Reimplementar com Supabase Auth e provedores/callbacks configurados no destino; testar login, retorno, logout, refresh e recuperação de sessão. |
| Migrações Drizzle | `drizzle.config.ts` usa `LOVABLE_DB_MIGRATION_URL`. | Ferramentas de migração ainda esperam variável de conexão Lovable. | Trocar por variável server-only neutra (ex.: `DATABASE_URL`) e manter segredos fora do cliente/repositório. |
| MCP e rotas geradas | `vite.config.ts` carrega `@lovable.dev/mcp-js`; há `src/routes/mcp.ts`, `src/routes/[.well-known]/oauth-protected-resource.ts`, `src/lib/mcp/index.ts`, ferramentas de leitura e `src/lib/mcp/supabase.ts`. | A camada MCP é parte funcional da aplicação, não apenas um pacote sobrando. | Decidir se o endpoint MCP será mantido; se sim, substituir autenticação/servidor de forma compatível e testar OAuth protegido e ferramentas por usuário. |
| Gateway/conectores Google | `src/lib/search-console.server.ts`, `src/services/radar/collectors.ts` e readiness usam `LOVABLE_API_KEY` junto de chaves de conexão. | Algumas integrações usam a ponte de conectores Lovable, não só o banco. | Mapear cada conector para API oficial direta ou manter ponte explicitamente aprovada; não remover a chave sem substituição funcional. |
| Jobs/cron | `src/integrations/supabase/cron-auth.ts` usa `LOVABLE_CRON_SECRET` e `LOVABLE_CRON_SECRET_PREVIOUS`. | O nome da variável é Lovable, mas o uso observado é autenticação de cron no servidor. | Renomear de forma coordenada, atualizar Vercel e chamadas agendadas, permitir rotação segura e testar rejeição/aceitação. |
| Dependências e lockfile | `package.json` e `bun.lock` incluem `@lovable.dev/cloud-auth-js`, `@lovable.dev/mcp-js` e `@lovable.dev/vite-tanstack-config`. | Remoção precipitada pode quebrar login, rotas MCP ou build. | Remover somente após substituição e testes; atualizar lockfile e executar lint, typecheck, suíte e build. |

## Riscos que bloqueiam o cutover
1. A origem autoritativa continua sendo o Lovable Cloud indicado no build publicado, mas o backend está pausado e não foi possível consultar seu conteúdo.
2. O Supabase independente `piyqajwbrhewxisgkzgg` está ativo, mas o inventário anterior encontrou apenas um conjunto mínimo de identidade/workspace/projeto e tabelas operacionais/Storage vazios. Não há evidência de que seja uma cópia integral da produção.
3. Auth, Storage, Edge Functions, secrets, OAuth, webhooks e tarefas agendadas exigem migração própria; copiar apenas tabelas não basta.
4. Não é seguro apontar o frontend para o destino até validar IDs/contagens, permissões, sessões e fluxos críticos em staging.

## Sequência segura de execução
- **A — Recuperar origem:** após a renovação gratuita do Cloud, tentar Wake up; se não funcionar, abrir solicitação ao suporte Lovable para reativação temporária/exportação.
- **B — Preservar:** exportar banco e arquivos; guardar cópias seguras; inventariar funções, secrets por nome, OAuth/callbacks e webhooks. Não publicar credenciais em issues, commits ou chat.
- **C — Comparar:** schema, migrations, RLS, grants, policies, triggers, funções, IDs/contagens, Auth e objetos Storage.
- **D — Restaurar staging:** importar no Supabase independente, ajustar Auth/Storage/functions e testar com dados controlados.
- **E — Validar:** login Google e e-mail, sessão, recuperação de senha, RLS multiusuário, CRUD, Radar, CRM, produtos, campanhas, Creator, Ninja AI, cron e webhooks.
- **F — Cutover aprovado:** somente com evidências, backup restaurável e plano de rollback; preservar Lovable Cloud até confirmação pós-corte.
- **G — Desacoplar:** remover SDKs e variáveis Lovable uma a uma após prova de substituição.

## Critério de conclusão
Nenhum item será marcado como concluído só por compilar. Cada substituição precisa de teste funcional e evidência; integrações externas precisam autenticar e executar uma operação real segura. Se uma API gratuita não existir, registrar limitação em vez de simular conexão.

## Evidência e escopo da busca
Busca de código realizada no repositório em 18/11/2026 para `@lovable.dev/cloud-auth-js`, `createLovableAuth`, `lovable.auth`, `lovable.cloud`, `LOVABLE_DB_MIGRATION_URL`, `@lovable.dev/mcp-js`, `VITE_SUPABASE_URL` e `LOVABLE_`. A busca de código do conector consulta o branch padrão; os caminhos listados devem ser revalidados na branch de trabalho antes de qualquer edição de código. Este mapa é deliberadamente um inventário inicial, não uma afirmação de que todos os usos indiretos foram encontrados.

## Achado crítico adicional — dois destinos no código (revalidação na branch)
A leitura direta dos arquivos na branch desta auditoria confirmou uma divergência que merece prioridade:

- `src/config/public-backend.ts` injeta `https://c--87600a91-e101-4e0f-88e5-48641df5d25b-prod.lovable.cloud` e project ID `wubpydtahcffuiqpmcrc` quando o ambiente de build não fornece os valores.
- `src/integrations/supabase/client.ts` mantém como fallback `https://piyqajwbrhewxisgkzgg.supabase.co` (projeto Supabase independente).
- `vite.config.ts` aplica `missingBackendDefines` durante o build.

**Conclusão:** o endereço independente no cliente não prova que a aplicação publicada esteja usando esse projeto. Quando as variáveis Vite estão ausentes, o build injeta o destino Lovable Cloud antes do fallback do cliente. Isso explica por que trocar ou observar apenas a constante do cliente pode levar a uma conclusão errada.

**Ação segura futura:** criar uma configuração única e explícita por ambiente (desenvolvimento/staging/produção), adicionar validação de project ID/host esperado e testes que falhem se staging/produção apontarem ao projeto errado. Só fazer essa alteração em código depois de definir o ambiente de staging e provar o destino com credenciais de configuração válidas. Não mudar o build publicado durante a recuperação do banco de origem.
