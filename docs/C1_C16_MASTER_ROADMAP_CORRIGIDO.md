# NINJA PROMAX — C1–C16 MASTER ROADMAP CORRIGIDO

Fonte: NINJA PROMAX — MASTER BLUEPRINT / documento mestre enviado pelo proprietário.
Regra: as 16 fases abaixo são as fases oficiais do Blueprint. Os blocos de trabalho históricos C1–C10 não substituem essas fases; eles são subentregas que devem ser encaixadas na fase oficial correspondente.

## C1 — FOUNDATION
Fonte oficial: FASE 1 — Foundation
- repository
- architecture
- database
- auth
- design system
- routing

Subentregas históricas reaproveitadas:
- B0 i18n/design foundation
- B1 registry/menu/spaces/drawer
- B2 settings/onboarding
- partes estruturais da Central de Integrações

Gate:
- nenhuma funcionalidade deve ser considerada concluída sem estados loading/error/empty, TypeScript consistente, segurança e dependências verificadas.

## C2 — CORE
Fonte oficial: FASE 2 — Core
- organization
- workspace
- project
- permissions
- dashboard

Subentregas históricas:
- C7 Command Center entra aqui como consolidação do dashboard.
- RBAC, multi-tenancy e contexto de projeto entram como núcleo.

## C3 — COMMERCE
Fonte oficial: FASE 3 — Commerce
- products
- orders
- customers
- checkout
- memberships

Status de triagem: PARCIAL.
Prioridade de fechamento:
- produto → oferta → checkout → pagamento → confirmação → acesso/membership
- clientes e pedidos reais
- idempotência e segurança de pagamento
- sem exigir saldo obrigatório.

## C4 — TRACKING
Fonte oficial: FASE 4 — Tracking
- events
- UTMs
- pixels
- conversions
- attribution

Status de triagem: PARCIAL.
O que já existe deve ser preservado, incluindo motores/persistência de attribution.
Fechar:
- ingestão real ponta a ponta
- identidade visitor/session/event/click/conversion
- UTMs
- pixels/eventos
- conversões
- modelos de atribuição
- deduplicação e integridade.

## C5 — CAMPAIGNS
Fonte oficial: FASE 5 — Campaigns
- integrations
- campaigns
- ads
- creatives
- metrics

Subentregas históricas:
- C1 prequalificação de campanhas
- B3 integrações/OAuth/providers
- C4 Biblioteca de Anúncios e C5 Creator Studio, quando usados como suporte à operação de campanhas.

Guardrails obrigatórios:
- OAuth real
- métricas somente de fontes reais
- orçamento/limites autorizados
- nenhuma promessa de resultado
- ações externas com confirmação quando exigido.

## C6 — PROFIT
Fonte oficial: FASE 6 — Profit
- costs
- revenue
- fees
- commissions
- profit

Status de triagem: GAP PRIORITÁRIO.
Fórmula oficial do Blueprint:
Revenue - Ad Spend - Payment Fees - Affiliate Commissions - Refunds - Product Costs - Shipping - Other Costs = Net Profit.

Fechar:
- Gross Revenue
- Net Revenue
- Costs
- Profit
- Margin
- ROI
- origem e timestamp de cada valor
- reconciliação e ausência de números fictícios.

## C7 — CRM / FUNNELS / AUTOMATION
Fonte oficial: FASE 7
- CRM
- funnels
- workflows
- alerts

Subentrega histórica:
- C8 Growth.

Preservar:
- consentimento
- confirmação humana para gasto/mensagem em massa
- experimentos como capacidade complementar, sem declarar vencedor com amostra insuficiente.

## C8 — INTELLIGENCE
Fonte oficial: FASE 8
- AI
- recommendations
- anomalies
- score

Subentrega histórica:
- C10 Ninja Score/Governança de IA.

Fechar:
- dados/fontes/freshness
- diagnóstico
- oportunidade
- risco
- recomendação
- score explicável
- IA sem inventar dados
- allowlist/tool permissions
- audit
- cost control.

## C9 — MARKET RADAR
Fonte oficial: FASE 9
- markets
- signals
- product radar
- opportunity engine

