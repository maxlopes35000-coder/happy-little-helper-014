# NINJA PROMAX — continuidade multi-backend e independência operacional

Data: 2026-12-01  
Status: desenho técnico para revisão; **não executa migração, replicação, failover nem alterações de produção**.

## Decisão arquitetural

O objetivo é manter o NINJA PROMAX utilizável mesmo quando a ferramenta de desenvolvimento Lovable estiver indisponível ou sem créditos. Para isso, separar claramente quatro responsabilidades:

| Camada | Papel | Fonte de verdade |
|---|---|---|
| Lovable | Editor/ambiente de desenvolvimento | Não é requisito de runtime após o desacoplamento |
| GitHub | Código, migrations, revisão e histórico | Repositório/branch aprovado |
| Vercel (ou hospedagem independente validada) | Entrega do frontend/API | Artefato de deploy aprovado |
| Supabase independente | Auth, banco e Storage da aplicação | **Banco operacional canônico** |

O Lovable Cloud atual deve ser tratado como **origem legada durante a transição**, não como segundo banco gravável por padrão. Manter dois bancos ativos com escrita independente criaria risco de divergência, duplicidade, perda de atualização e inconsistência entre Auth, Storage, jobs e webhooks.

## O que significa “manter os dois”

1. **Durante a migração:** preservar Lovable Cloud sem alterações destrutivas; exportar e reconciliar dados para o Supabase independente; comparar contagens, chaves, relações, arquivos, usuários/Auth, policies, funções, triggers e crons.
2. **Após cutover validado:** a aplicação independente lê e grava no Supabase canônico. Lovable continua editando o código e sincronizando com GitHub, mas não precisa manter o Lovable Cloud como backend ativo.
3. **Cópia secundária:** se houver necessidade real de redundância, usar backup consistente e testado em destino independente. Replicação contínua para outro Postgres só após escolher tecnologia compatível, definir replicação de Auth/Storage/objetos, conflitos, retenção, RPO/RTO e custos.
4. **Failover:** não habilitar failover de escrita automático para uma cópia que não esteja sincronizada e promovível. O procedimento inicial deve ser recuperação controlada, com bloqueio de escrita, verificação de lag, promoção explícita e reconciliação antes do retorno.

## Separação entre indisponibilidades

- Créditos/indisponibilidade do editor Lovable: não devem parar a aplicação já publicada se código, build, hospedagem, Auth, banco, Storage e serviços necessários forem independentes.
- Lovable Cloud indisponível: aplicação independente deve continuar após o cutover, desde que nenhum caminho runtime ainda dependa de serviços Lovable.
- Supabase primário indisponível: aplicação pode degradar ou ficar indisponível para operações dependentes do banco; continuidade real exige réplica/backup restaurável e procedimento testado.
- GitHub indisponível: aplicação já implantada continua servindo; novas edições/deploys ficam bloqueados até o retorno.
- Vercel indisponível: requer hospedagem alternativa previamente implantada e testada; ter o código no GitHub não troca o tráfego automaticamente.

## Inventário de dependências que precisam sair do runtime Lovable

Auditar e classificar cada uso real, não apenas variáveis:
- Auth e Google OAuth;
- banco/PostgREST/RPC e funções;
- Storage e URLs assinadas;
- Edge Functions;
- MCP e SDK `@lovable.dev/*`;
- gateway de IA e proxies de APIs;
- cron e autenticação de jobs;
- webhooks e URLs públicas;
- callback OAuth;
- variáveis de ambiente de build/runtime;
- qualquer domínio `*.lovable.cloud` usado pela aplicação.

Para cada dependência registrar: arquivo/rota, uso em runtime ou build, substituto independente, segredo necessário, teste e status. Não remover fallback até confirmar que o ambiente atual ainda precisa dele; não manter fallback silencioso no ambiente independente.

## Fontes externas e provedores adicionais

Fontes como Google Ads/Analytics/Search Console, GDELT, IBGE, BCB, Reddit, eBay, Exa, Tavily, Firecrawl, Ahrefs, Semrush, Similarweb, Canva, Higgsfield, OpenArt, Runway e outras são **provedores de capacidades/dados**, não bancos de contingência intercambiáveis.

