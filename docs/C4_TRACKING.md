# C4 — Tracking — fechamento da primeira lacuna

## Escopo desta rodada
Fechado somente o primeiro gap estrutural identificado no Tracking: o cliente de captura agora respeita o contrato real da tabela `tracking_events`.

## Alterações
- Eventos padrão `PageView`, `ViewContent`, `Lead`, `InitiateCheckout` e `Purchase` são normalizados para os nomes canônicos aceitos pelo banco.
- Eventos desconhecidos não são inventados: entram como `custom_event` e o nome original é preservado em `properties.original_event_name`.
- UTMs são persistidas nas colunas canônicas `utm_source`, `utm_medium`, `utm_campaign`, `utm_term` e `utm_content`, além do contexto já mantido em `properties`.
- `click_id`, `conversion_id` e moeda suportada são extraídos para os campos estruturados existentes.
- `value_cents` é validado como inteiro não negativo antes da gravação.
- Foi adicionada cobertura unitária para a normalização do contrato de eventos.

## Estado
- Implementação: 🟢 no código.
- Contrato de banco: 🟢 confirmado pela migração de hardening; `source`, `click_id`, `conversion_id` e `currency` existem como colunas estruturadas.
- Deduplicação: 🟢 índice único `(project_id, event_id)` confirmado na migração de atribuição; a API pública também trata replay como deduplicado.
- Evidência de execução CI/preview: 🟡 ainda não executada nesta rodada.
- Dados reais: nenhum dado fictício criado.
- Conexões externas: nenhuma declarada como conectada.
- Próximo gap C4: validar ingestão ponta a ponta e deduplicação/identidade com evidência real antes de marcar o bloco como 🟢.

## Regra
Não marcar C4 como concluído apenas pela existência da UI/serviço. O gate final exige execução/testes e evidência real.
