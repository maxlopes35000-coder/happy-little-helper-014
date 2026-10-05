# C10 — Ninja Score e Governança de IA

## Blueprint / módulos oficiais
- 035 — Ninja Score
- 036 — Ninja Intelligence
- 037 — Ninja AI
- 038 — Ninja Autopilot
- 101 — Ninja Intelligence Sources
- 102 — Demo Mode
- 103 — Data Quality
- 104 — Data Freshness
- 111 — AI Guardrails
- 154 — Ninja AI Knowledge
- 155 — Prompt Safety
- 156 — Tool Permissions
- 157 — Audit AI
- 158 — AI Cost Control

## Implementado
- Ninja Score explicável: fórmula, fatores, pesos, fonte, período exato e freshness observada.
- Intelligence: diagnóstico carrega métrica, valor, período exato, fonte, rótulo do dado e última observação disponível.
- Autopilot: configuração por módulo persistida, desligada por padrão e limitada a Owner/Admin.
- Autopilot runtime: falha fechado sem módulo explicitamente autorizado ou sem sink de auditoria; cada ação executada gera registro de sucesso/falha.
- AI Tool Permissions: dispatcher com allowlist fechada para leitura/diagnóstico/recomendação; ferramentas de envio/gasto não pertencem à lista.
- Prompt Safety: sanitização antes do handler remove bearer, API key, senha, secret, access token, refresh token, CVV e números longos de cartão.
- Audit AI: ninja_ai_audit consultável pela tela de Inteligência, com tool, permissão, aplicação, fonte e custo.
- Autopilot Audit: ninja_autopilot_audit consultável, com módulo, regra, autorização, execução, resultado e alteração/erro.
- AI Cost Control: orçamento mensal e limiar configuráveis; consumo é lido de ninja_ai_usage sem inventar uso quando não há registro.
- Demo Mode/Data Quality/Freshness: estados são explicitamente diferenciados; sem fonte não há score observado fabricado.
- Ninja AI Knowledge (154): fontes/evidências são preservadas no contrato de diagnóstico (source, source_ids, período, rótulo e freshness), sem inserir conteúdo fictício.

## Banco
Tabelas: ninja_ai_governance, ninja_ai_audit, ninja_ai_usage, ninja_autopilot_audit.
RLS habilitado. Governança é gerenciável somente por Owner/Admin. Auditoria/uso/execução não podem ser forjados ou alterados pelo cliente autenticado; escrita fica atrás de caminhos confiáveis/service role.

## Segurança central
- Ninja AI não executa gasto ou envio diretamente.
- Tool fora da allowlist falha antes de qualquer handler.
- Envio exige opt-in do canal; envio em massa exige confirmação humana.
- Gasto exige confirmação humana.
- Autopilot não executa se o módulo não estiver explicitamente habilitado.
- Ações externas continuam subordinadas aos tetos de gasto e guardrails dos módulos anteriores.
- Nenhum segredo, senha ou dado de cartão é enviado ao provedor LLM pelo contrato de prompt sanitizado.

## Evidência
- Nenhum token real, conexão externa, métrica de negócio ou interação de IA fictícia foi criado.
- Provider LLM real permanece intencionalmente não configurado até o usuário inserir suas próprias credenciais.
- GitHub Actions para o HEAD atual não possui run observável; CI/Typecheck/Lint/Build/Preview continuam gate externo.
- Status honesto: IMPLEMENTAÇÃO + HARDENING 🟢 / GATE TÉCNICO EXTERNO 🟡.
