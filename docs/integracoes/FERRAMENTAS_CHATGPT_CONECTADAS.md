# NINJA PROMAX — Ferramentas conectadas ao ChatGPT

Data da verificação: 30/11/2026  
Escopo: registrar ferramentas recém-conectadas à sessão do ChatGPT e separar essa autorização do mecanismo de integrações próprio do NINJA PROMAX.

## Regra fundamental: duas camadas diferentes

Uma conexão autorizada no ChatGPT permite que o assistente use as ferramentas do serviço nesta conversa. **Ela não entrega automaticamente ao NINJA PROMAX (aplicação web) tokens OAuth, API keys, webhooks ou acesso ao banco do serviço.**

Portanto:
- `CHATGPT_CONNECTED` significa que a ferramenta foi autorizada para uso pelo assistente.
- `ACCOUNT_ACCESS_VERIFIED` significa que uma chamada somente leitura confirmou acesso à conta ou ao recurso.
- `APP_OAUTH_CONNECTED` só pode ser marcado depois que o próprio NINJA PROMAX concluir o fluxo OAuth/API, validar a conta e persistir a conexão no vault server-side.
- Nunca converter um estado ChatGPT em conexão ativa do produto.
- Nunca copiar tokens ou segredos do conector do ChatGPT para o frontend, banco, logs ou GitHub.

O Integration Center já existente continua sendo a fonte de verdade para conexões do produto. O contrato central atual cobre Meta Ads, Google Ads, Google Analytics, Search Console, Google Organic, TikTok Ads e GitHub Code; outros serviços só podem ser adicionados após implementação específica e validação de OAuth/API.

## Inventário observado das novas ferramentas

| Ferramenta | ChatGPT | Verificação somente leitura | Papel potencial no NINJA PROMAX | Estado dentro do produto |
|---|---|---|---|---|
| Higgsfield | CONECTADO | Perfil autenticado retornado com sucesso | Geração e edição de imagens, vídeos e criativos de campanha | NÃO CONECTADO; não há credencial de app disponível |
| Webflow | CONECTADO | API respondeu; lista de sites acessíveis retornou zero sites | Criação/gestão de páginas e sites de venda | CONECTADO AO CHATGPT, mas sem site acessível; app OAuth pendente |
| Klaviyo | CONECTADO | Usuário autorizado e conta real consultada; locale pt-BR, moeda preferencial USD; campanhas e flows retornaram listas vazias | E-mail marketing, segmentação, CRM e automações | NÃO CONECTADO; app OAuth/API pendente |
| Canva | CONECTADO | API respondeu; nenhum Brand Kit encontrado e busca por designs “NINJA PROMAX” não retornou itens | Artes, apresentações, materiais de produto e criativos | NÃO CONECTADO; app OAuth pendente |
| Metricool | CONECTADO | Chamada de marcas indicou que a marca não possui redes sociais conectadas | Agendamento e análise de redes sociais | CONECTADO AO CHATGPT; falta vincular redes na conta Metricool; app OAuth pendente |

### Pendências por ferramenta

- **Higgsfield:** a conexão do ChatGPT está validada. Antes de integrar no produto, confirmar API oficial disponível, permissões comerciais, modelo de cobrança, limites e fluxo de autenticação de servidor.
- **Webflow:** conectar/selecionar uma conta que tenha sites acessíveis; depois validar site ID, scopes, CMS, assets e publicação. Nenhuma publicação foi executada.
- **Klaviyo:** conta acessível, mas sem campanhas ou flows retornados nesta verificação. Conferir moeda USD versus a preferência operacional BRL antes de qualquer relatório financeiro. Não criar nem enviar campanhas sem pedido explícito.
- **Canva:** conexão disponível, mas nenhum Brand Kit ou design do projeto foi encontrado nesta consulta. Não criar nem alterar designs automaticamente.
- **Metricool:** vincular pelo menos uma rede social à marca na conta Metricool; depois repetir a leitura de marcas e métricas. Nenhum post foi criado, alterado, agendado ou publicado.