Manter catálogo único de provedores com:
- categoria e finalidade;
- API oficial e termos;
- método de autenticação e escopos mínimos;
- estado real da conexão;
- quotas, rate limits e custos conhecidos;
- frescor, cobertura geográfica e qualidade;
- proveniência e data de referência/coleta;
- política de cache e retenção;
- idempotência, retry/backoff e circuit breaker;
- alternativa apenas quando a semântica e a unidade forem equivalentes.

Não declarar conectores do ChatGPT como OAuth da aplicação. Não duplicar métricas incompatíveis nem transformar estimativas em observações. Fontes externas não substituem o banco transacional.

## Regras de escrita e consistência

- Um único escritor canônico por domínio de dados.
- Escritas externas via outbox/job idempotente quando apropriado.
- IDs estáveis e chaves de idempotência.
- Auditoria append-only para ações importantes.
- Nenhuma escrita dupla best-effort.
- Se uma réplica for adotada, definir primário, atraso máximo, direção de replicação, conflitos e autoridade de promoção.
- Secrets somente em cofre/variáveis server-side; nunca no frontend, commits ou logs.

## Critérios mínimos antes do cutover

1. Backup da origem verificado e restauração ensaiada.
2. Destino Supabase inspecionado ao vivo; migrations e schema reconciliados.
3. Dados, Auth e Storage reconciliados por contagens e amostras seguras.
4. RLS, grants, funções, triggers e webhooks testados.
5. Todas as rotas runtime independentes dos serviços Lovable ou com dependências justificadas.
6. OAuth, callbacks, crons e URLs públicas configurados no destino.
7. Smoke tests autenticados e testes de leitura/escrita no ambiente de homologação.
8. Plano de rollback com janela, congelamento de escrita e prevenção de split-brain.
9. Observabilidade, alertas e orçamento/limites conhecidos.
10. Aprovação explícita do proprietário antes do cutover de produção.

## Critérios de continuidade / recuperação

Definir e documentar:
- RPO (perda máxima de dados aceitável);
- RTO (tempo máximo para recuperação);
- frequência e retenção de backups;
- cópia fora da conta/provedor principal;
- teste periódico de restauração;
- runbook de indisponibilidade;
- procedimento de retorno ao primário.

Não afirmar “alta disponibilidade”, “failover automático” ou “risco zero” sem teste operacional demonstrável.

## Estado observado na auditoria de 2026-12-01

- O repositório já contém configuração de projeto Supabase independente em `supabase/config.toml` e adaptadores configuráveis para URL/chave pública.
- O código tem seleção de provedor Google OAuth que preserva Lovable Cloud no ambiente Lovable e permite Supabase em hospedagem independente.
- Relatório de operação independente ainda registra dependências pendentes de gateway Google, MCP, cron, secrets, Auth/Storage e reconciliação de destino.
- `docs/SUPABASE_EXPANSION.md` já lista estruturas existentes a reutilizar; não criar tabelas duplicadas para “backup”.
- `PROGRESS.md` registra que o NINJA TURBO compacto foi implementado, mas o escritório 3D completo, agentes executores, workflows e Canva produtivo permanecem pendentes.
- O estado do destino e o inventário da origem precisam ser revalidados no momento da migração; dados históricos não são prova de estado atual.

## Próxima implementação recomendada

Executar em PRs pequenos, nessa ordem:
1. Inventário automatizado de todas as dependências runtime Lovable e relatório por rota.
2. Teste de contrato para backend selecionado (Lovable vs Supabase) e bloqueio de configuração ambígua.
3. Testes de integração Supabase independente para Auth, CRUD, Storage, RPC e RLS.
4. Remoção progressiva de dependências runtime Lovable somente após equivalência comprovada.
5. Runbook de backup/restauração e ensaio de recuperação.
6. Só então decidir se uma réplica Postgres adicional oferece benefício superior ao custo/complexidade.

## Limites desta entrega

Este documento não conecta provedores, não cria credenciais, não habilita replicação, não executa DDL, não importa dados, não altera Auth/Storage/secrets/crons, não muda billing, não publica deploy e não faz cutover. Toda ação de produção exige revisão e autorização específica.
