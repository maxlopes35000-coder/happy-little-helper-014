# Supabase independente — alertas de performance (somente leitura)

**29/11/2026 · projeto `piyqajwbrhewxisgkzgg` · nenhum ajuste aplicado**

A consulta ao advisor de performance retornou avisos, não falhas de saúde:

- **32 ocorrências de múltiplas policies permissivas** para a mesma combinação de tabela, papel e ação. O advisor sinaliza custo de avaliação repetida; isso não prova, por si só, uma falha de autorização. Qualquer consolidação exige comparar a lógica booleana das policies e testar acesso entre organizações/usuários antes.
- **1 par de índices duplicados** em `public.payment_webhook_events`: `payment_webhook_events_provider_event_unique` e `payment_webhook_events_provider_provider_event_id_key`. Não remover índice automaticamente: conferir constraints, dependências e plano de consultas primeiro.
- O advisor também listou índices sem uso observado em tabelas como `ninja_host_domains`, `ninja_security_audit`, `integration_connections`, `integration_oauth_states`, `ninja_fraud_alerts`, `fila_publicacao_organica`, `market_radar_offers`, `market_radar_observations`, `plugin_permissions`, `funnel_entries`, `ninja_job_queue`, `ninja_job_attempts`, `ninja_webhook_events`, `ninja_action_idempotency`, `campaigns`, `orders`. “Sem uso” depende do período de estatísticas desde o último reset/atividade; não é autorização para apagar índices.

## Ação recomendada

1. Não fazer DDL nesta etapa.
2. Obter definição integral das policies afetadas e testar a matriz de papéis/organizações.
3. Verificar se os dois índices duplicados são constraint-backed e qual é a definição exata de ambos.
4. Consultar `pg_stat_user_indexes` e data de reset para contextualizar “sem uso”.
5. Só propor migration mínima depois de provar equivalência funcional e medir impacto.

## Estado

Somente leitura. Nenhuma policy, índice, tabela, função, trigger ou dado foi alterado.
