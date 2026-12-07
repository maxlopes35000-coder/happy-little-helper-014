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
