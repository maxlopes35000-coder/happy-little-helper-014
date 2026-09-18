# NINJA AI — Mentor Estratégico

O NINJA AI Mentor é uma camada de inteligência orientada por evidência para o projeto autenticado.

## Evidência

- `OBSERVED`: recomendação operacional permitida.
- `ESTIMATED`: não pode ser tratado como fato observado.
- `DEMO`: não pode gerar recomendação operacional.
- `INSUFFICIENT_DATA` / `NOT_CONNECTED`: a IA deve informar falta de contexto.

## Contexto autorizado

A arquitetura reserva consultas somente de leitura para:

- daily_metrics
- campaigns
- orders
- subscriptions
- Demand Finder
- Offer Harvester
- SEO Auto
- Media Amplifier

Nenhum ID de tenant recebido do cliente deve substituir o projeto autenticado.

## Function calling

O contrato expõe consultas read-only para métricas, campanhas, pedidos, assinaturas, oportunidades, ofertas, indexação e status de mídia. A execução de gasto, alteração de campanha, publicação ou outra mutação externa permanece fora das funções de leitura e exige o fluxo de autorização correspondente.

## Proatividade

Sinais proativos são derivados de evidência observada. Alertas externos usam webhook HTTPS assinado e permanecem `not_connected` quando não existe endpoint/segredo configurado.

## Provedores de raciocínio

OpenAI e Anthropic são providers possíveis. A presença de uma variável de ambiente é apenas readiness; conexão operacional só deve ser marcada após uma chamada real validada no ambiente alvo.

## Proteções

O mentor não inventa números, não promete resultados, não fabrica prova social e não transforma aconselhamento financeiro/fiscal/regulado em aconselhamento profissional. Recomendações devem respeitar os termos dos provedores conectados.
