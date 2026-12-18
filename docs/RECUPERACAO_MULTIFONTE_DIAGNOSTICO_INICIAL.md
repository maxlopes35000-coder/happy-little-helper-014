# Recuperação multifonte — diagnóstico inicial

Data: 07/12/2026  
Base auditada: `main` no commit `7affe16288f00a67cba92e4fce7cd921e9945e34`  
Branch de trabalho: `audit/restore-modules-multisource-2026-12-07`

## Objetivo

Restaurar a operação dos módulos do NINJA PROMAX e ampliar as fontes de dados e ferramentas sem reintroduzir dependência obrigatória da Lovable. Este documento registra somente evidências encontradas no código; não afirma que a aplicação publicada foi testada nem que provedores externos estão conectados.

## Achados confirmados no código

### 1. Navegação não comprova funcionamento

`src/config/navigation-registry.ts` define os módulos principais e suas abas. A regra atual considera uma aba com `to` como `live` por padrão, a menos que o status seja explicitamente `soon`. O teste `src/config/navigation-registry.test.ts` verifica unicidade de destinos e rotas bloqueadas declaradas manualmente, mas `BLOCKED_ROUTES` está vazio. Ele não comprova por si só que cada rota tem dados, serviços e ações funcionais.

**Ação necessária:** criar auditoria automatizada que compare o registry com as rotas geradas, loaders, server functions, tabelas/migrations e testes; não marcar como operacional só por ter URL.

### 2. Ninja AI tem bloqueio explícito quando não há provedor configurado

`src/lib/ninja-ai-chat.server.ts` chama `configuredFreeProviders()` e devolve erro quando não há provedor gratuito configurado.

`src/lib/free-ai.server.ts` define a ponte independente com Groq, Cloudflare Workers AI e provedores opcionais Gemini, Mistral e OpenRouter. A ponte usa apenas variáveis do servidor e tenta o próximo provedor quando uma tentativa falha. Para conteúdo privado, o roteador exclui provedores marcados como potencialmente treináveis com os dados.

**Ação necessária:** verificar apenas presença/ambiente das variáveis no Vercel, sem revelar valores; executar teste autenticado de chat e teste de fallback. Se faltar configuração, apresentar ao Owner os nomes exatos das variáveis e instruções de configuração. Não afirmar conexão antes de resposta real.

### 3. Mascote PROMAX e chat existem no código

Encontrados:
- `src/components/promax/PromaxMascot.tsx`
- `src/components/promax/MascoteNinja.tsx`
- `src/components/promax/MascoteNinjaMount.tsx`
- `src/components/promax/PromaxChat.tsx`
- `src/routes/conversa-ia.tsx`
- `src/lib/ninja-ai-chat.functions.ts`

O mascote tem montagem por portal no `document.body`, posição persistida, estados/animações e ligação ao histórico. A conversa compartilhada depende de projeto ativo e de sessão autenticada; sem projeto, o código devolve orientação para criar/escolher um projeto. A existência desses componentes não comprova que estejam montados no shell publicado nem que o fluxo autenticado esteja saudável.

**Ação necessária:** rastrear o ponto de montagem global, confirmar importação no AppShell/layout, verificar CSS/stacking/mobile safe-area, e testar chat e mascote com e sem projeto selecionado.

### 4. Sazonalidade existe e depende de projeto e banco

Encontrados:
- `src/routes/sazonalidade.tsx`
- `src/lib/seasonality.functions.ts`
- `drizzle/migrations/0058_a19_seasonality.sql`

A tela busca dados de datas, ajustes, ideias e preferências por `project_id`. A geração exige autenticação, permissão de escrita no projeto e datas futuras confirmadas. A IA usa a ponte privada e existe fallback determinístico por moldes. Há limite explícito de 30 lotes/dia.

**Ação necessária:** validar existência/aplicação da migration no Supabase de destino, permissões RLS, seleção de projeto, leitura de calendário e geração/salvamento com fallback. Não remover limites de proteção nem prometer geração ilimitada.

### 5. Radar tem catálogo de fontes e estado de saúde

Encontrados:
- `src/services/radar/sources.ts`
- `src/lib/radar.functions.ts`
- `src/lib/radar-collect.server.ts` (referenciado pelo coletor manual; validar conteúdo e adaptadores)
- `src/components/radar/RadarSourcesHealth.tsx`
- `src/routes/radar.tsx`

