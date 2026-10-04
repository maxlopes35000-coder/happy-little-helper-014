# C8 — CRM, Funis e Automação (Growth)

## Fechamento estrutural
- CRM usa a persistência real `crm_leads`, com tracking/UTM e histórico de interações em `contact_interactions`.
- Funil `/funnels` mostra somente estágios persistidos dos contatos; sem registros, permanece vazio.
- Automação usa o runtime CRM existente e agora possui guardrails de consentimento e confirmação humana.
- E-mail/SMS/WhatsApp exigem opt-in registrado no contato antes da execução.
- Ações com gasto exigem confirmação humana na primeira execução; mensagens em massa também.
- Alertas permanecem persistidos e agora possuem preferência de canal por tipo em `notification_preferences`.
- Experimentos A/B usam amostra mínima por variante e teste z conservador; sem evidência suficiente, não há vencedor.
- Ajuda `/help` é exclusivamente suporte/base de conhecimento da própria NINJA PROMAX, não suporte aos clientes finais do usuário.

## Evidência observada
- Migrações C8 aplicadas ao projeto Supabase real `piyqajwbrhewxisgkzgg`.
- Tabelas C8 verificadas: contact_interactions, funnel_definitions, funnel_entries, automation_human_confirmations, experiments, experiment_results, notification_preferences, support_articles, support_tickets.
- Não foram inseridos contatos, mensagens, consentimentos, experimentos ou métricas fictícias.

## Limitações honestas
- Execução externa de canais depende de adaptadores/provedores autorizados; o núcleo fail-closed não declara envio só por preparar uma execução.
- Não há vencedor de experimento sem amostra e sinal estatístico suficientes.
- CI/build/preview não são declarados verdes sem evidência de execução.