## Arquitetura recomendada para integração real no NINJA PROMAX

1. Reutilizar o Integration Center e o contrato central existentes; não criar um segundo registry paralelo.
2. Adicionar cada provedor somente depois de confirmar documentação oficial, OAuth/API disponível, scopes mínimos, callback, refresh/expiração, limites e termos comerciais.
3. Manter tokens exclusivamente server-side, criptografados pelo mecanismo já existente; nunca incluir secrets em commits, logs ou respostas ao navegador.
4. Separar permissões por projeto/organização e papel de usuário.
5. Criar probes reais de identidade/conta antes de exibir CONECTADO.
6. Implementar sync, cache, backoff, rate limits, idempotência, auditoria e desconexão por provedor.
7. Para ações externas com efeito — publicar, enviar campanha, alterar página, criar anúncios ou gastar créditos — exigir confirmação explícita e mostrar destino, conteúdo e impacto antes da execução.
8. Priorizar leitura e modo rascunho; nenhuma ação externa deve ser inferida da simples conexão do ChatGPT.
9. Se não houver API oficial ou termos compatíveis com uso comercial, manter a ferramenta como assistente externo/manual, sem scraping ou automação não autorizada.

## Mapeamento funcional

- **Criação:** Higgsfield + Canva para ativos visuais; revisão humana antes de entrar no Cofre de Criativos.
- **Páginas:** Webflow para páginas e CMS, condicionado à existência de site acessível e autorização própria do produto.
- **Relacionamento e retenção:** Klaviyo para listas, segmentos, fluxos e campanhas, com consentimento, opt-out e regras de proteção de dados.
- **Distribuição e análise social:** Metricool para calendário, métricas e horários; agendamento/publicação somente após confirmação explícita.
- **Orquestração:** o NINJA PROMAX deve continuar sendo o centro de comando; os serviços externos são capacidades plugáveis, não cópias do produto.

## Segurança, custos e validação

- Nenhuma credencial, token, segredo ou dado pessoal foi gravado neste documento.
- Nenhuma conta, campanha, fluxo, design, site, post ou anúncio foi criado ou modificado.
- Nenhum envio, agendamento, publicação, deploy, alteração de banco ou mudança de produção foi executado.
- Priorizar planos gratuitos, APIs oficiais e limites conhecidos; não prometer uso ilimitado ou custo zero.
- A conexão do ChatGPT não prova que exista API gratuita, acesso comercial ou autorização de integração no aplicativo.
- O GitHub Actions permanece sujeito ao bloqueio de faturamento/limite reportado anteriormente; este documento não deve ser descrito como validado por CI enquanto os workflows não executarem.
- Esta entrega é inventário e contrato de implementação, não integração operacional dos cinco serviços.

## Próxima sequência

1. Resolver as pendências de conta: Webflow com site acessível, Metricool com redes vinculadas, Canva com Brand Kit/ativos do projeto se existirem.
2. Verificar documentação e disponibilidade oficial de APIs para os cinco serviços.
3. Selecionar o primeiro provedor com melhor combinação de utilidade, custo, permissão comercial e viabilidade técnica.
4. Implementar em branch isolada, com testes de contrato e readiness fail-closed.
5. Não mesclar nem publicar sem revisão e aprovação do proprietário.


## Viabilidade técnica das APIs oficiais (pesquisa documental — 30/11/2026)

