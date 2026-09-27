# NINJA PROMAX — ADENDO DE REVISÃO
### Atualizações e decisões definidas após revisão técnica do Master Blueprint original

Este documento complementa o "NINJA PROMAX — MASTER BLUEPRINT". Ele não substitui
os módulos originais — ajusta pontos específicos que precisavam de decisão técnica
antes de virar código. Numeração alinhada com o documento original.

---

## STATUS GERAL

Implementado e testável nesta fase:
- Estrutura do projeto (Next.js + Supabase)
- Banco de dados da fundação (usuários, organizações, produtos, pedidos,
  clientes, assinaturas, afiliados, tracking, atribuição, campanhas)
- Módulo 08 (Login), 09 (Cadastro), 11 (Onboarding), 12 (RBAC), 13 (Command Center)

Planejados e detalhados neste adendo, ainda não codificados:
- Módulos 18-19 (Checkout/Pay), 29 (Ads Integration), 36 (Intelligence/Ad Library),
  45-46 (Distribution/Automação Social)

---

## MÓDULOS 18-19 — NINJA CHECKOUT / NINJA PAY

**Decisão confirmada:** usar arquitetura adapter, nunca processar cartão diretamente.

- Payment Adapter com métodos: `connect`, `authenticate`, `createPayment`,
  `refundPayment`, `getPayment`, `getStatus`, `handleWebhook`
- Providers de início: Stripe (internacional) + Mercado Pago (BR, PIX/boleto)
- Nenhum dado de cartão é armazenado no banco próprio — tokenização via provider
- Sem afirmar integração existente sem confirmação real da API do provider

---

## MÓDULO 29 — NINJA ADS INTEGRATION (detalhamento novo)

**Decisão confirmada:** campanhas são criadas na interface própria da plataforma
e publicadas via API oficial de cada canal — nunca por scraping ou automação
não-autorizada.

Escopo:
- Integração via **Meta Marketing API** e **Google Ads API** (TikTok Ads API
  como fase futura)
- Autenticação OAuth por canal; suportar múltiplas contas de anúncio conectadas
  na mesma organização (ex: conta BR + conta US), cada uma com seu próprio token
- Criação de campanha: nome, objetivo, orçamento, segmentação (país, idade,
  interesse), criativo — tudo enviado via API, sem o usuário abrir o painel
  nativo do canal
- **Controle de teto de gasto**: usuário define limite (diário/total) na
  plataforma; sistema monitora gasto via API e **pausa a campanha
  automaticamente** ao atingir o limite (`updateCampaignStatus` → `PAUSED`)
- Importação automática de métricas (impressões, cliques, CPC, CPA, ROAS) de
  volta para as tabelas `campaigns` e `daily_metrics` já existentes no banco
- **Limitação estrutural, não contornável**: o meio de pagamento do anúncio
  (cartão/billing) fica cadastrado diretamente no Meta/Google, por exigência
  regulatória deles — a plataforma não processa nem retém esse saldo

---

## MÓDULO 36 — NINJA INTELLIGENCE: BIBLIOTECA DE CRIATIVOS (detalhamento novo)

**Decisão confirmada:** usar exclusivamente a **Meta Ad Library** (biblioteca
pública e oficial de anúncios ativos do Meta) como fonte de dados.

Escopo:
- Consulta à Ad Library API por nicho/palavra-chave/país
- Classificação automática do criativo encontrado por categoria (low ticket,
  infoproduto, curso, produto físico) usando os dados disponíveis (texto do
  anúncio, página anunciante, link de destino)
- Seção própria dentro da plataforma ("Biblioteca de Referência") organizada
  por país e categoria, atualizada periodicamente
- Fonte de dados é 100% pública e oficial — sem scraping de área privada,
  sem acesso a métricas internas de outras contas (essas não são públicas
  em nenhuma circunstância e não serão buscadas)

---

## MÓDULOS 45-46 — NINJA DISTRIBUTION / AUTOMAÇÃO SOCIAL (revisão de segurança)

**Alteração em relação à ideia inicial:** removida qualquer função de postagem
automática em grupos/sites de terceiros sem API oficial. Motivo: violação de
Termos de Uso das plataformas, alto risco de banimento da conta — inclusive a
conta de anúncio pago vinculada — e já vedado pela cláusula de segurança do
blueprint original ("não burlar detecção", "não automação maliciosa").

Escopo revisado (aprovado):
- Publicação automática **apenas nos canais próprios do usuário**, via API
  oficial (página/perfil próprio no Facebook, Instagram, LinkedIn, X, canal
  do WhatsApp Business)
- Fila de conteúdo com **confirmação humana obrigatória** para qualquer
  publicação em grupos de terceiros (a plataforma prepara o post; o envio
  para o grupo é feito manualmente pelo próprio usuário, na conta pessoal
  dele, sem automação)
- Reforço do texto original: nenhuma ação de bypass de detecção, fake
  engagement, scraping privado ou conta falsa

---

## NOTA GERAL — TRIBUTAÇÃO (não é um módulo técnico, é um aviso operacional)

O local/país da conta de anúncio (ex: conta Meta Ads americana) **não altera
a obrigação fiscal do usuário no seu país de residência**. A plataforma pode
gerar relatório de receita líquida (módulo NINJA PROFIT) para uso do usuário
junto a um contador, mas não deve ser interpretada como estrutura de
elisão fiscal. Nenhum módulo deve ser desenhado com o objetivo de ocultar
receita de autoridades fiscais.

---

## PRÓXIMOS PASSOS SUGERIDOS (ordem)

1. Finalizar Checkout + Pay (Stripe/Mercado Pago adapter)
2. Ads Integration (Meta + Google Ads API) com controle de teto de gasto
3. Biblioteca de Criativos (Ad Library)
4. Distribution revisado (canais próprios + fila com confirmação humana)
5. CRM + Funnels
6. Módulos avançados (globo 3D, IA avançada, infraestrutura)
