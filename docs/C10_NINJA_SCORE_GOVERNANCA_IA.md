# C10 — Ninja Score e Governança de IA

## Implementado
- Ninja Score explicável: fórmula, fatores, pesos, fonte, período e rótulo.
- Intelligence: diagnóstico sempre carrega métrica, período, fonte e estado do dado.
- Autopilot: configuração por módulo persistida e desligada por padrão.
- Governança de Autopilot restrita a Owner/Admin; execução mantém os tetos e confirmações existentes.
- AI Tool Permissions: allowlist fechada para leitura/diagnóstico/recomendação; ferramentas de envio/gasto não pertencem à lista.
- Prompt Safety: sanitização remove padrões de tokens, bearer, API keys, senhas, CVV e números longos de cartão antes do prompt.
- Audit AI: tabela consultável com interação, tool, permissão, fonte, aplicação e custo.
- AI Cost Control: orçamento mensal e limiar de alerta persistidos.
- Demo Mode/Data Quality/Freshness: estados são explicitamente diferenciados; sem fonte não há score observado fabricado.

## Banco
Tabelas: `ninja_ai_governance`, `ninja_ai_audit`, `ninja_ai_usage`, `ninja_autopilot_audit`.
RLS habilitado. Alteração de governança limitada a Owner/Admin. Auditoria não fica livre para alteração pelo cliente.

## Segurança central
Ninja AI não pode executar gasto/envio diretamente. A allowlist não contém ferramentas de gasto/envio e qualquer ação externa continua submetida aos fluxos de confirmação e guardrails anteriores.

## Evidência
Não foram criados tokens, conexões, métricas de negócio ou interações de IA fictícias. CI/Preview e uso real de provider permanecem gates externos.
