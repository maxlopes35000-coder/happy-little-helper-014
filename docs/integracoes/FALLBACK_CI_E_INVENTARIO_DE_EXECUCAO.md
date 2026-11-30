# NINJA PROMAX — Plano de contingência para execução e validação

Data da verificação: 30/11/2026  
Escopo: encontrar uma alternativa segura e de baixo custo ao GitHub Actions sem migrar ou arriscar o repositório e a produção.

## Decisão principal

**Não substituir o GitHub como repositório de código neste momento. Substituir apenas o executor de CI quando houver um runner isolado, acessível e com custo conhecido.**

O conector GitHub continua acessível para leitura, branches, commits e PRs. O bloqueio observado é no início dos GitHub Actions por faturamento/limite; isso não significa que o repositório ou o controle de versão estejam indisponíveis. Migrar agora o repositório para outro fornecedor exigiria trocar integrações de Vercel, Railway e Render que já apontam para o mesmo repositório, aumentando risco sem resolver automaticamente o problema de execução.

## Inventário verificado de alternativas

| Fonte | Estado observado | Pode substituir Actions agora? | Decisão |
|---|---|---|---|
| GitHub (repo) | Repositório acessível pelo conector; operações de leitura/branch/PR disponíveis | Não é o runner, mas segue como fonte de código | Manter como fonte canônica |
| GitHub Actions | Workflows bloqueados antes de iniciar runner por mensagem de billing/limite | Não | Não aumentar orçamento como solução padrão |
| Vercel CI | Projeto ligado ao repo; nenhuma invocação Vercel CI retornada na consulta | Não há pipeline CI ativo identificado | Não contar como CI disponível |
| Vercel Sandbox | Um sandbox efêmero foi criado, usado para testes OAuth direcionados e depois parado/deletado | Sim, para validação direcionada com arquivos importados; ainda não é clone integral privado do repositório | Usar como runner temporário para testes focados, controlando uso e sem secrets |
| Vercel Deployments | O bot da Vercel reportou api-deployments-free-per-day e “more than 100” no PR #11 | Não usar deploys como substituto de testes | Pausar tentativas repetidas de deploy; preservar a cota |
| Railway | Agent Dashboard foi habilitado; a execução do agente foi bloqueada pela mensagem “Your trial has expired. Please upgrade to use agent features.” | Não, sem upgrade/trial ativo | Não fazer upgrade por padrão; não usar serviços de produção como runner |
| Render | Workspace único identificado; três web services Free apontando ao mesmo repo; nenhum Render Workflow existente | Os conectores disponíveis não expõem shell/runner nesses web services. Workflows/Sandboxes executam compute e podem gerar cobrança | Não alterar serviços Free nem criar workflow pago para contornar CI |
| Floot | Conta conectada, mas sem projetos | Possui run_tests, typecheck e VM, porém não existe projeto importado do NINJA PROMAX | Não criar uma segunda cópia do SaaS apenas para testar |
| Replit | Conta conectada, mas nenhum app encontrado | Nenhum projeto/runner existente | Não iniciar projeto duplicado |

### Evidências importantes

- Vercel CI: consulta de invocações para maxlopes35000-coder/happy-little-helper-014 retornou lista vazia. O sandbox temporário foi criado fora do CI nativo e não dependeu de deployment.
- Vercel: a equipe observada está no plano Hobby. A documentação oficial informa limite de 100 deployments/dia e 32 builds/hora no Hobby. O próprio Vercel bot já reportou o limite diário excedido neste projeto.
- Vercel Hobby é descrito nos termos oficiais como destinado a uso pessoal/não comercial. Como o NINJA PROMAX é um produto SaaS, confirmar a adequação do plano antes de depender dele como hospedagem comercial.
- Railway: os dois serviços observados usam maxlopes35000-coder/happy-little-helper-014; nenhum deploy, restart, alteração de configuração ou acesso a valores de secrets. Agent Dashboard foi habilitado, mas a execução de agente exige upgrade após trial expirado; nenhum upgrade foi feito.
- Render: três serviços existentes estão no plano Free, com auto-deploy por commit em main; nenhum workflow foi criado.
- Sandbox Vercel usado: 1 vCPU, 2 GB RAM, timeout de 10 min, não persistente, região gru1. Foi encerrado e o named sandbox foi deletado após os testes. Medição reportada pela API: 18.581 ms de CPU ativa, 462.548 ms de duração, 35.168.110 bytes de entrada e 286.585 bytes de saída. Isso representa uso da quota/medição Vercel; não afirmar custo final zero sem consultar o faturamento da conta.
- No sandbox, os testes do motor OAuth existentes passaram (3/3). Na implementação OAuth Webflow/Klaviyo/Canva, o RED inicial registrou 6 falhas esperadas; após implementar, 4 arquivos de teste passaram com 17/17 testes, e o TypeScript focado nos módulos OAuth, testes, catálogo e rota de início passou. A suíte completa, lint global e build global não foram executados porque o sandbox recebeu apenas os arquivos necessários ao teste focado.
- Nenhuma consulta/execução alterou banco, domínio, secrets, configuração de hosting, serviço de produção ou aplicação publicada. Nenhum secret foi copiado para o sandbox.

