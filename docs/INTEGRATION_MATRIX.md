# Matriz de integração — etapa 290

01/12/2026 UTC. Inventário de reaproveitamento, não atestado de funcionamento de serviços externos.

| Fluxo | Implementação reutilizada | Turbo nesta etapa | Pendência / credencial / custo / ação |
|---|---|---|---|
| Pesquisa→oportunidade | Radar, cross-source-engine, Concorrência | Abre ferramenta existente | Fontes externas precisam de autorização; preço/plano não verificado |
| Oportunidade→produto | Fábrica, Produtora, candidatos/direitos | Abre Fábrica/Produtora | Transferência de contexto/workflow não implementada; próxima etapa interna |
| Produto→documento | product-doc, product-pdf, product-interactive | Usa módulo existente | Evergreen/multiformato requer expansão; sem API extra nesta rodada |
| Documento→Canva | Sem produção nova comprovada | Nenhuma criação simulada | API/scopes/credencial/custo/export precisam ser verificados; etapa própria |
| Oferta→página | offer_plans, sales-pages.server, versões privadas | Abre ofertas/chat | Publicação exige consentimento específico e condições comprovadas |
| Página→checkout→venda | Commerce e webhooks existentes | Abre Vendas/Funil | Compra/publicação teste dependem do dono; nenhum gasto autorizado |
| Campanha→análise | Campanhas, campaign_drafts e Google adapters | Abre ferramentas | OAuth/conta/propriedade e consulta real; nenhum mutate nesta etapa |
| Operação→histórico | activity-load / activity-feed | Leitura real com origem/UTC | Histórico de agentes não existe; não atribuir eventos a agentes |
| Fontes→autorizações | Radar Fontes e saúde / conexões | Atalho real | Não adiciona chave, OAuth, escopo, cron ou serviço |
| Código→infra independente | public-backend e pacote de migração existentes | Sem mudança runtime | Backup restaurável, catálogo destino, reconciliação e cutover autorizado |

## Semáforo desta etapa

**VERDE (escopo testado):** escritório compacto acessível, busca, dez contratos, links de ferramentas, atividade e cobertura; testes dirigidos e Chromium autenticado desktop/mobile.

**AMARELO (parcial):** auditabilidade global, adapters existentes, Fábrica/PDF/páginas e matriz de fontes. Existência de código não garante operação externa. Lint global possui pendências anteriores; não considerar quality gate integral verde.

**VERMELHO (não implementado/bloqueado):** escritório 3D completo, agentes executores/workflows próprios, Canva produtivo e novos formatos/fontes desta expansão, migração/cutover. Não estão presentes apenas porque possuem nomes ou links.

Sem SQL, Auth/Storage/RLS/secrets/OAuth/cron/billing/domínio/deploy/merge/cutover ou publicação comercial nesta rodada. Sessão de verificação reutilizou conta existente; navegação faz leituras e pode atualizar preferências locais como já ocorria. Não certificamos ausência de qualquer efeito interno de módulos existentes ao serem abertos.