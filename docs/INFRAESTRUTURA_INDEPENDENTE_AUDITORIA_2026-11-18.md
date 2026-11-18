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

## Etapa 0 — identificação do destino e comparação de evidências (2026-11-18)

### Projeto Supabase acessível pela conexão administrativa
- list_projects retornou somente um projeto para a conta conectada: piyqajwbrhewxisgkzgg (NINJA PROMAX), região sa-east-1, estado ACTIVE_HEALTHY.
- Inventário de tabelas: auth.users = 1; public.profiles, organizations, organization_members, workspaces e projects = 1 cada. products, campaigns, customers, orders, crm_leads, creator_projects, creator_assets, integration_connections, market_radar_offers e daily_metrics = 0. storage.buckets e storage.objects = 0.
- A lista de migrações deste projeto contém 42 entradas. O inventário não prova que as migrações correspondam integralmente ao schema e aos dados do backend publicado.
- As tabelas examinadas têm RLS habilitado. Nenhum registro de usuário, e-mail, hash, token, segredo ou arquivo foi exportado.

### Reconfirmação do backend atualmente publicado pelo código
- src/config/public-backend.ts injeta endpoint *.lovable.cloud e project ID wubpydtahcffuiqpmcrc quando o build não recebe variáveis VITE_*.
- vite.config.ts injeta esses valores ausentes no build; src/integrations/lovable/index.ts ainda chama @lovable.dev/cloud-auth-js para OAuth.
- drizzle.config.ts aponta migrações Drizzle para LOVABLE_DB_MIGRATION_URL.
- O conector Supabase disponível lista apenas o projeto independente piyqajwbrhewxisgkzgg; o projeto Lovable Cloud wubpydtahcffuiqpmcrc não aparece como projeto administrável nessa conexão. Portanto, não foi possível consultar o banco Cloud pausado nem verificar suas contagens/objetos diretamente.

### Conclusão desta etapa
- O projeto Supabase independente está ativo e tem uma identidade/organização/workspace/projeto, mas as tabelas operacionais e Storage examinados estão vazios. Isso é evidência insuficiente para afirmar que ele contém a conta e os dados atuais do Max.
- A aplicação publicada continua configurada para o backend Lovable Cloud. A existência de um Supabase separado não significa que o app já esteja migrado.
- O banco autoritativo dos dados usados atualmente permanece não identificado em nível de conteúdo porque o backend Cloud está pausado/inacessível pelo conector disponível.
- Próximo passo seguro: recuperar acesso temporário ao backend de origem ou obter uma exportação oficial/backup íntegro do Lovable Cloud, incluindo schema, dados, Auth/identidades, Storage, funções e configurações relevantes. Depois comparar IDs/contagens e fazer cópia verificada no destino.
- Não foi executada migração, alteração de schema, alteração de autenticação, gravação de dados, cópia de arquivos, alteração de segredo, deploy, publicação ou cutover.
## Verificação adicional via conector Lovable (2026-11-18)
- Workspace identificado no plano Free; projeto Ninja Pro max encontrado, publicado, com código acessível e última edição em 18/11/2026. O estado do agente/projeto no editor é ready; isso NÃO comprova que o backend Cloud esteja ativo.
- get_database_status confirma que o projeto tem banco Cloud habilitado (stack Supabase), mas não fornece leitura dos dados nem prova que o serviço pausado foi reativado.
- Não foi feita consulta/escrita ao banco Lovable, wake-up, top-up, cobrança, alteração de plano, exportação ou deploy.
- Segundo a página oficial de preços Lovable consultada em 18/11/2026, o plano Free recebe 20 créditos Cloud por mês e 5 créditos diários de construção (até 30/mês); os créditos diários de construção não devem ser confundidos com saldo Cloud.
- A orientação pública consultada informa que o grant mensal Free renova no primeiro dia do mês às 00:00 UTC; em Brasília (UTC-3), para dezembro de 2026, isso corresponde a 30/11/2026 às 21:00. Backend pausado pode exigir ação manual Wake up após haver saldo; não presumir reativação automática.
- Estratégia de menor risco: aguardar a renovação gratuita, tentar Wake up sem comprar créditos, e só se não houver saldo suficiente/ação disponível pedir confirmação ao suporte Lovable sobre exportação/reativação temporária. Depois exportar DB e Storage separadamente, inventariar Edge Functions/secrets/configuração, restaurar e comparar no Supabase independente. Não remover Cloud antes dos testes.