| Serviço | Mecanismo oficial identificado | Requisito / impacto | Decisão inicial |
|---|---|---|---|
| Higgsfield | API REST com API key própria (não reutiliza a sessão MCP do ChatGPT) | Criar chave separada no console de API; verificar créditos, modelos, limites e custo antes de ativar | Integração possível por credencial server-side, mas não presumir custo zero |
| Webflow | OAuth 2.0 Authorization Code | Criar app e registrar callback; scopes concedem acesso a sites/workspace escolhidos | Viável após selecionar conta/site e cadastrar app OAuth |
| Klaviyo | OAuth Authorization Code com PKCE | Criar app no Manage Apps; usuário Owner/Admin/Manager necessário para criar OAuth app; token e revoke usam `a.klaviyo.com` | Viável; exigir scopes mínimos e não usar private key de conta no cliente |
| Canva | OAuth 2.0 Authorization Code com PKCE para apps public/private; Client Credentials para service apps | Criar integração no Developer Portal e escolher o tipo correto de app; Autofill pode exigir acesso aprovado/Enterprise | Viável com app OAuth e scopes; recursos Autofill sujeitos a aprovação |
| Metricool | API token próprio em `X-Mc-Auth`, junto com `userId` e `blogId` | Documentação oficial informa API apenas nos planos Advanced e Custom; Free/Starter não incluem API | Não priorizar para integração direta enquanto custo/plano não for aprovado; MCP do ChatGPT pode continuar sendo usado pelo assistente |

### Documentação oficial consultada

- Higgsfield API Quick Start: https://open.higgsfield.ai/quick-start
- Higgsfield API Console: https://open.higgsfield.ai/api-keys
- Webflow OAuth App: https://developers.webflow.com/data/reference/oauth-app
- Webflow Authentication: https://developers.webflow.com/data/reference/authentication
- Klaviyo OAuth: https://developers.klaviyo.com/en/docs/set_up_oauth
- Canva Connect API Authentication: https://www.canva.dev/docs/apps/rest-apis/authentication/
- Metricool — guia básico da API (português): https://help.metricool.com/pt/guia-basico-de-integracao-com-api-r97af
- Metricool — acesso à API: https://help.metricool.com/pt/acesso-a-api-exporte-seus-dados-do-metricool-para-outras-ferramentas-e-automatize-tarefas-x8ln5

A disponibilidade documental da API não equivale a credencial, permissão comercial, plano pago ou acesso verificado. Nenhuma integração foi ativada nesta pesquisa.


## Preparação do próximo passo — cadastro dos aplicativos OAuth

A implementação de OAuth do produto está especificada em `docs/superpowers/specs/2026-11-30-third-party-oauth-providers-design.md` e planejada em `docs/superpowers/plans/2026-11-30-third-party-oauth-providers-plan.md`.

Quando o código estiver implementado e publicado em ambiente de teste, o cadastro dos apps deverá usar exatamente este callback:
`https://happy-little-helper-014.vercel.app/api/integrations/oauth/callback`

O callback só deve ser registrado se esse for confirmado como o domínio/ambiente que receberá o OAuth; para preview/staging, cadastrar a URL correspondente daquele ambiente.

### Cadastro necessário

- **Webflow:** criar um Data Client app no Workspace Dashboard > Apps & Integrations > App Development; registrar callback; começar com `sites:read`. Documentação: https://developers.webflow.com/data/reference/oauth-app
- **Klaviyo:** criar OAuth app em Manage Apps com scopes read-only `accounts:read campaigns:read flows:read forms:read lists:read metrics:read profiles:read segments:read`; cadastrar callback; usar o fluxo de autorização de app. A criação do OAuth app requer papel Owner/Admin/Manager. Documentação: https://developers.klaviyo.com/en/docs/set_up_oauth
- **Canva:** criar app public/private user-scoped no Developer Portal; cadastrar callback; habilitar PKCE; começar com scopes read-only `profile:read asset:read design:meta:read folder:read`. Evitar Service App porque usa créditos de API da equipe. Documentação: https://www.canva.dev/docs/apps/rest-apis/authentication/

Os IDs e segredos devem ser adicionados diretamente aos secrets do ambiente de hospedagem, nunca enviados pelo chat ou commitados no GitHub. Variáveis planejadas: `WEBFLOW_CLIENT_ID`, `WEBFLOW_CLIENT_SECRET`, `KLAVIYO_CLIENT_ID`, `KLAVIYO_CLIENT_SECRET`, `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET`.

**Atenção:** esses nomes são planejamento, ainda não são variáveis consumidas pelo código. Não tente iniciar OAuth até a implementação e o deploy de teste existirem.
