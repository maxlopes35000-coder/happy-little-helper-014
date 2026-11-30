# Auditoria de prontidão — Cloudflare Workers

**Data:** 30/11/2026  
**Repositório:** `maxlopes35000-coder/happy-little-helper-014`  
**Estado:** auditoria concluída; migração de runtime ainda NÃO aplicada; nenhum deploy executado.

## Decisão técnica

O destino correto é **Cloudflare Workers com Static Assets**, usando o plugin oficial `@cloudflare/vite-plugin` integrado ao TanStack Start. Não criar um projeto Cloudflare Pages convencional para esta aplicação.

Referências oficiais:
- https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/
- https://developers.cloudflare.com/workers/static-assets/migration-guides/vercel-to-workers/tanstack-start/

## Evidências encontradas no repositório

1. O projeto usa Vite e TanStack Start:
   - `@tanstack/react-start`: `1.168.60`
   - `@tanstack/react-router`: `1.170.41`
   - `@tanstack/router-plugin`: `1.168.42`
   - O guia oficial de migração exige compatibilidade do conjunto TanStack e recomenda atualizar os pacotes envolvidos juntos. Os próprios releases publicam números distintos entre famílias (por exemplo, React Start e Router Plugin podem compartilhar uma linha enquanto React Router tem patch próprio); portanto, não aplicar uma igualdade numérica cega a todos os pacotes. O conjunto atual precisa ser comparado com a matriz de dependências do release correspondente antes de alterar o lockfile. **Não atualizar automaticamente** sem validar peers e changelog.

2. O projeto usa Bun e mantém `bun.lock` (aprox. 315 KB). A divergência foi corrigida nesta branch: `.github/workflows/ci.yml` agora fixa Bun `1.2.19`, igual aos workflows `ninja-promax-ci` e `c16-production-gate`. O lockfile não foi alterado nem re-resolvido. Próximo passo: adicionar as dependências Cloudflare usando exatamente Bun `1.2.19` e confirmar `bun install --frozen-lockfile`.

3. `vite.config.ts` importa `@lovable.dev/vite-tanstack-config`. O wrapper inclui Nitro e aplica configuração de runtime; também contém lógica condicional para Vercel e Railway. A migração precisa remover Nitro apenas do caminho Cloudflare sem quebrar o fluxo Lovable/Vercel/Railway. O guia oficial usa o plugin Cloudflare como primeiro plugin Vite e substitui o adaptador Nitro nesse alvo.

4. Existe um entrypoint customizado `src/server.ts`, com wrapper de erros e cabeçalhos de segurança, que importa `@tanstack/react-start/server-entry`. Ele foi preservado e agora contém um dispatcher `scheduled` para os dois cron expressions, que invoca as rotas TanStack internamente via `handler.fetch`, com `POST` e Bearer token. O dispatcher exige `CRON_SECRET` ou `NINJA_INTEGRATION_CRON_SECRET` e falha explicitamente se faltar segredo ou se a rota responder fora de 2xx. A implementação ainda precisa de build e teste no runtime Workers antes de ser considerada validada.

5. `vercel.json` define dois cron jobs:
   - `/api/cron/ads-control` — diariamente às 00:00 UTC. A rota aceita `GET` e `POST` e usa `authenticateAnyCronRequest`.
   - `/api/organic-publication/worker` — diariamente às 03:00 UTC. A rota aceita somente `POST` e valida `CRON_SECRET` ou `NINJA_INTEGRATION_CRON_SECRET`.
   
   A integração Worker deve despachar cada evento `scheduled` por uma requisição HTTP interna `POST` à rota correspondente, incluindo `Authorization: Bearer <secret>` e preservando o horário UTC. O primeiro cron também pode receber `GET`, mas usar `POST` padroniza o despacho. Não chamar os jobs durante build/preview e não duplicar agendamentos entre Vercel e Cloudflare na ativação.

6. Há uso de `process.env` em vários módulos server-side. A documentação oficial atual do Cloudflare confirma que, com `nodejs_compat` e `nodejs_compat_populate_process_env`, bindings e secrets são expostos por `process.env`; para datas de compatibilidade a partir de 2025-04-01 esse preenchimento é padrão. Como o alvo usará uma data atual de 2026, não é necessário refatorar cegamente todas as leituras. Ainda é obrigatório inventariar nomes de variáveis, configurar cada binding/secret no Worker e testar o acesso em runtime; nunca copiar valores secretos para arquivos versionados. Referência: https://developers.cloudflare.com/workers/configuration/environment-variables/.

