# NINJA PROMAX — Redução de custos e dependências

**27/11/2026 UTC · Sem alteração de billing, agenda ou provedor.** Valores de preços são tarifas oficiais, não gastos medidos da conta. Nenhuma economia realizada é declarada.

## O que já evita chamadas desnecessárias

- PDF/HTML interativo, extração textual de anexos, edição/playback/export de mídia e cálculos puros no navegador.
- Chat com respostas limitadas e timeout; bridge tenta conjunto finito de provedores, maxRetries 0. Isso não comprova cota financeira ou orçamento server.
- Coletores por etapas e dados precomputados; UI lê resultados, não recalcula IA a cada frame do globo.
- Alertas/eventos e jobs com mecanismos de deduplicação existentes; revisar todos antes de mover executor.
- Vídeo/narração/edição de imagem por IA bloqueados quando não existe provedor aprovado grátis. Preservados.

## Custos e limites conhecidos

- Workers AI: 10.000 neurons/dia gratuitos; US$0,011 por 1.000 neurons excedentes no plano pago; reset UTC. Modelos selecionados podem exigir billing. [Fonte](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- Groq: plano Free e limites por organização/modelo (RPM/RPD/tokens/áudio); Developer por consumo. Cota real das contas não consultada. [Fonte](https://console.groq.com/docs/rate-limits)
- Destino independente: Free com 500 MB de banco, 1 GB Storage, 50.000 MAU e limites de tráfego; pausa por inatividade. Pro a partir de US$25/mês, compute/uso adicional podem cobrar; não converter para reais sem câmbio atual. [Fonte](https://supabase.com/pricing)
- Vercel: funções/crons consomem recursos do plano; Hobby cron diário, horários exigem alternativa aprovada/plano apropriado. Não pressupor plano atual nem adequação comercial. [Fonte](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing)
- FCM/Analytics/Crashlytics: produto sem cobrança conforme tabela; dependências/infra têm cotas e possíveis cobranças. Remote Config mudou pricing em 2026, não declarar ilimitado gratuito. [Firebase](https://firebase.google.com/pricing), [Remote Config](https://firebase.google.com/docs/remote-config/pricing)
- Lovable edição/chat, Lovable Cloud, IA externa, anúncios e hospedagem são cobranças distintas. Não prometer que assinatura de edição resolve saldo Cloud.

## Plano priorizado (não executado automaticamente)

| Prioridade | Ação | Evidência necessária / salvaguarda |
|---|---|---|
| 1 | Escolher um scheduler por tarefa | Seis jobs Cloud + dois declarados Vercel; provar método/auth/execução antes de desligar qualquer um |
| 2 | Reindexação incremental por mudança do GitHub | Não coletar tudo a cada 30min sem mudança; webhook assinado e revisão de secrets primeiro |
| 3 | Cache por projeto/input/modelo/versão | Reusar somente autorizado; invalidar ao mudar conteúdo; não compartilhar dados privados entre tenants |
| 4 | Fila assíncrona durável, concorrência finita | Estados pendente/processando/erro, retry com teto e dedupe; sem promessa de posição inexistente |
| 5 | Medir tokens, neurons, segundos e requests por provedor | Dados observados, unidade e fonte; ausência não vira custo R$0 |
| 6 | Teto financeiro e de uso server-side | Dono define valor e política; limites de app não substituem teto do provedor e não devem estimar saldo |
| 7 | Alertas antes de cota/billing | Previsão rotulada ESTIMADO, consumo real OBSERVADO; opt-in; sem alterar billing |
| 8 | Local browser para tarefas determinísticas | PDF/cálculo já existem; novos modelos locais só com benchmark/licença e modo mobile seguro |
| 9 | Deduplicar Analytics/monitoramento | GA4 existente; não instalar Firebase Analytics duplicado; Crashlytics Web preview em piloto isolado |
| 10 | Independência dos gateways | Google Ads/Search Console/FCM gateway continuam dependências Lovable; custom OAuth somente após escolha explícita e segurança |

288 execuções cron teóricas/dia não significam 288 chamadas IA nem faturamento fixo. Compute depende do período em execução e uso; polling frequente pode impedir pausa. Reduzir periodicidade tem impacto em frescor; requer decisão do dono. Não desativar jobs para “economizar” sem testes.

## Medição para aprovar melhoria

Baseline antes/depois: consumo real por serviço e UTC, latência p50/p95, acertos de cache, falhas/429, tamanho de banco/Storage e tarefas executadas. Nada disso foi medido financeiramente nesta fase. Não chamar arquitetura própria de gratuita: servidores/modelos open-source também usam CPU/GPU, memória, egress e manutenção.

## Implementado nesta rodada

Ferramenta local read-only e testes de gates; documentação/rastreabilidade de dependências, sem novas chamadas recorrentes, SDKs Firebase, plano pago ou criação de jobs. Próxima etapa precisa acesso aos painéis de uso e autorização para metas/tetos — nunca chave em chat.