O modelo distingue fontes conectadas, aguardando credenciais, aprovação, erro, cota esgotada, assistidas e planejadas. Coleta manual respeita função Owner/Admin, credenciais, cooldown e quota. Só dados com evidência recente e origem elegível podem ser marcados ao vivo.

**Ação necessária:** inventariar cada linha de `radar_sources`, confirmar collector real por slug, testar uma fonte por vez, registrar última coleta e fallback. Não ativar fontes apenas alterando estado no banco.

## Arquitetura multifonte proposta

Separar ferramentas de engenharia, provedores de IA, fontes de dados de mercado e ferramentas criativas. Não tratar todas como APIs equivalentes.

- Pesquisa/web: Exa, Firecrawl e fontes oficiais/públicas com adaptadores, atribuição, data de coleta e deduplicação.
- Código e engenharia: GitHub e Graphify para repositório, dependências, impacto e testes; Codelit/Floot como ferramentas de desenvolvimento assistido, não como fonte de dados comerciais.
- SEO: GSC Wizard e integrações oficiais de Search Console; dados de analytics com Amplitude quando houver credenciais e consentimento.
- Criativos: Canva, Creative Production, Higgsfield, AI Video Maker e ferramentas de imagem/vídeo por adaptadores próprios; cada uma pode ter conta, permissões, custos e limites independentes.
- CRM/marketing: HubSpot, Klaviyo e ChatGPT Ads Manager somente para operações explicitamente autorizadas e contas conectadas.
- Observabilidade: Datadog para logs/métricas/traces quando configurado; não é fonte de demanda de mercado.
- Design: Figma para fluxo de design; não é uma fonte de dados de mercado.
- Gestão de trabalho: Linear para tarefas e Codelit para planos/agentes; não são conectores de dados comerciais.

**Importante:** os conectores disponíveis dentro do ChatGPT não ficam automaticamente acessíveis pelo código do NINJA PROMAX. Para cada integração no aplicativo será necessário um adaptador backend, credencial OAuth/API própria, escopos, armazenamento seguro, política de dados, quotas, tratamento de erros e testes. Não copiar tokens do ChatGPT nem depender do ambiente desta conversa em produção.

## Plano de execução

1. Gerar inventário de todas as rotas e confrontar com o registry.
2. Classificar cada módulo em: UI, rota, backend, schema, fonte, credencial, teste e validação de navegador.
3. Corrigir P0: autenticação, projeto ativo, Ninja AI, mascote, sazonalidade, Radar e health checks.
4. Implementar adaptadores de fontes em lotes, priorizando gratuitas/oficiais e fontes que já tenham código no repositório.
5. Adicionar fallback com deduplicação, origem, data, cobertura, cota e estado de cada fonte.
6. Corrigir cada tela que apresenta vazio/erro com estado explicativo e ação de recuperação.
7. Executar testes unitários, integração, build, typecheck e navegador desktop/mobile.
8. Atualizar `PROGRESS.md` com evidência real.

## Critérios de segurança

- Nenhuma chave ou token no frontend, Git, logs ou conversa.
- Nenhuma alteração de orçamento, publicação externa, envio de mensagens, exclusão ou migração destrutiva sem autorização específica.
- Nenhuma alteração de schema/RLS em produção sem backup, comparação de migrations e aprovação.
- Nenhuma marcação verde sem teste funcional.
- Não afirmar que uma ferramenta está conectada só porque sua variável existe.
- Não afirmar uso ilimitado: respeitar cotas, rate limits, termos e custos de cada provedor.

## Limite desta rodada

Esta é uma auditoria estática inicial do código no commit indicado. Não foram executados testes no navegador da aplicação publicada, chamadas reais a APIs externas, inspeção de valores secretos, nem comparação com o repositório original da Lovable. Esses passos permanecem pendentes.


## Auditoria ao vivo — 07/12/2026

### GitHub / build
- Cabeça validada: `f6a4fcd` (correção de evidência `sales/conectores`); cabeça atual do PR: `18c43ad` (inclui registro de progresso).
- CI geral: SUCCESS — TypeScript, 1.413 testes, build, Gates de IA, Radar, Ads, CRM, Creator Studio, API, Segurança, Infraestrutura, Runtime, E2E e auditoria final concluídos.
- C8 Commerce Gate: SUCCESS. C16 Production Gate: SUCCESS. `ninja-promax-ci`: SUCCESS.
- PR #35 segue Draft/aberto, sem merge. Os gates são validação de código e build; não significam que todas as contas externas estejam autorizadas nem que todas as telas tenham sido testadas no navegador.