## Arquitetura de contingência recomendada

1. **Fonte canônica:** GitHub continua guardando código, histórico, branches e PRs.
2. **Runner isolado:** Vercel Sandbox foi comprovado para testes direcionados. Para executar a suíte inteira, ainda é necessário um método aprovado de importar/clonar o repositório privado integralmente e controlar os limites de uso. Railway Agent não está disponível sem upgrade após trial expirado.
3. **Pipeline portável:** manter comandos de validação no próprio projeto (test, typecheck, lint, build) e documentar um script único para poder executá-los em qualquer Linux/Node/Bun sem depender de YAML específico de um fornecedor.
4. **Sem produção:** nunca rodar testes de escrita contra o banco/serviços de produção. Usar fixtures, mocks e banco isolado.
5. **Sem segredo:** não copiar tokens de conectores ChatGPT, secrets de hosting ou variáveis de produção para sandbox, logs, PRs ou chat.
6. **TDD obrigatório:** para OAuth Webflow/Klaviyo/Canva, criar primeiro os testes de contrato, executar e registrar RED; implementar depois; executar GREEN e a suíte relevante; só então abrir/atualizar PR.
7. **Fail-closed:** se nenhum runner estiver disponível, manter a implementação de produção bloqueada. Não declarar testes, typecheck, lint ou build como aprovados sem saída real.

## Fontes de dados e ferramentas — separação necessária

As integrações do ChatGPT (Higgsfield, Webflow, Klaviyo, Canva, Metricool, Exa, Tavily, Firecrawl, Ahrefs, Semrush, Similarweb, GSC Wizard, Amplitude, PostHog, Datadog, Supermetrics e outras) podem ajudar o assistente a pesquisar, analisar e executar tarefas nas contas conectadas. **Isso não as transforma automaticamente em conectores OAuth/API do aplicativo NINJA PROMAX.**

Para adicionar uma fonte ao produto:
- confirmar API oficial e uso comercial permitido;
- registrar autenticação própria do app, scopes e limites;
- armazenar credenciais somente no servidor;
- validar identidade/conta por probe real;
- implementar rate limit, cache, timeout, backoff, proveniência e fallback;
- marcar cada dado como OBSERVADO, ESTIMADO ou DEMONSTRAÇÃO e mostrar sua origem;
- não declarar uma fonte conectada apenas porque o assistente consegue usá-la nesta conversa.

## Próximo passo seguro

- Runner de testes direcionados está disponível por Vercel Sandbox e foi usado para implementar/validar a fase OAuth read-only em PR #12.
- PR #12 permanece em rascunho; executar a suíte global e os gates completos antes de aprovar merge/publicação. Para isso, preparar checkout privado integral em sandbox isolado ou CI nativo disponível.
- Railway Agent não será habilitado via upgrade enquanto o trial exigir pagamento. Não criar serviços/workflows pagos para contornar GitHub Actions.
- Não criar serviços, sandboxes, workflows, projetos duplicados, deploys ou upgrades sem estimar custo e obter aprovação quando houver possibilidade de cobrança.

## Documentação oficial consultada

- Railway Sandboxes: https://docs.railway.com/sandboxes
- Vercel Limits: https://vercel.com/docs/limits
- Vercel Hobby Plan: https://vercel.com/docs/plans/hobby
- Vercel Terms of Service: https://vercel.com/legal/terms
- Vercel Sandbox: https://vercel.com/docs/vercel-sandbox
- Render Workflows: https://render.com/docs/workflows
- Render Sandboxes: https://render.com/docs/sandboxes
- GitHub Continuous Integration: https://docs.github.com/en/actions/get-started/continuous-integration
