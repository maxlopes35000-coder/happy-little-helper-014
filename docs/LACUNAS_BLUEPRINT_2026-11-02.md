# Lacunas: MASTER BLUEPRINT + Adendo de Revisão × plataforma atual (02/11/2026)

Fonte: "NINJA PROMAX — MASTER BLUEPRINT" (228 páginas, idêntico às versões -2/-3/-4) e "Adendo de Revisão".
Design/cores ignorados, a pedido. Estado da plataforma lido do registro de módulos, do catálogo de capacidades,
das tabelas existentes no banco e das rotas atuais.

## A. Não existe ainda (dá para fazer sem chaves da usuária)
| # | Blueprint | O que falta |
|---|---|---|
| 1 | §31 NINJA CRM | FEITO 02/11: Vendas → Clientes (contatos, etapa, etiquetas, compras pagas, histórico, aceite). Falta envio de mensagens. |
| 2 | §15/§32 NINJA FUNNELS | FEITO 02/11: Dados → Funil (etapas, desistência, canal, campanhas, regras com hipóteses, simulação de preço). Falta funil montado pelo usuário. |
| 3 | §33 AUTOMATION / §38 AUTOPILOT | Automações gatilho→ação com aprovação humana; detecção de fadiga de criativo/anomalias. |
| 4 | §61 EXPERIMENTOS | Laboratório A/B com amostra e significância. |
| 5 | Vendas → Assinaturas | Aba própria de assinaturas (renovação, cancelamento, inadimplência). |
| 6 | §48 API / §49 WEBHOOKS | Chaves de API (escopo, rotação, revogação, uso) e webhooks de saída (purchase.created… com assinatura, tentativas, histórico). A API v1 existe sem chaves. |
| 7 | §12 PERMISSÕES | Convidar pessoas e definir papéis. |
| 8 | §52–54 SHIELD / FRAUD / AUDITORIA | Auditoria geral e alertas de fraude: tabelas não existem; `ninja-security-center.server.ts` e `NinjaSecurityAuditPanel` apontam para tabelas inexistentes. |
| 9 | Atualização "Distribution Radar" | Painel de canais (ativos/pendentes/pagos/bloqueados/ignorados), detecção de custo, Optional Budget Gate, resumo diário. |
| 10 | §45–46 + Adendo | Publicação em canais próprios (Página Facebook, Instagram, LinkedIn, X, WhatsApp Business) com confirmação humana; hoje só caminhos Google. |
| 11 | §40 PRODUCT RADAR / §44 | Radar de produtos e comparador de oportunidades; "qual oportunidade combina comigo"; oportunidades com câmbio. |
| 12 | §84 BILLING DA PLATAFORMA | Planos (Free→Enterprise), limites de uso/assentos/IA/API — sem cobrança real. |
| 13 | §152–154 SUPORTE | Central de ajuda, base de conhecimento, contato de suporte (menu Ajuda está EM BREVE). |
| 14 | §131–132 | Dashboard personalizável com widgets. |
| 15 | §50–51 INFRA / HOST, "Meus sites" | Cadastro de sites/domínios/SSL/status (sem prometer domínio grátis). |
| 16 | §88 / §119–120 | Exportação dos dados do usuário (portabilidade), retenção e limpeza programada. |
| 17 | §85 RATE LIMITING | Limites + 429/Retry-After em API, eventos, webhooks, uploads (hoje só em partes). |
| 18 | Conectores externos (B11) | Hotmart, Kiwify, Eduzz e outros checkouts externos. |
| 19 | NINJA NETWORK / AD SERVER | Marcado no próprio documento como arquitetura futura. |
| 20 | §107 DROPSHIPPING | A decidir: conflita com "produtos físicos = vitrine de afiliado". |

## B. A tela existe mas está incompleta ou ilustrativa
- Campanhas → Orçamento e teto: ilustrativa (o teto não é cadastrado por ela).
- Campanhas → Criar campanha: EM BREVE (assistente + envio pela API oficial).
- Radar → Demanda / Sites e SEO → Palavras-chave: ilustrativas (sem fonte de volume de busca).
- Relatórios: só métricas diárias; falta relatório financeiro para contador (nota de tributação do Adendo) e exportação.
- Checkout não grava o país do comprador (o globo não acende "Minhas vendas").
- Integrações → Contas conectadas e Registros de sincronização: EM BREVE.
- Configurações → Segurança (sessões, verificação em duas etapas): EM BREVE.
- Tradução da interface parcial (pt-BR, en-US, es-ES).

## C. Depende da usuária (chaves/contas — deixado para o fim, como pedido)
- Publicar o app (coletas de hora em hora, fila gratuita, agendamentos).
- Concluir "Conectar Google" (Search Console, Merchant, YouTube, Maps).
- Meta (Marketing API + Ad Library) e Google Ads (developer token): criar campanha pela API, pausa automática pelo teto, métricas automáticas, Biblioteca de Anúncios automática, várias contas por organização.
- Stripe: cadastrar o webhook e fazer uma compra de teste; Mercado Pago: chaves.
- Domínio de e-mail (alertas e e-mails com a marca).
- Mercado Livre, Keyword Planner, TikTok Ads (fase futura).
- Backup/restauração: ensaio real de restauração.

## Ordem sugerida (Adendo "Próximos passos", passos 1–4 dependem de chaves)
CRM + Funis → Automações com aprovação → Assinaturas → Chaves de API + Webhooks → Convites/papéis → Auditoria/fraude → Distribution Radar.