7. O `.gitignore` agora ignora `.wrangler/` e `.dev.vars*`, cobrindo arquivos locais de variáveis do Wrangler.

8. Não foi encontrado `wrangler.jsonc` nem dependência direta de `@cloudflare/vite-plugin` ou `wrangler` no `package.json` da branch principal.

## Bloqueios antes de ativar o Worker

- [ ] Confirmar/alinhar o conjunto compatível de TanStack Start/Router/Router Plugin pelas peer dependencies e changelogs (não forçar versões numericamente iguais), com testes.
- [x] Padronizar a versão do Bun nos workflows para `1.2.19` (commit nesta branch; lockfile preservado).
- [ ] Adicionar `@cloudflare/vite-plugin` e `wrangler` usando Bun e atualizar `bun.lock` de forma reproduzível.
- [ ] Criar configuração Wrangler com nome explícito `happy-little-helper-014`, entrypoint customizado e compatibilidade atual; sem campo `assets` manual.
- [ ] Criar config Vite isolada para Cloudflare sem retirar suporte existente a Vercel/Railway/Lovable.
- [x] Implementar o dispatcher `scheduled` para os dois crons, mantendo `vercel.json` intacto; [ ] validar autenticação, respostas e runtime em preview Workers antes de qualquer cutover.
- [ ] Inventariar nomes de variáveis e configurar/testar os bindings e secrets necessários no runtime Worker, sem expor valores.
- [ ] Verificar APIs Node-only e dependências transitivas incompatíveis com Workers.
- [x] Adicionar `public/_headers` para cache de assets; [ ] executar `cf-typegen` e incluir/validar os tipos gerados no TypeScript.
- [ ] Executar build, preview local no runtime Workers, testes e smoke tests de rotas/API/server functions.
- [ ] Só então preparar o projeto Worker no painel Cloudflare. Não publicar, alterar DNS nem substituir Vercel sem aprovação explícita.

## Verificação CI observada

Na execução associada ao commit de preparação, os quatro workflows (`CI`, `C16 Production Gate`, `C8 Commerce Gate` e `ninja-promax-ci`) foram disparados. As execuções anteriores terminaram com falha na etapa de lint; a saída de `ninja-promax-ci` registrou 80 erros e 73 avisos em múltiplos arquivos. Na nova rodada, `bun install --frozen-lockfile`, TypeScript validation, Unit tests, build de produção e os gates de produto/segurança/infra/runtime concluíram com sucesso no workflow principal. A etapa de lint desse workflow também terminou com falha. A execução `ninja-promax-ci` registrou 80 erros e 73 avisos de lint; C16 e C8 também falharam na mesma etapa. TypeScript, testes, build e gates restantes passaram no workflow principal. Portanto, ainda não há CI totalmente verde. Os erros precisam ser tratados com correções reais em frente própria, sem desativar regras nem misturar refatorações amplas à migração Cloudflare.

O deploy Preview do Vercel para este branch também retornou `BUILD_FAILED` / `Resource provisioning failed`. A consulta de eventos de build não retornou logs; portanto, não há evidência de erro de compilação da aplicação nesse evento. O mesmo tipo de falha aparece nos previews do PR #8. Isso deve ser investigado como bloqueio de provisionamento/infraestrutura do Vercel, separado do lint do GitHub Actions.

## Compatibilidade do Vite — bloqueio confirmado

O `vite.config.ts` atual não é uma configuração Vite independente: importa `@lovable.dev/vite-tanstack-config`, que injeta TanStack Start, React, Tailwind, alias, dedupe e Nitro. O projeto também usa `mcpPlugin()` e define backend público a partir do ambiente de build. Apenas adicionar `cloudflare()` por `vite.plugins` não remove o Nitro já injetado pelo wrapper e pode deixar dois adaptadores concorrentes. A abordagem segura é criar um Vite config específico para Cloudflare que reproduza explicitamente os plugins necessários e mantenha o `vite.config.ts` original para Lovable/Vercel/Railway, ou obter suporte oficial do wrapper para desativar Nitro. Não modificar o config atual por tentativa.

O nome npm atual é `tanstack_start_ts`, portanto o Wrangler deve declarar explicitamente `happy-little-helper-014` como nome do Worker, conforme a orientação oficial.

## Segurança e escopo desta etapa