Subentregas históricas:
- C3 Radar de Ofertas
- C4 Biblioteca de Anúncios Inteligente.

Ainda precisa consolidar:
- Product Radar
- Opportunity Engine
- sinais temporais
- confiança/metodologia
- Global Intelligence quando aplicável, sem misturar com o C10 Globe.

## C10 — GLOBAL GLOBE
Fonte oficial: FASE 10
- 3D globe
- market interaction
- country analytics

Status de triagem: GAP.
Não confundir com gráficos/imagens estáticas.
Fechar:
- globo 3D funcional
- fallback 2D
- interação por país
- analytics por país
- fonte/data/confiança
- mobile fallback.

## C11 — AGENT
Fonte oficial: FASE 11
- extension
- tracking debugger
- analytics assistant

Status de triagem: GAP.
Fechar como arquitetura segura, não como agente com poderes irrestritos:
- extensão/browser agent
- tracking debugger
- analytics assistant
- permissões explícitas
- isolamento
- auditoria
- nenhuma execução externa sem autorização.

## C12 — INFRASTRUCTURE
Fonte oficial: FASE 12
- domains
- hosting
- SSL
- monitoring

Status de triagem: PARCIAL/GAP.
Também consolidar infraestrutura de:
- sites/domínios
- DNS/CDN quando aplicável
- deploy
- monitoramento
- jobs/cron/queues
- retenção/cleanup
- backup/recovery quando pertencente ao ciclo operacional.

## C13 — SECURITY
Fonte oficial: FASE 13
- Shield
- Fraud
- audit
- policies

Status de triagem: PARCIAL/GAP.
Fechar:
- Ninja Shield
- fraude/anomalias
- RBAC/backend authorization
- security headers
- CORS
- API security
- webhook security
- payment security
- audit logs
- políticas/privacidade/disclosures.

## C14 — GLOBALIZATION
Fonte oficial: FASE 14
- languages
- currencies
- countries
- payment methods

Status de triagem: PARCIAL.
Fechar:
- i18n completo
- timezone
- currency sem mistura silenciosa
- country
- métodos de pagamento locais via adapters
- impostos apenas como camada preparada, sem inventar regra fiscal.

## C15 — POLISH
Fonte oficial: FASE 15
- animations
- performance
- accessibility
- mobile

Status de triagem: PARCIAL.
Fechar:
- microinterações
- efeitos existentes sem excesso
- reduced motion
- acessibilidade
- 375px até desktop
- performance
- loading/error/empty/dead-end states.

## C16 — PRODUCTION
Fonte oficial: FASE 16
- tests
- deployment
- backup
- documentation
- migration

Status de triagem: ABERTO.
Gate final:
- tests
- security review
- performance review
- backup
- migration test
- deployment
- monitoring
- documentation
- rollback/recovery
- build/TypeScript/console/preview com evidência real.

## REGRA DE EXECUÇÃO DOS C1–C16
1. Não apagar trabalho anterior.
2. Não duplicar módulo porque apareceu em mais de um documento.
3. Reencaixar a implementação existente na fase oficial correta.
4. Fechar gaps dentro do C correto.
5. Não marcar 🟢 apenas porque existe UI.
6. Sem conexão externa: NÃO CONECTADO / BLOCKED, nunca DEMONSTRAÇÃO como conexão real.
7. Sem dado: NO DATA / AGUARDANDO.
8. Estimativa: NINJA ESTIMATE + metodologia.
9. Demo: DEMO DATA.
10. Toda ação que possa gastar dinheiro exige limite, autorização e auditoria.
11. Nunca prometer vendas, lucro, ROI ou performance.
12. Quando houver erro, corrigir causa raiz e preservar partes não relacionadas.

## ORDEM DE FECHAMENTO A PARTIR DE AGORA
C1 → C2 → C3 → C4 → C5 → C6 → C7 → C8 → C9 → C10 → C11 → C12 → C13 → C14 → C15 → C16.

Observação: C1–C5 e C7–C9 já possuem trabalho relevante no repositório, mas isso não significa que todos os critérios da fase oficial estejam 🟢. O próximo trabalho deve fechar os gaps, não reconstruir o que já funciona.
