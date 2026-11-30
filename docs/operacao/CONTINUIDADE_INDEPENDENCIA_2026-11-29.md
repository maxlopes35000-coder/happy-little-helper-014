# NINJA PROMAX — Continuidade operacional e caminho seguro de independência

**29/11/2026 · preparação técnica em branch isolada · sem alterações de produção**

## Objetivo imediato

Manter o NINJA PROMAX acessível e funcional enquanto se prepara a saída gradual da dependência de Lovable Cloud. A prioridade é não interromper o ambiente que ainda funciona e não trocar o backend antes de comprovar o destino.

## Evidência verificada no repositório

- O repositório é privado e a branch de trabalho parte de `audit/cloud-dependencies-2026-11-29`.
- `vite.config.ts` injeta valores de backend padrão quando as variáveis `VITE_SUPABASE_*` não existem no build.
- `src/config/public-backend.ts` ainda aponta esse fallback para o host Lovable Cloud e o projeto de origem `wubpydtahcffuiqpmcrc`.
- `src/integrations/supabase/client.ts` tem fallback público para o projeto independente `piyqajwbrhewxisgkzgg`, mas o fallback do build pode prevalecer se as variáveis de build não forem definidas. Portanto, a presença do endereço independente no código não prova que a aplicação publicada o esteja usando.
- O cliente administrativo do servidor exige `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`; o middleware de autenticação exige `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`. Não inserir chaves privadas no bundle ou no Git.
- Login social ainda importa `@lovable.dev/cloud-auth-js`; remover essa dependência sem implementar e testar um fluxo substituto pode bloquear login.
- A autenticação dos seis endpoints cron depende de `LOVABLE_CRON_SECRET` (e aceita `LOVABLE_CRON_SECRET_PREVIOUS`). Não rotacionar sem inventário e transição dos agendadores.
- `@lovable.dev/vite-tanstack-config` e `@lovable.dev/mcp-js` participam do build/rotas; não removê-los por simples busca de dependência.

## Plano para recuperar operação sem cutover prematuro

### Fase 1 — confirmar o runtime que atende o usuário

1. Verificar o status HTTP e a abertura das rotas públicas e autenticadas no endereço de produção já existente.
2. Verificar, sem exibir valores, apenas presença/ausência e host de `VITE_SUPABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SERVICE_ROLE_KEY` nos ambientes de build e runtime disponíveis.
3. Confirmar se o bundle publicado chama o host de origem ou o projeto independente. Registrar somente hostname e resultado, nunca tokens ou cabeçalhos.
4. Não modificar a configuração ativa nem disparar rotinas de publicação, anúncios ou jobs externos.

### Fase 2 — confirmar o destino independente

1. Usar a conexão Supabase existente em modo somente leitura para verificar o projeto `piyqajwbrhewxisgkzgg`, sua saúde, catálogo, Auth e Storage.
2. Gerar inventário sanitizado de tabelas, colunas, funções, triggers, policies, buckets e contagens agregadas. Não retornar PII, hashes, segredos ou conteúdo de usuários.
3. Comparar com a origem usando evidência contemporânea. Preservar objetos exclusivos do destino.
4. Manter os exports privados fora do GitHub. Não considerar nomes de arquivos, inventários ou checksums como prova de restauração.

### Fase 3 — preparar compatibilidade sem interromper a produção

1. Preparar configuração explícita por ambiente; falhar de forma clara quando configuração essencial estiver ausente, em vez de escolher silenciosamente um backend antigo.
2. Separar cliente público, cliente server-side e autenticação social.
3. Preparar testes de build para cada runtime candidato (Vercel/Railway/Cloudflare) e verificar cookies, redirects, headers, SSR e rotas API.
4. Reimplementar OAuth social fora da Lovable somente após mapear provedores, callbacks, issuer e sessões.
5. Mapear os seis schedules e decidir onde executá-los sem duplicidade.
6. Manter a origem ativa como rollback até que todos os critérios de aceitação sejam comprovados.

## Critérios mínimos antes de qualquer troca de tráfego

- Build de produção reproduzível com configuração explícita do destino.
- Login por senha e Google testados, incluindo callback, refresh e logout.
- Rotas server-side autenticadas e operações administrativas testadas com RLS.
- Storage privado: upload, leitura autorizada, remoção e referências existentes testados.
- Todos os seis jobs identificados, com autenticação e logs, sem duplicação.
- Fluxos críticos de Radar, Campanhas, Criador, Vendas e Ninja AI verificados com fontes reais ou estados vazios honestos.
- Backup recuperável e restauração testada em ambiente isolado.
- Plano de rollback executável e aprovado.

## Limites desta entrega

Esta branch contém somente documentação de continuidade. Não houve alteração de código de produção, banco, Auth, Storage, secrets, OAuth, crons, domínio, billing, deployment ou tráfego. Não foi feita restauração, importação nem cutover. O inventário de origem/destino e a integridade dos arquivos `database_export` e `Criador Mídia` continuam pendentes de acesso aos arquivos reais e às evidências atuais dos provedores.

## Próxima ação técnica segura

Executar a verificação read-only do projeto Supabase independente e dos ambientes de hospedagem, reportando somente status, host, presença/ausência de variáveis e diferenças estruturais sanitizadas. Não imprimir valores de secrets e não alterar configurações.
