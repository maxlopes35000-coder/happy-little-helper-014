# NINJA PROMAX — provedores de hospedagem e redundância

**Objetivo:** reduzir dependência de um único provedor de deploy sem duplicar produção, banco de dados ou segredos por acidente.

## Arquitetura recomendada

- **GitHub:** fonte única do código, revisão por PR e histórico.
- **Cloudflare Pages / Workers:** candidato prioritário para preview e frontend estático; integração GitHub cria deploys de branches e previews de PR. Workers também pode hospedar endpoints leves quando adaptados ao runtime.
- **Vercel:** manter como provedor atual enquanto a causa do erro `Resource provisioning failed` é investigada.
- **Render:** alternativa para serviços Node/Docker, workers e tarefas de backend; plano gratuito tem limitações e não deve ser tratado como produção confiável.
- **Railway:** alternativa para serviços backend e jobs; a conta já tem um projeto NINJA PROMAX Production com dois serviços. Não criar recursos adicionais sem revisar custo, ambiente e finalidade.
- **Netlify:** alternativa para frontend e previews Git; validar compatibilidade do build e limites do plano antes de ativar.
- **Fly.io:** alternativa para workloads em containers e regiões específicas; compute, armazenamento e tráfego são cobrados conforme uso.

## Ordem de adoção

1. Corrigir CI e estabilizar a branch de trabalho.
2. Investigar o erro de provisionamento da Vercel sem alterar produção.
3. Criar um preview isolado no Cloudflare usando o mesmo repositório, com branch de preview e variáveis próprias.
4. Validar build, rotas, assets, autenticação, chamadas server-side e comportamento mobile.
5. Avaliar Render/Railway apenas para serviços que realmente precisem de processo Node persistente, worker ou cron.
6. Documentar procedimento de rollback e só então propor um segundo destino de produção.

## Regras de segurança

- Não conectar dois provedores à mesma branch de produção enquanto a validação estiver incompleta.
- Não copiar secrets para Git, arquivos de configuração versionados, issues ou PRs.
- Não apontar dois deploys para o mesmo banco e executar migrações automaticamente em paralelo.
- Não duplicar webhooks, cron, filas, envio de e-mail ou pagamentos sem idempotência.
- Não considerar um preview como redundância de produção.
- Não fazer cutover, troca de DNS, promoção, migração de banco ou criação de recursos pagos sem aprovação explícita.
- Cada provedor deve ter ambientes, secrets, limites de gasto e health checks próprios.

## Limitações verificadas em 30/11/2026

- Cloudflare Pages oferece integração com GitHub/GitLab, deploy automático por push e previews de branches/PRs. Limites variam por plano; no Free, a documentação informa 500 builds/mês e um build simultâneo.
- Cloudflare Workers Free informa limites de requests e CPU; não presumir que funções Node tradicionais funcionam sem adaptação.
- Netlify anuncia plano Free de $0 e deploy previews; conferir créditos/limites atuais antes de uso intensivo.
- Render oferece serviços gratuitos com limitações; a documentação desaconselha free instances para produção.
- Railway Free inclui apenas crédito de recursos limitado; Hobby tem mínimo mensal e uso acima da franquia é cobrado.
- Fly.io cobra compute por segundo, além de armazenamento e tráfego.

## Estado de integração

| Provedor | Estado | Próxima etapa |
|---|---|---|
| GitHub | conectado | manter fonte única |
| Vercel | conectado; preview recente falhou com `Resource provisioning failed` | diagnosticar provisionamento |
| Railway | conta conectada; projeto NINJA PROMAX Production e dois serviços encontrados | auditar configuração/custos antes de alterar |
| Render | conta conectada; workspace identificado, mas ainda não selecionado nesta sessão | usuário confirmar workspace antes de ações |
| Cloudflare | não conectado/verificado nesta sessão | usuário conectar GitHub no painel Cloudflare |
| Netlify | não conectado/verificado nesta sessão | conectar somente se Cloudflare não atender |
| Fly.io | não conectado/verificado nesta sessão | opção avançada, não prioridade |

**Importante:** registrar um provedor nesta matriz não significa que ele esteja conectado, validado ou pronto para receber tráfego.