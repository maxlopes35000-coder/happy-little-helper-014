# Arquitetura (auditada em 09/11/2026)

## Pilha
- TanStack Start v1 (React 19 + Vite 7), Tailwind v4 (`src/styles.css`), componentes shadcn em `src/components/ui/`.
- Roda em Cloudflare Workers (não é Node: bibliotecas só-Node quebram depois de publicar).
- Lovable Cloud: Postgres com RLS, login, arquivos e agendamentos.

## Pastas
| Pasta | Para quê |
|---|---|
| `src/routes/` | Uma tela por arquivo; `__root.tsx` é a moldura. `src/routeTree.gen.ts` é gerado (não editar). |
| `src/routes/api/public/cron/` | Agendamentos: `global-intelligence`, `organic-publication`, `radar-collect`, `search-console`, `project-brain` (a cada 30 min). Todos exigem o segredo do agendador. |
| `src/routes/api/public/webhooks/` | Avisos de venda: `stripe.ts`, `inbound/$endpointId.ts` (Kiwify, Hotmart, Zypher, genérico) — assinatura conferida no corpo bruto. |
| `src/services/` | Regras puras com testes. Ex.: `ninja-viability.ts`, `ninja-profit.ts`, `project-brain.ts`. |
| `src/lib/` | `*.functions.ts` (servidor chamado pela tela, com login), `*.server.ts` (só servidor), dados do navegador. |
| `src/components/` | Peças de tela; `layout/AppShell.tsx` (moldura logada), `promax/` (mascote). |
| `src/config/` | `navigation-registry.ts` (menu único), cores de seção, catálogo de conexões. |
| `drizzle/migrations/` | Migrações atuais do banco. |

## Tabelas (public) — grupos
- Organização e acesso: `organizations`, `workspaces`, `projects`, `organization_members`, `organization_invitations`, `profiles`, `audit_events`.
- Vendas: `products`, `offers`, `orders`, `customers`, `customer_interactions`, `customer_subscriptions`, `checkout_sessions`, `affiliate_partners`, `affiliate_conversions`, `operating_costs`, `payment_*`, `inbound_webhook_*`.
- Campanhas e dados: `campaigns`, `campaign_drafts`, `campaign_guardrails`, `daily_metrics`, `tracking_events`, `experiments`, `custom_funnels`.
- Radar: `radar_*`, `market_signals`, `market_radar_*`, `opportunity_scores`, `geo_demand_index`, `income_opportunities`.
- Conteúdo: `creator_*`, `seo_pages`, `sites`, `distribution_posts`, `fila_publicacao_organica`.
- Ninja AI: `ninja_ai_chat_messages`, `ninja_ai_audit`, `ninja_ai_usage`, `ninja_ai_governance`.
- Cérebro do Projeto (A8): `github_brain_connections`, `github_brain_secrets` (só servidor), `cerebro_indice`, `cerebro_trechos`, `ia_ferramentas_log`.

## Fluxo de dados (regra geral)
Tela → função de servidor com login → confere permissão (`can_access_project` / `can_write_project` / `has_org_role`) → grava → relê → devolve. Regras de cálculo vivem em `src/services/` e são recalculadas a partir dos dados guardados.

## Cérebro do Projeto
GitHub (chave fine-grained) → `src/lib/project-brain.server.ts` baixa só arquivos com SHA novo → `redigir()` apaga chaves → corta em trechos de ~1.500 caracteres → `cerebro_trechos` (busca por texto do Postgres, `cerebro_buscar`) → pergunta vai só para Groq ou Cloudflare.

A confirmar: lista completa de funções do banco e políticas por tabela (ver migrações).

## Agente de páginas — auditoria E0, 15/11/2026 (não implementado)
- PromaxChat usa /api/ninja-ai/chat e ninja-ai-chat.server.ts; histórico vem de ninja_ai_chat_messages. Não há executor de páginas no fluxo atual.
- ninja-page-engine.ts é uma base determinística usada apenas por testes. /seo-auto usa seo_pages para exportar HTML; não publica uma página hospedada.
- Ponte existente: free-ai.server.ts / free-ai-router.ts, com Groq e Cloudflare para conteúdo privado. A geração de imagem do Creator ainda utiliza gateway: não reutilizar como geração gratuita.
- Proposta sujeita ao plano: extensão do registro seo_pages, versões/operações privadas, projeção somente da versão pública e rota pública SSR; chat executará apenas operações validadas de páginas. Histórico, voz e autenticação permanecem no fluxo atual.
- Hosting de conteúdo dinâmico exige disponibilizar a nova rota no site publicado uma vez; depois o conteúdo poderá mudar por dados sem reconstrução por página. Publicação e acesso anônimo ainda não testados.
