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

2. O projeto usa Bun e mantém `bun.lock` (aprox. 315 KB). A divergência foi corrigida nesta branch: `.github/workflows/ci.yml` agora fixa Bun `1.2.19`, igual aos workflows `ninja-promax-ci` e `c16-production-gate`. O lockfile não foi alterado nem re-resolvido. Próximo passo: adicionar as dependências Cloudflare usando exatamente Bun `1.2.19` e confirmar `bun install --frozen-lockfile`.

3. `vite.config.ts` importa `@lovable.dev/vite-tanstack-config`. O wrapper inclui Nitro e aplica configuração de runtime; também contém lógica condicional para Vercel e Railway. A migração precisa remover Nitro apenas do caminho Cloudflare sem quebrar o fluxo Lovable/Vercel/Railway. O guia oficial usa o plugin Cloudflare como primeiro plugin Vite e substitui o adaptador Nitro nesse alvo.

4. Existe um entrypoint customizado `src/server.ts`, com wrapper de erros e cabeçalhos de segurança, que importa `@tanstack/react-start/server-entry`. Deve ser preservado e adaptado como entrypoint Worker, não descartado.

5. `vercel.json` define dois cron jobs:
   - `/api/cron/ads-control` — diariamente às 00:00 UTC. A rota aceita `GET` e `POST` e usa `authenticateAnyCronRequest`.
   - `/api/organic-publication/worker` — diariamente às 03:00 UTC. A rota aceita somente `POST` e valida `CRON_SECRET` ou `NINJA_INTEGRATION_CRON_SECRET`.
   
   A integração Worker deve despachar cada evento `scheduled` por uma requisição HTTP interna `POST` à rota correspondente, incluindo `Authorization: Bearer <secret>` e preservando o horário UTC. O primeiro cron também pode receber `GET`, mas usar `POST` padroniza o despacho. Não chamar os jobs durante build/preview e não duplicar agendamentos entre Vercel e Cloudflare na ativação.

6. Há uso de `process.env` em vários módulos server-side. A documentação oficial atual do Cloudflare confirma que, com `nodejs_compat` e `nodejs_compat_populate_process_env`, bindings e secrets são expostos por `process.env`; para datas de compatibilidade a partir de 2025-04-01 esse preenchimento é padrão. Como o alvo usará uma data atual de 2026, não é necessário refatorar cegamente todas as leituras. Ainda é obrigatório inventariar nomes de variáveis, configurar cada binding/secret no Worker e testar o acesso em runtime; nunca copiar valores secretos para arquivos versionados. Referência: https://developers.cloudflare.com/workers/configuration/environment-variables/.

7. O `.gitignore` já ignora `.wrangler/` e `.dev.vars`, mas ainda deve incluir `.dev.vars*` conforme o guia oficial.

8. Não foi encontrado `wrangler.jsonc` nem dependência direta de `@cloudflare/vite-plugin` ou `wrangler` no `package.json` da branch principal.

## Bloqueios antes de ativar o Worker

- [ ] Confirmar/alinhar o conjunto compatível de TanStack Start/Router/Router Plugin pelas peer dependencies e changelogs (não forçar versões numericamente iguais), com testes.
- [x] Padronizar a versão do Bun nos workflows para `1.2.19` (commit nesta branch; lockfile preservado).
- [ ] Adicionar `@cloudflare/vite-plugin` e `wrangler` usando Bun e atualizar `bun.lock` de forma reproduzível.
- [ ] Criar configuração Wrangler com nome explícito `happy-little-helper-014`, entrypoint customizado e compatibilidade atual; sem campo `assets` manual.
- [ ] Adaptar o `vite.config.ts` sem retirar suporte existente a Vercel/Railway/Lovable.
- [ ] Implementar e testar o handler `scheduled` para os dois cron jobs do Vercel; confirmar autenticação e métodos antes de remover a configuração Vercel.
- [ ] Inventariar nomes de variáveis e configurar/testar os bindings e secrets necessários no runtime Worker, sem expor valores.
- [ ] Verificar APIs Node-only e dependências transitivas incompatíveis com Workers.
- [ ] Adicionar `public/_headers` para cache de assets, `cf-typegen` e incluir os tipos gerados no TypeScript.
- [ ] Executar build, preview local no runtime Workers, testes e smoke tests de rotas/API/server functions.
- [ ] Só então preparar o projeto Worker no painel Cloudflare. Não publicar, alterar DNS nem substituir Vercel sem aprovação explícita.

## Verificação CI observada

Na execução associada ao commit de preparação, o workflow `CI` ainda estava em andamento na última leitura. Os workflows `C16 Production Gate`, `C8 Commerce Gate` e `ninja-promax-ci` terminaram com falha na etapa de lint. A saída de `ninja-promax-ci` registrou 80 erros e 73 avisos de lint em múltiplos arquivos já existentes; portanto, não é correto declarar a branch verde. Esses erros precisam ser tratados em uma frente própria de qualidade, sem misturar correções amplas de lint com a migração Cloudflare.

## Segurança e escopo desta etapa

- Nenhum secret, token, OAuth, banco de dados, Auth, Storage, cron de produção, domínio ou DNS foi alterado.
- Nenhum deploy foi disparado.
- Vercel e Railway permanecem intactos.
- Esta branch contém somente esta auditoria; não representa uma migração pronta para produção.

## Próxima sequência recomendada

1. Verificar peer dependencies e changelogs do conjunto TanStack antes de qualquer atualização.
2. Adicionar `@cloudflare/vite-plugin` e `wrangler` via Bun `1.2.19`, gerando `bun.lock` em CI controlado e reproduzível.
3. Criar entrypoint Worker com `scheduled` e despacho interno autenticado dos dois crons.
4. Adaptar o Vite sem quebrar os caminhos Lovable/Vercel/Railway; executar preview Workers e testes isolados.
5. Solicitar confirmação do usuário antes de qualquer criação/publicação do Worker no painel Cloudflare.
