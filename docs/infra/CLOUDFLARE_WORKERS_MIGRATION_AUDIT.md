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
   - O guia oficial pede manter os pacotes TanStack do framework em um conjunto compatível. As versões dos pacotes do ecossistema não são necessariamente numericamente idênticas (os próprios changelogs mostram versões coordenadas distintas). **Não atualizar automaticamente**: verificar peer dependencies, matriz de versões e changelogs antes de qualquer atualização.

2. O projeto usa Bun e mantém `bun.lock` (aprox. 315 KB). Os workflows `ninja-promax-ci` e `c16-production-gate` fixam Bun `1.2.19`, enquanto `ci.yml` usa `latest`; isso cria risco de lockfile não reproduzível. O arquivo não deve ser editado manualmente nem re-resolvido de forma ampla. Padronizar a versão do Bun nos workflows antes de gerar o lockfile; adicionar as dependências Cloudflare com Bun `1.2.19` e confirmar `bun install --frozen-lockfile`.

3. `vite.config.ts` importa `@lovable.dev/vite-tanstack-config`. O wrapper inclui Nitro e aplica configuração de runtime; também contém lógica condicional para Vercel e Railway. A migração precisa remover Nitro apenas do caminho Cloudflare sem quebrar o fluxo Lovable/Vercel/Railway. O guia oficial usa o plugin Cloudflare como primeiro plugin Vite e substitui o adaptador Nitro nesse alvo.

4. Existe um entrypoint customizado `src/server.ts`, com wrapper de erros e cabeçalhos de segurança, que importa `@tanstack/react-start/server-entry`. Deve ser preservado e adaptado como entrypoint Worker, não descartado.

5. `vercel.json` define dois cron jobs:
   - `/api/cron/ads-control` — diariamente às 00:00 UTC.
   - `/api/organic-publication/worker` — diariamente às 03:00 UTC.
   
   O guia de migração exige migrar crons para um handler `scheduled` no entrypoint Worker e declarar `triggers.crons` no Wrangler. Isso requer preservar autenticação, comportamento e semântica dos jobs. Não executar os jobs durante build/preview.

6. Há uso de `process.env` em vários módulos server-side, incluindo autenticação de cron, integrações, provedores e configurações. A migração deve inventariar os nomes de variáveis sem expor valores e criar uma camada de acesso compatível com bindings do Workers (`cloudflare:workers` / `env`). Não copiar segredos para arquivos versionados.

7. O `.gitignore` já ignora `.wrangler/` e `.dev.vars`, mas ainda deve incluir `.dev.vars*` conforme o guia oficial.

8. Não foi encontrado `wrangler.jsonc` nem dependência direta de `@cloudflare/vite-plugin` ou `wrangler` no `package.json` da branch principal.

## Bloqueios antes de ativar o Worker

- [ ] Confirmar/alinhar o conjunto compatível de TanStack Start/Router/Router Plugin pelas peer dependencies e changelogs (não forçar versões numericamente iguais), com testes.
- [ ] Padronizar a versão do Bun nos workflows (hoje há `latest` e `1.2.19`) antes de atualizar `bun.lock`.
- [ ] Adicionar `@cloudflare/vite-plugin` e `wrangler` usando Bun e atualizar `bun.lock` de forma reproduzível.
- [ ] Criar configuração Wrangler com nome explícito `happy-little-helper-014`, entrypoint customizado e compatibilidade atual; sem campo `assets` manual.
- [ ] Adaptar o `vite.config.ts` sem retirar suporte existente a Vercel/Railway/Lovable.
- [ ] Implementar e testar o handler `scheduled` para os dois cron jobs do Vercel; confirmar autenticação e métodos antes de remover a configuração Vercel.
- [ ] Inventariar variáveis de ambiente e mapear leitura de secrets/bindings no runtime Worker, sem expor valores.
- [ ] Verificar APIs Node-only e dependências transitivas incompatíveis com Workers.
- [ ] Adicionar `public/_headers` para cache de assets, `cf-typegen` e incluir os tipos gerados no TypeScript.
- [ ] Executar build, preview local no runtime Workers, testes e smoke tests de rotas/API/server functions.
- [ ] Só então preparar o projeto Worker no painel Cloudflare. Não publicar, alterar DNS nem substituir Vercel sem aprovação explícita.

## Segurança e escopo desta etapa

- Nenhum secret, token, OAuth, banco de dados, Auth, Storage, cron de produção, domínio ou DNS foi alterado.
- Nenhum deploy foi disparado.
- Vercel e Railway permanecem intactos.
- Esta branch contém somente esta auditoria; não representa uma migração pronta para produção.

## Próxima sequência recomendada

1. Resolver o alinhamento de versões TanStack e validar a atualização com o CI.
2. Atualizar dependências/lockfile via Bun.
3. Fazer a adaptação Worker em commits pequenos e independentes.
4. Criar PR draft, executar CI e preview isolado.
5. Solicitar confirmação do usuário antes de qualquer criação/publicação do Worker no painel Cloudflare.