- Nenhum secret, token, OAuth, banco de dados, Auth, Storage, cron de produção, domínio ou DNS foi alterado.
- Nenhum deploy foi disparado.
- Vercel e Railway permanecem intactos.
- Esta branch contém somente esta auditoria; não representa uma migração pronta para produção.

## Próxima sequência recomendada

1. Validar o conjunto TanStack por release/changelog e peer dependencies; definir as versões exatas compatíveis.
2. Adicionar `@cloudflare/vite-plugin` e `wrangler` via Bun `1.2.19`, gerando `bun.lock` em CI controlado e reproduzível.
3. Criar Vite config isolado para Cloudflare sem alterar o caminho Lovable/Vercel/Railway.
4. Gerar tipos Wrangler, validar o dispatcher `scheduled`, executar build e preview Workers e smoke tests.
5. Resolver os erros de lint preexistentes em frente separada; não relaxar regras nem mascarar falhas.
6. Solicitar confirmação do usuário antes de qualquer criação/publicação do Worker no painel Cloudflare.


## Implementação isolada em preparação — 30/11/2026

Foi criada uma trilha Cloudflare separada, sem substituir a configuração Vite padrão:

- `vite.cloudflare.config.ts` usa o plugin oficial `@cloudflare/vite-plugin` antes de TanStack Start e React, mantendo Tailwind, aliases do tsconfig, dedupe React, divisão de chunks e injeção somente dos valores públicos de backend já documentados.
- `vite.config.ts` continua preservado para Lovable/Vercel/Railway; o adaptador Nitro não foi removido do pipeline existente.
- `wrangler.jsonc` aponta para o entrypoint customizado `src/server.ts`, preservando o wrapper de segurança e o handler `scheduled`. Os dois cron expressions já existentes em `vercel.json` foram espelhados em `triggers.crons`; isto é configuração versionada, ainda não ativada em produção.
- `package.json` tem scripts separados `dev:cloudflare`, `build:cloudflare`, `preview:cloudflare` e `cf-typegen`. Nenhum script de deploy foi adicionado.
- `tsconfig.json` inclui a nova configuração Vite.

### Dependências reproduzíveis

O workflow `.github/workflows/cloudflare-deps-bootstrap.yml` foi adicionado para executar Bun 1.2.19 e gerar `package.json` + `bun.lock` com o plugin Cloudflare 1.70.2 e Wrangler 4.168.0. A versão do plugin aceita Vite 8 e requer Wrangler 4.168.0 ou superior. O workflow só atua na branch desta migração e não publica/deploya o Worker.

### Validações ainda obrigatórias

- [ ] Confirmar que o workflow de dependências concluiu e que o lockfile foi gerado pelo Bun.
- [ ] Executar typecheck, lint e build específico Cloudflare.
- [ ] Executar preview local no runtime Workers e smoke tests de SSR, server functions, APIs e rotas.
- [ ] Testar os dois handlers agendados por simulação local, verificando autenticação e idempotência.
- [ ] Auditar APIs Node-only e bindings/secrets exigidos pelo runtime.
- [ ] Verificar tamanho do bundle Worker e limites aplicáveis.
- [ ] Somente após todas as validações, preparar um plano de ativação sem cron duplicado e sem cutover automático.

**Estado:** configuração e trilha de instalação preparadas no GitHub; ainda não há build Cloudflare aprovado, Worker criado, deploy, domínio ou DNS alterado. Vercel e Railway permanecem intactos.


## Auditoria adicional de APIs de runtime

Busca de código no repositório (branch desta migração):

- Não foi encontrado uso de `node:child_process` em código do produto.
- As referências a `node:fs` encontradas estão em scripts/testes, não em módulos server-side da aplicação.
- Os módulos server-side usam `node:crypto` para `randomUUID`, SHA-256, HMAC, comparação de assinatura e criptografia AES. Essas APIs precisam ser confirmadas pelo build/preview em Workers; não substituir por implementações próprias sem necessidade.
- Há leituras de `process.env` em módulos server-side. O Worker foi configurado com compatibilidade de 30/11/2026, que ativa a compatibilidade Node atual; ainda é obrigatório validar os nomes das bindings/secrets em runtime. Nenhum valor secreto foi copiado para o repositório.
- O entrypoint customizado agora chama o handler TanStack com a assinatura documentada `fetch(request)`; as bindings são usadas pelo dispatcher de Cron e a autenticação das rotas permanece no código existente.

Isto é uma auditoria estática, não comprovação de compatibilidade runtime. O workflow Cloudflare Workers Build Gate é a próxima evidência necessária.
