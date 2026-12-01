# Expansão de persistência — desenho pré-migração, sem aplicação

01/12/2026 UTC. **Nenhuma migration ou escrita de banco foi executada nesta rodada.** Metadados citados são do repositório e de auditorias históricas, não equivalência atual do destino.

## Reutilizar antes de criar

| Entidades sugeridas no briefing | Estrutura existente a avaliar | Decisão inicial |
|---|---|---|
| provider_registry / provider_health | connection-catalog, integration_connections, radar_sources, integration_audit_logs, radar_collections | Não duplicar registro/configuração; avaliar lacunas de quotas/circuitos duráveis |
| source_observations / source_runs | radar_signals, market_signals, radar_collections, site_search_snapshots, daily_metrics | Usar dados conforme semântica; não misturar unidades/janelas |
| product_ideas / research | offer_ideas, product_candidates, product_research_jobs, product_analyses | Evergreen como evolução das mesmas entidades |
| product_versions / assets / documents | product_builds, product_build_versions, creator_assets, creator_projects, deliverable_kits | Preservar versões e Storage privado |
| product_costs / offers | operating_costs, offer_plans, offers e regras ninja-viability/ninja-profit | Custos/margens pelas funções puras existentes |
| creative_jobs / design_projects | creator_scene_jobs, creator_renders, factory_image_runs, creator_projects | Novo identificador Canva só após contrato validado; campo aditivo se suficiente |
| workflows / workflow_runs | automation_rules, automation_runs | Não converter automações atuais em cadeia de agentes sem revisão; contratos atuais proíbem chaining |
| animation_preferences / scene_registry | shell-preferences, section-environments | Configuração local/versionada já existe; sincronização entre dispositivos é outra etapa |
| offices / stations / agents | ninja-turbo.ts e navigation-registry | Nesta etapa são contratos estáticos, não registros de execuções |
| agent_tasks / agent_runs | Nenhuma fila de agentes comprovada | Entidade nova candidata; projeto de schema abaixo, ainda não DDL |

## Fila candidata (não criada)

Tarefa: UUID, project/workspace derivados no servidor/trigger, agente/versão de contrato, objetivo, referências de entrada do mesmo projeto, estado, autoria, criação/atualização UTC, consentimento específico e chave idempotente.

Run: UUID, tarefa, tentativa, executor/versionamento, claim/lease, started/finished UTC, resultado privado, erro sanitizado, referências de saída, IDs de ações externas quando existirem. Histórico append-only pelo servidor; nenhum token/segredo ou corpo sensível no log.

Estados propostos: draft → awaiting_review → approved → queued → running → succeeded/failed/canceled. Alterar entrada invalida aprovação; aprovação autoriza apenas a ação concreta, não gasto/publicação genéricos. Operações externas aguardam executor, autorização e contrato de idempotência próprios. Não há dispatcher nesta entrega.

Índices candidatos: `(project_id, status, created_at)`, tarefa+tentativa única, chave idempotente por projeto, lease expirada para recuperação. FKs apenas a entidades compatíveis existentes e mesmo escopo; não FK nova a auth.users. Dependências em ordem: tarefa → run → referências/auditoria. Limites/quotas e payload precisam de definição antes de NOT NULL/default.

Permissões/RLS propostas para revisão posterior: leitura `can_access_project`, escrita controlada `can_write_project`, estado de execução e auditoria somente servidor; Viewer sem escrita, grants explícitos, service-role só após autorização verificada. Não é SQL pronto: políticas/triggers/grants precisam de testes de isolamento e concorrência antes de aplicação.

## Exportação/importação

Reusar pacote de `docs/migracao/pacote-piyqaj`, corrigindo inventário após qualquer migration aprovada. Export privado, dados/Auth separados da mídia/configuração, preservar UUID/versões/projeto e ordem FK. Importação somente após catálogo atual, backup restaurável do destino, conflito semântico resolvido e autorização. Sem sobrescrever função com CREATE OR REPLACE indiscriminado.

O journal local foi consultado; migration 0068 de lease OAuth já aplicada historicamente não será duplicada. Nenhuma definição exata nova foi presumida, por isso nenhum DDL de expansão foi entregue como executável.