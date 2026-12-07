# Catálogo de provedores — reaproveitamento e limites

01/12/2026 UTC. Este documento não marca fornecedores como conectados por terem ferramenta disponível na plataforma.

## Fontes de verdade existentes

- `src/config/connection-catalog.ts`: catálogo de conexões e configuração orientada.
- `src/services/intelligence/provider-architecture.ts`: 21 especificações no arquivo lido; método, qualidade, TTL, documentação e limites. Notas estáticas históricas não substituem prontidão atual.
- `authorization-center.ts`, `FirstPartyPanel.tsx`, `RadarSourcesHealth.tsx`: estados derivados de leituras existentes e relatório da sessão.
- `cross-source-engine.ts`, `competitive-intelligence.ts`, `cache-efficiency.ts`: inteligência e eficiência existentes, não duplicadas no Turbo.
- `first-party-collectors.ts`, `first-party-analytics.server.ts` e adapters Google diretos: Search Console e GA4 usam OAuth direto do cofre; configuração não comprova consulta bem-sucedida.

Nenhum catálogo novo de conexão foi criado. Turbo abre Fontes e autorizações na central existente. Não consultamos credenciais nem fizemos ligação de serviços nesta etapa.

## Classificação de expansão

| Grupo | Serviços citados | Situação desta rodada | Gate |
|---|---|---|---|
| Dados próprios | Ads, Search Console, GA4, Meta | Código existente, operação externa não revalidada | Sessão OAuth própria, propriedade explícita, consulta real, quotas |
| Contexto público | World Bank, Wikimedia, Nager, Trends feed | Coletores existentes; frescor ao vivo não revalidado | Última coleta válida, proveniência e cobertura |
| Contexto a ampliar | IBGE, BCB, GDELT, dados.gov.br, comércio internacional | Novas coletas não implementadas aqui | API/documentação/licença e unidades verificadas |
| Pesquisa comercial | Exa, Tavily, Firecrawl, Ahrefs, Semrush, Similarweb | Disponibilidade individual não auditada ao vivo | Credenciais/planos oficiais; sem scraping |
| Marketplaces | Mercado Livre, eBay, Amazon, Shopee, Hotmart, Shopify | Adapters/modos assistidos existentes não ampliados | Escopos, país, programa, direitos e acesso oficial |
| Produção | Canva, Figma, Higgsfield, OpenArt, Runway, AI Video Maker | Produção nova não conectada | API real, scopes, custos, export e armazenamento privados |
| Operação | GitHub, Vercel, Railway, Render, Resend, HubSpot, Notion, Outlook, Linear, Datadog etc. | Não presumir disponibilidade nem redundância operacional | Inventário individual aprovado e capacidade comprovada |

## Roteamento a implementar/revisar

Fallback somente entre dados equivalentes em provedor, janela, país, unidade, método e tipo de evidência; deduplicação por identificador de origem e evento, nunca soma de duas estimativas como observação. Retry respeita Retry-After, limites, backoff e circuit breaker por fornecedor. Cache/quotas duráveis dependem de schema revisado; cache local atual pode desaparecer ao reiniciar worker.

IBGE/BCB/GDELT não substituem demanda de compra; dados macro não são vendas. Serviço indisponível usa modo assistido claramente rotulado, não scraper. Nenhum preço/plano/cota externa novo foi inventado ou contratado.