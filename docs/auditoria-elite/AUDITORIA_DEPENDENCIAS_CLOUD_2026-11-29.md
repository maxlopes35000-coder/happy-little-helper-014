# Auditoria de dependências do Lovable Cloud — 2026-11-29

## Escopo e segurança
Leitura estática do repositório `main`. Nenhum banco, Auth, Storage, secret, OAuth, cron, domínio, deploy ou tráfego foi alterado. Este documento não declara migração concluída.

## Evidências observadas no código
1. `src/config/public-backend.ts` contém fallback público para o backend Lovable Cloud `c--87600a91-e101-4e0f-88e5-48641df5d25b-prod.lovable.cloud`, projeto `wubpydtahcffuiqpmcrc`.
2. `vite.config.ts` chama `missingBackendDefines(loadEnv(...))`; quando variáveis `VITE_SUPABASE_*` não estão presentes no build, injeta os valores de fallback definidos acima.
3. `src/integrations/supabase/client.ts` prioriza `import.meta.env.VITE_SUPABASE_URL`, depois `process.env.SUPABASE_URL`, e por último o endereço independente `https://piyqajwbrhewxisgkzgg.supabase.co`. A chave publishable independente também está embutida como fallback público.
4. `src/integrations/lovable/index.ts` importa `createLovableAuth` de `@lovable.dev/cloud-auth-js`; portanto, o login social ainda tem dependência específica da Lovable.
5. `src/integrations/supabase/cron-auth.ts` exige `LOVABLE_CRON_SECRET` e aceita opcionalmente `LOVABLE_CRON_SECRET_PREVIOUS`. Não renomear/rotacionar esses segredos sem inventário de agendadores e plano de transição.
6. `@lovable.dev/vite-tanstack-config` e `@lovable.dev/mcp-js` também aparecem no build/rotas MCP. A presença dos pacotes não prova, por si só, dependência de banco Lovable; precisam de análise funcional antes de qualquer remoção.

## Conclusão
O repositório ainda contém fallback explícito para o Lovable Cloud e integração de OAuth social específica da Lovable. A existência de fallback Supabase independente não prova que todos os builds/ambientes usem o destino. Não é seguro remover o fallback nem trocar a autenticação até confirmar variáveis reais de produção, fluxo de login, cookies/sessões, rotas server-side, MCP/OAuth e crons.

## Próximas verificações obrigatórias
- Conferir, em modo somente leitura, os valores/nomes de variáveis configurados nos ambientes de preview e produção; reportar apenas presença/ausência e rótulo do host, nunca valores de segredos.
- Abrir o projeto Lovable original e identificar bindings ativos de Cloud, Auth, Storage, funções e schedules; não executar alterações.
- Confirmar o fluxo de login por senha e Google, callback URLs, issuer/audience e como o servidor valida sessões.
- Inventariar as seis tarefas agendadas documentadas e confirmar quais estão efetivamente ativas, sem disparar jobs nem criar duplicatas.
- Verificar o estado dos exports `database_export` e `Criador Mídia` no ambiente do proprietário; calcular tamanho/checksum e tipo, sem publicar arquivos privados no GitHub/chat.
- Comparar a origem e o destino por catálogo, dados agregados, Auth e Storage antes de qualquer restore.
- Preparar testes automatizados de build sem env, com env de destino, login, sessões, rotas server-side e MCP; não fazer cutover.

## Gates de segurança
Nenhum `DROP`, `TRUNCATE`, restauração, importação, alteração de schema/dados, alteração de Auth/Storage, mudança de secrets/OAuth/cron, deploy ou cutover está autorizado por este relatório. Cada etapa operacional deve ser apresentada separadamente para aprovação explícita.