### Supabase de destino — leitura somente
- Projeto `NINJA PROMAX`: `ACTIVE_HEALTHY`, região `sa-east-1`, PostgreSQL `17.6.1.166`.
- 168 tabelas no schema público; RLS habilitado nas 168. Nenhuma tabela pública sem RLS foi encontrada nesta leitura.
- 42 migrações registradas, incluindo `campaign_dispatch` e `organic_engine`.
- Radar: 24 fontes cadastradas; 4 conectadas após coleta real (Nager.Date, Banco Mundial, Wikimedia e Google Trends RSS); 3 coletores prontos aguardam credenciais (YouTube, Mercado Livre Tendências e Google Ads Planejador); 5 fontes oficiais ainda planejadas; 4 dependem de aprovação; 7 são assistidas/manuais; 1 fonte interna está planejada.
- Histórico do Radar: 622 coletas — 609 sucesso, 5 parciais e 8 erros. Há 16.531 sinais e 533 datas de calendário no banco.
- Sazonalidade: `seasonal_dates` e `seasonal_date_overrides` estão vazias (0 registros). A rota/tela existe, mas o calendário ainda não tem dados persistidos no destino.
- Integrações OAuth: `integration_connections` tem 0 conexões; `integration_oauth_states` tem 2 estados, que não foram inspecionados em detalhe. Isso não comprova conta Google/Meta/TikTok conectada.
- Comércio: no retrato desta consulta, `orders`, `campaigns` e `products` estão sem registros; isso é estado atual do banco, não defeito de código nem prova de que não há dados na origem antiga.

### Vercel — nomes e presença de variáveis, sem ler valores
- Encontradas variáveis configuradas para Supabase do destino, URL pública, `EXA_API_KEY`, `OPENAI_API_KEY` e `OPENAI_API_KEY_2`.
- O roteador atual de chat da Ninja AI não usa OpenAI: usa Groq, Cloudflare Workers AI e provedores opcionais Gemini/Mistral/OpenRouter. As variáveis desses provedores não apareceram configuradas no inventário consultado; portanto a IA independente precisa de credenciais compatíveis antes do teste real.
- Google Ads, Search Console, GA4 e verificação de credenciais ainda têm caminhos de código que chamam `connector-gateway.lovable.dev` / `LOVABLE_API_KEY`. O transporte direto independente não está concluído.
- Vercel marcou alguns segredos cifrados com a sinalização `readable-secret`; revisar permissões/visibilidade desses valores no painel, sem expor ou copiar segredos.
- O preview da branch está protegido por autenticação Vercel; tentativa de leitura pública retornou `login_required`. Teste visual autenticado desktop/mobile permanece pendente.

### Alertas Supabase — não corrigidos nesta rodada
- 51 funções `SECURITY DEFINER` com EXECUTE detectável para `anon` e 51 para `authenticated`: revisar função por função e manter públicas somente as que realmente precisam ser chamadas sem autenticação. Não revogar em lote.
- Proteção contra senhas vazadas desabilitada.
- 48 alertas de plano de inicialização RLS (`auth.*` reavaliado por linha), 20 tabelas com políticas permissivas múltiplas, 10 índices duplicados e 1 função com `search_path` mutável.
- Esses achados exigem revisão semântica de função/política e testes de acesso antes de qualquer mudança. Nenhuma alteração foi feita no banco, RLS, funções ou Auth.

### Próxima ordem de execução
1. Eliminar dependências Lovable de autenticação e conectores Google, começando por mapa de fluxos e testes de regressão.
2. Configurar pelo menos um provedor de IA independente compatível com o roteador (preferência: Groq ou Cloudflare, sujeito a conta/limites).
3. Ativar e testar coletores prontos com credenciais oficiais (YouTube, Mercado Livre e Google Ads) e preservar fallback multi-fonte.
4. Popular/validar Sazonalidade com fonte oficial e evidência de atualização.
5. Auditar os 51 RPCs SECURITY DEFINER e corrigir somente permissões indevidas após revisão.
6. Testar a aplicação autenticada em navegador e validar projeto ativo, chat, mascote, Radar, sazonalidade, campanhas e checkout com dados de teste.
