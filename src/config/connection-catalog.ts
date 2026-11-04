/**
 * Catálogo de conexões (Livro-mestre, Volume 07, NP-INT-001 a NP-INT-104).
 * Generated from docs/livro-mestre/07a_CATALOGO_DE_CONEXOES.md — edit the document first, then regenerate.
 * Static reference data: what each connection delivers, how it is accessed, where to get credentials.
 * Live state never comes from here; card status is decided by src/services/connection-catalog.ts.
 */

export type CatalogPriority = "P0" | "P1" | "P2" | "P3";
export type CatalogPhase = "AGORA" | "DEPOIS" | "EXTERNO" | "EM BREVE";
export type CatalogSection = "publicidade" | "analytics" | "mercado" | "comercio" | "infoprodutos" | "pagamentos" | "mensageria" | "social" | "ia" | "infra" | "regras";
export type CatalogAccessKind = "oauth" | "chave" | "webhook" | "sem_credencial" | "assistido" | "aprovacao" | "em_breve" | "regra";

export type CatalogEntry = {
  code: string;
  priority: CatalogPriority;
  phase: CatalogPhase;
  section: CatalogSection;
  name: string;
  accessKind: CatalogAccessKind;
  /** Access text exactly as written in the catalog. */
  access: string;
  /** Marked [CONFIRMAR NA DOC OFICIAL]: links, access and limits still need checking. */
  confirmDoc: boolean;
  urls: string[];
  text: string;
  /** Existing integration card in the Central de Integrações (its live status is reused). */
  integrationId?: string;
  /** Screen in the app where this connection/source is already used. */
  appRoute?: { to: string; label: string };
};

export const CATALOG_SECTIONS: readonly { id: CatalogSection; label: string }[] = [
  { id: "publicidade", label: "Publicidade" },
  { id: "analytics", label: "Analytics, SEO e rastreamento" },
  { id: "mercado", label: "Mercado e Radar" },
  { id: "comercio", label: "Comércio e lojas" },
  { id: "infoprodutos", label: "Infoprodutos e afiliados" },
  { id: "pagamentos", label: "Pagamentos" },
  { id: "mensageria", label: "Mensageria, e-mail e automação" },
  { id: "social", label: "Social e publicação orgânica" },
  { id: "ia", label: "IA e mídia" },
  { id: "infra", label: "Infraestrutura e segurança" },
  { id: "regras", label: "Regras do catálogo" },
];

export const CONNECTION_CATALOG: readonly CatalogEntry[] = [
  {
    "code": "NP-INT-001",
    "priority": "P0",
    "phase": "AGORA",
    "section": "publicidade",
    "name": "Google Ads (JÁ CONECTADO pelo dono; preservar)",
    "accessKind": "oauth",
    "access": "OAuth + developer token",
    "confirmDoc": false,
    "urls": [
      "https://developers.google.com/google-ads/api"
    ],
    "text": "libera contas, campanhas, métricas e o Planejador de Palavras-chave. Acesso OAuth + developer token. Onde: https://developers.google.com/google-ads/api . Só verificar, listar contas e mostrar a última sincronização.",
    "integrationId": "google-ads"
  },
  {
    "code": "NP-INT-002",
    "priority": "P0",
    "phase": "AGORA",
    "section": "publicidade",
    "name": "Meta Ads (Marketing API)",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": true,
    "urls": [
      "https://developers.facebook.com"
    ],
    "text": "libera contas de anúncio, campanhas e métricas das contas em que o Mm tem papel. Acesso OAuth. Credencial: app de desenvolvedor (ID e segredo) com permissões ads_read e ads_management. Onde: https://developers.facebook.com . Token de longa duração expira: mostrar a validade e o botão Reconectar.  se o app em modo de desenvolvimento basta para contas próprias.",
    "integrationId": "meta-ads"
  },
  {
    "code": "NP-INT-003",
    "priority": "P1",
    "phase": "EXTERNO",
    "section": "publicidade",
    "name": "TikTok Ads (Marketing API)",
    "accessKind": "aprovacao",
    "access": "Aprovação + OAuth (autorização do anunciante)",
    "confirmDoc": true,
    "urls": [
      "https://business-api.tiktok.com/portal"
    ],
    "text": "libera campanhas e métricas do TikTok. Acesso Aprovação + OAuth (autorização do anunciante). Credencial: app aprovado, token. Onde: https://business-api.tiktok.com/portal .  prazo e requisitos de aprovação.",
    "integrationId": "tiktok-ads"
  },
  {
    "code": "NP-INT-004",
    "priority": "P3",
    "phase": "EM BREVE",
    "section": "publicidade",
    "name": "Microsoft Advertising",
    "accessKind": "em_breve",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "cartão já existe como \"Em breve\"; manter a página explicando o que fará e sem botão de conexão.",
    "integrationId": "microsoft-ads"
  },
  {
    "code": "NP-INT-005",
    "priority": "P2",
    "phase": "EXTERNO",
    "section": "publicidade",
    "name": "Pinterest Ads",
    "accessKind": "aprovacao",
    "access": "OAuth com app aprovado",
    "confirmDoc": true,
    "urls": [
      "https://developers.pinterest.com"
    ],
    "text": "libera campanhas e métricas. Acesso OAuth com app aprovado. Onde: https://developers.pinterest.com .  acesso a anúncios."
  },
  {
    "code": "NP-INT-006",
    "priority": "P3",
    "phase": "EXTERNO",
    "section": "publicidade",
    "name": "Snapchat Ads",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": true,
    "urls": [
      "https://developers.snap.com"
    ],
    "text": "libera campanhas e métricas. Acesso OAuth. Credencial: app (ID e segredo). Onde: https://developers.snap.com . ."
  },
  {
    "code": "NP-INT-007",
    "priority": "P3",
    "phase": "EXTERNO",
    "section": "publicidade",
    "name": "LinkedIn Ads",
    "accessKind": "aprovacao",
    "access": "Aprovação + OAuth",
    "confirmDoc": true,
    "urls": [
      "https://developer.linkedin.com"
    ],
    "text": "libera campanhas B2B. Acesso Aprovação + OAuth. Onde: https://developer.linkedin.com .  programa de parceiros de marketing."
  },
  {
    "code": "NP-INT-008",
    "priority": "P3",
    "phase": "EXTERNO",
    "section": "publicidade",
    "name": "Anúncios nativos (Taboola e Outbrain)",
    "accessKind": "aprovacao",
    "access": "Chave ou OAuth por conta aprovada",
    "confirmDoc": true,
    "urls": [],
    "text": "libera campanhas e custo por clique em redes de conteúdo. Acesso Chave ou OAuth por conta aprovada.  as APIs de cada uma."
  },
  {
    "code": "NP-INT-009",
    "priority": "P1",
    "phase": "AGORA",
    "section": "publicidade",
    "name": "Meta Conversions API (eventos do servidor)",
    "accessKind": "chave",
    "access": "Chave (token do pixel)",
    "confirmDoc": false,
    "urls": [
      "https://business.facebook.com/events_manager"
    ],
    "text": "envia compra, lead e checkout do servidor para a Meta, com deduplicação por event_id. Acesso Chave (token do pixel). Onde: Gerenciador de Eventos em https://business.facebook.com/events_manager . Evita perder venda por bloqueio de navegador."
  },
  {
    "code": "NP-INT-010",
    "priority": "P2",
    "phase": "EXTERNO",
    "section": "publicidade",
    "name": "TikTok Events API",
    "accessKind": "chave",
    "access": "Chave (token do pixel)",
    "confirmDoc": true,
    "urls": [],
    "text": "envia eventos de conversão do servidor. Acesso Chave (token do pixel). Onde: TikTok Ads Manager > Eventos. ."
  },
  {
    "code": "NP-INT-011",
    "priority": "P1",
    "phase": "DEPOIS",
    "section": "publicidade",
    "name": "Google Ads conversões offline e conversões otimizadas",
    "accessKind": "oauth",
    "access": "OAuth já existente",
    "confirmDoc": false,
    "urls": [],
    "text": "envia vendas reais (de Hotmart, Kiwify, Stripe) de volta ao Google Ads pela conexão do item NP-INT-001. Acesso OAuth já existente. Só com consentimento e dado mínimo."
  },
  {
    "code": "NP-INT-012",
    "priority": "P0",
    "phase": "AGORA",
    "section": "analytics",
    "name": "Google Analytics 4 (Data API)",
    "accessKind": "oauth",
    "access": "OAuth (mesmo fluxo do Google Ads)",
    "confirmDoc": false,
    "urls": [
      "https://developers.google.com/analytics/devguides/reporting/data/v1",
      "https://console.cloud.google.com"
    ],
    "text": "libera visitas, origens e conversões dos sites. Acesso OAuth (mesmo fluxo do Google Ads). Onde: https://developers.google.com/analytics/devguides/reporting/data/v1 . Precisa ativar a API no projeto do Google Cloud (https://console.cloud.google.com).",
    "integrationId": "google-analytics"
  },
  {
    "code": "NP-INT-013",
    "priority": "P0",
    "phase": "AGORA",
    "section": "analytics",
    "name": "Google Search Console",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": false,
    "urls": [
      "https://developers.google.com/webmaster-tools"
    ],
    "text": "libera consultas, páginas, cliques, impressões e países dos sites do Mm (dado OBSERVADO só dos sites dele) e envio de sitemap. Acesso OAuth. Onde: https://developers.google.com/webmaster-tools .",
    "integrationId": "search-console"
  },
  {
    "code": "NP-INT-014",
    "priority": "P1",
    "phase": "AGORA",
    "section": "analytics",
    "name": "Google Tag Manager",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": false,
    "urls": [
      "https://developers.google.com/tag-platform/tag-manager/api/v2"
    ],
    "text": "libera ler e organizar tags e gatilhos. Acesso OAuth. Onde: https://developers.google.com/tag-platform/tag-manager/api/v2 ."
  },
  {
    "code": "NP-INT-015",
    "priority": "P0",
    "phase": "AGORA",
    "section": "analytics",
    "name": "Google Merchant Center (Merchant API)",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": false,
    "urls": [
      "https://merchants.google.com",
      "https://developers.google.com/merchant/api"
    ],
    "text": "libera listagens gratuitas de produto e o relatório Mais vendidos por país e categoria (BestSellersProductClusterView). Acesso OAuth. Onde: https://merchants.google.com e https://developers.google.com/merchant/api . A Content API for Shopping foi desativada em 18/08/2026: usar só a Merchant API."
  },
  {
    "code": "NP-INT-016",
    "priority": "P0",
    "phase": "AGORA",
    "section": "analytics",
    "name": "YouTube Data API (leitura pública)",
    "accessKind": "chave",
    "access": "Chave (Google Cloud)",
    "confirmDoc": false,
    "urls": [
      "https://developers.google.com/youtube/v3"
    ],
    "text": "libera vídeos mais populares por país (videos.list com chart mostPopular) e busca por tema. Acesso Chave (Google Cloud). Cota padrão de 10.000 unidades por dia: controlar o gasto por coleta. Onde: https://developers.google.com/youtube/v3 .",
    "appRoute": {
      "to": "/radar?aba=fontes",
      "label": "Radar → Fontes"
    }
  },
  {
    "code": "NP-INT-017",
    "priority": "P1",
    "phase": "AGORA",
    "section": "analytics",
    "name": "YouTube do Mm (canal)",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": false,
    "urls": [
      "https://developers.google.com/youtube/v3"
    ],
    "text": "libera métricas do canal e envio de vídeos. Acesso OAuth. Limite conhecido: projetos de API não auditados podem ficar limitados a vídeo privado; mostrar o aviso na tela. Onde: https://developers.google.com/youtube/v3 ."
  },
  {
    "code": "NP-INT-018",
    "priority": "P2",
    "phase": "EXTERNO",
    "section": "analytics",
    "name": "Google Business Profile (Perfil da Empresa)",
    "accessKind": "aprovacao",
    "access": "Aprovação + OAuth",
    "confirmDoc": true,
    "urls": [
      "https://developers.google.com/my-business"
    ],
    "text": "libera publicar e responder avaliações de negócio local. Acesso Aprovação + OAuth. Onde: https://developers.google.com/my-business .  acesso às APIs."
  },
  {
    "code": "NP-INT-019",
    "priority": "P1",
    "phase": "AGORA",
    "section": "analytics",
    "name": "PageSpeed Insights API",
    "accessKind": "chave",
    "access": "Chave grátis (Google Cloud)",
    "confirmDoc": false,
    "urls": [
      "https://developers.google.com/speed/docs/insights/v5/get-started"
    ],
    "text": "libera nota de velocidade e problemas de cada página para a Auditoria de SEO. Acesso Chave grátis (Google Cloud). Onde: https://developers.google.com/speed/docs/insights/v5/get-started ."
  },
  {
    "code": "NP-INT-020",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "analytics",
    "name": "Chrome UX Report (CrUX)",
    "accessKind": "chave",
    "access": "Chave (Google Cloud)",
    "confirmDoc": true,
    "urls": [
      "https://developer.chrome.com/docs/crux/api"
    ],
    "text": "libera velocidade medida por usuários reais. Acesso Chave (Google Cloud). Onde: https://developer.chrome.com/docs/crux/api . ."
  },
  {
    "code": "NP-INT-021",
    "priority": "P2",
    "phase": "AGORA",
    "section": "analytics",
    "name": "Bing Webmaster Tools e IndexNow",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": false,
    "urls": [
      "https://www.bing.com/webmasters",
      "https://www.indexnow.org"
    ],
    "text": "libera envio de sitemap e aviso de URL nova ao Bing e outros buscadores (não ao Google). Acesso Chave. Onde: https://www.bing.com/webmasters e https://www.indexnow.org ."
  },
  {
    "code": "NP-INT-022",
    "priority": "P2",
    "phase": "EXTERNO",
    "section": "analytics",
    "name": "Microsoft Clarity",
    "accessKind": "chave",
    "access": "Chave de exportação",
    "confirmDoc": true,
    "urls": [
      "https://clarity.microsoft.com"
    ],
    "text": "libera mapas de calor e gravações de sessão do site. Acesso Chave de exportação. Onde: https://clarity.microsoft.com .  a API de exportação."
  },
  {
    "code": "NP-INT-023",
    "priority": "P1",
    "phase": "AGORA",
    "section": "analytics",
    "name": "Pixel da Meta e tag do Google no site do Mm",
    "accessKind": "sem_credencial",
    "access": "Sem credencial (IDs do pixel e da tag)",
    "confirmDoc": false,
    "urls": [],
    "text": "instala o rastreamento com eventos padrão (PageView, ViewContent, InitiateCheckout, Purchase) e UTM. Acesso Sem credencial (IDs do pixel e da tag). Ver módulo Rastreamento.",
    "appRoute": {
      "to": "/track",
      "label": "Rastreamento"
    }
  },
  {
    "code": "NP-INT-024",
    "priority": "P2",
    "phase": "EXTERNO",
    "section": "analytics",
    "name": "Google Trends API",
    "accessKind": "aprovacao",
    "access": "Aprovação (alpha por inscrição)",
    "confirmDoc": false,
    "urls": [
      "https://developers.google.com/search/blog/2025/07/trends-api",
      "https://trends.google.com/trends/"
    ],
    "text": "libera interesse de busca relativo por região (não é volume). Acesso Aprovação (alpha por inscrição). Onde: https://developers.google.com/search/blog/2025/07/trends-api . Enquanto não houver acesso: link assistido para https://trends.google.com/trends/ e registro manual.",
    "appRoute": {
      "to": "/radar?aba=fontes",
      "label": "Radar → Fontes"
    }
  },
  {
    "code": "NP-INT-025",
    "priority": "P1",
    "phase": "DEPOIS",
    "section": "analytics",
    "name": "Google Cloud BigQuery (dados públicos)",
    "accessKind": "chave",
    "access": "Conta de serviço",
    "confirmDoc": false,
    "urls": [
      "https://console.cloud.google.com"
    ],
    "text": "libera a tabela bigquery-public-data.google_ads_transparency_center (creative_stats), que cobre só Europa (EEE) e Turquia. Acesso Conta de serviço. Onde: https://console.cloud.google.com . Mostrar o limite de cobertura na tela."
  },
  {
    "code": "NP-INT-026",
    "priority": "P1",
    "phase": "AGORA",
    "section": "analytics",
    "name": "Google Sheets e Drive",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": false,
    "urls": [
      "https://developers.google.com/sheets/api"
    ],
    "text": "libera importar e exportar planilhas e CSV. Acesso OAuth. Onde: https://developers.google.com/sheets/api ."
  },
  {
    "code": "NP-INT-027",
    "priority": "P0",
    "phase": "AGORA",
    "section": "mercado",
    "name": "Mercado Livre (mais vendidos)",
    "accessKind": "oauth",
    "access": "OAuth (token do app)",
    "confirmDoc": false,
    "urls": [
      "https://developers.mercadolivre.com.br/mais-vendidos-no-mercado-livre"
    ],
    "text": "libera os 20 mais vendidos por categoria no Brasil (GET /highlights/MLB/category/{id}). Acesso OAuth (token do app). Onde: https://developers.mercadolivre.com.br/mais-vendidos-no-mercado-livre . Atualizar a cada 6 horas."
  },
  {
    "code": "NP-INT-028",
    "priority": "P1",
    "phase": "AGORA",
    "section": "mercado",
    "name": "Mercado Livre (tendências de busca)",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": true,
    "urls": [
      "https://developers.mercadolivre.com.br/consulte-as-tendencias-de-busca-com-o-recurso-trends"
    ],
    "text": "libera o que mais se pesquisa (recurso trends). Acesso OAuth. Onde: https://developers.mercadolivre.com.br/consulte-as-tendencias-de-busca-com-o-recurso-trends .  o endereço exato e o token."
  },
  {
    "code": "NP-INT-029",
    "priority": "P0",
    "phase": "AGORA",
    "section": "mercado",
    "name": "Nager.Date",
    "accessKind": "sem_credencial",
    "access": "Sem credencial",
    "confirmDoc": true,
    "urls": [
      "https://date.nager.at/Api"
    ],
    "text": "libera feriados por país e ano para as Datas por País. Acesso Sem credencial. Onde: https://date.nager.at/Api . .",
    "appRoute": {
      "to": "/radar?aba=datas",
      "label": "Radar → Datas por país"
    }
  },
  {
    "code": "NP-INT-030",
    "priority": "P0",
    "phase": "AGORA",
    "section": "mercado",
    "name": "Banco Mundial",
    "accessKind": "sem_credencial",
    "access": "Sem credencial",
    "confirmDoc": true,
    "urls": [
      "https://datahelpdesk.worldbank.org"
    ],
    "text": "libera usuários de internet, renda por habitante e população por país para o peso do país no Opportunity Score. Acesso Sem credencial. Onde: https://datahelpdesk.worldbank.org (API v2). .",
    "appRoute": {
      "to": "/radar?aba=fontes",
      "label": "Radar → Fontes"
    }
  },
  {
    "code": "NP-INT-031",
    "priority": "P1",
    "phase": "AGORA",
    "section": "mercado",
    "name": "Wikimedia (visitas de páginas)",
    "accessKind": "sem_credencial",
    "access": "Sem credencial",
    "confirmDoc": true,
    "urls": [
      "https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/"
    ],
    "text": "libera interesse por assunto e idioma. Acesso Sem credencial. Onde: https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/ . .",
    "appRoute": {
      "to": "/radar?aba=fontes",
      "label": "Radar → Fontes"
    }
  },
  {
    "code": "NP-INT-032",
    "priority": "P1",
    "phase": "AGORA",
    "section": "mercado",
    "name": "Câmbio",
    "accessKind": "sem_credencial",
    "access": "Sem credencial",
    "confirmDoc": false,
    "urls": [
      "https://dadosabertos.bcb.gov.br",
      "https://www.ecb.europa.eu/stats/eurofxref/"
    ],
    "text": "libera cotação do dólar e do euro para converter receita e gasto. Acesso Sem credencial. Onde: https://dadosabertos.bcb.gov.br (PTAX do Banco Central) e https://www.ecb.europa.eu/stats/eurofxref/ . Sempre mostrar a data da cotação."
  },
  {
    "code": "NP-INT-033",
    "priority": "P1",
    "phase": "EXTERNO",
    "section": "mercado",
    "name": "Biblioteca de Anúncios da Meta (API)",
    "accessKind": "chave",
    "access": "Chave/OAuth com identidade confirmada",
    "confirmDoc": false,
    "urls": [
      "https://www.facebook.com/ads/library/api"
    ],
    "text": "libera anúncios de política e temas sociais de qualquer país e todos os anúncios entregues na UE e no Reino Unido. NÃO traz anúncios comerciais do Brasil. Acesso Chave/OAuth com identidade confirmada. Onde: https://www.facebook.com/ads/library/api ."
  },
  {
    "code": "NP-INT-034",
    "priority": "P1",
    "phase": "AGORA",
    "section": "mercado",
    "name": "Biblioteca de Anúncios da Meta (site, modo assistido)",
    "accessKind": "assistido",
    "access": "Assistido: link de busca por país e palavra-chave, cadastro manual com selo MANUAL, contagem de anúncios ativos",
    "confirmDoc": false,
    "urls": [
      "https://www.facebook.com/ads/library"
    ],
    "text": "para anúncios comerciais do Brasil. Acesso Assistido: link de busca por país e palavra-chave, cadastro manual com selo MANUAL, contagem de anúncios ativos. Onde: https://www.facebook.com/ads/library .",
    "appRoute": {
      "to": "/ad-library",
      "label": "Biblioteca de anúncios"
    }
  },
  {
    "code": "NP-INT-035",
    "priority": "P1",
    "phase": "AGORA",
    "section": "mercado",
    "name": "Centro de Transparência de Anúncios do Google (site)",
    "accessKind": "assistido",
    "access": "Assistido (link de busca, registro manual)",
    "confirmDoc": false,
    "urls": [
      "https://adstransparency.google.com"
    ],
    "text": "anúncios no mundo todo. Acesso Assistido (link de busca, registro manual). Onde: https://adstransparency.google.com .",
    "appRoute": {
      "to": "/radar?aba=ofertas",
      "label": "Radar → Ofertas"
    }
  },
  {
    "code": "NP-INT-036",
    "priority": "P1",
    "phase": "AGORA",
    "section": "mercado",
    "name": "TikTok Creative Center (site)",
    "accessKind": "assistido",
    "access": "Assistido",
    "confirmDoc": false,
    "urls": [
      "https://ads.tiktok.com/business/creativecenter"
    ],
    "text": "hashtags, vídeos e anúncios em alta. Acesso Assistido. Onde: https://ads.tiktok.com/business/creativecenter . A API de pesquisa do TikTok é só para pesquisadores sem fins lucrativos: não serve ao Mm.",
    "appRoute": {
      "to": "/radar?aba=ofertas",
      "label": "Radar → Ofertas"
    }
  },
  {
    "code": "NP-INT-037",
    "priority": "P1",
    "phase": "AGORA",
    "section": "mercado",
    "name": "Vitrines sem API pública (Amazon Mais Vendidos, Hotmart Mercado, ClickBank Marketplace, Shopee, Mercado Livre Tendências)",
    "accessKind": "assistido",
    "access": "Assistido: link, cadastro manual (nome, link, plataforma, comissão, data de entrada, anúncios ativos vistos) e importação CSV",
    "confirmDoc": false,
    "urls": [],
    "text": "ofertas e infoprodutos em alta. Acesso Assistido: link, cadastro manual (nome, link, plataforma, comissão, data de entrada, anúncios ativos vistos) e importação CSV. Nunca raspar.",
    "appRoute": {
      "to": "/radar?aba=ofertas",
      "label": "Radar → Ofertas"
    }
  },
  {
    "code": "NP-INT-038",
    "priority": "P1",
    "phase": "AGORA",
    "section": "mercado",
    "name": "Importação CSV e JSON universal",
    "accessKind": "sem_credencial",
    "access": "Sem credencial",
    "confirmDoc": false,
    "urls": [],
    "text": "libera trazer qualquer dado exportado de outra ferramenta, com mapeamento de colunas, prévia e selo MANUAL. Acesso Sem credencial.",
    "appRoute": {
      "to": "/radar?aba=ofertas",
      "label": "Radar → Ofertas (importar)"
    }
  },
  {
    "code": "NP-INT-039",
    "priority": "P2",
    "phase": "EXTERNO",
    "section": "mercado",
    "name": "AliExpress Afiliados",
    "accessKind": "aprovacao",
    "access": "Aprovação",
    "confirmDoc": true,
    "urls": [
      "https://portals.aliexpress.com"
    ],
    "text": "libera produtos em alta e links de afiliado. Acesso Aprovação. Onde: https://portals.aliexpress.com . ."
  },
  {
    "code": "NP-INT-040",
    "priority": "P2",
    "phase": "EXTERNO",
    "section": "mercado",
    "name": "Amazon Associados e SP-API",
    "accessKind": "aprovacao",
    "access": "Aprovação",
    "confirmDoc": true,
    "urls": [
      "https://affiliate-program.amazon.com.br",
      "https://developer-docs.amazon.com/sp-api"
    ],
    "text": "libera dados de produto e afiliado; a SP-API é para vendedor. Acesso Aprovação. Onde: https://affiliate-program.amazon.com.br e https://developer-docs.amazon.com/sp-api . ."
  },
  {
    "code": "NP-INT-041",
    "priority": "P3",
    "phase": "EXTERNO",
    "section": "mercado",
    "name": "Shopee Open Platform",
    "accessKind": "aprovacao",
    "access": "Aprovação",
    "confirmDoc": true,
    "urls": [
      "https://open.shopee.com"
    ],
    "text": "libera pedidos e produtos de vendedor. Acesso Aprovação. Onde: https://open.shopee.com . ."
  },
  {
    "code": "NP-INT-042",
    "priority": "P3",
    "phase": "EXTERNO",
    "section": "mercado",
    "name": "TikTok Shop (API de parceiros)",
    "accessKind": "aprovacao",
    "access": "Aprovação",
    "confirmDoc": true,
    "urls": [
      "https://partner.tiktokshop.com"
    ],
    "text": "libera pedidos e produtos da loja. Acesso Aprovação. Onde: https://partner.tiktokshop.com . ."
  },
  {
    "code": "NP-INT-043",
    "priority": "P1",
    "phase": "AGORA",
    "section": "comercio",
    "name": "Mercado Livre (vendedor)",
    "accessKind": "oauth",
    "access": "OAuth com escopo de vendedor (mesmo app do item NP-INT-027)",
    "confirmDoc": false,
    "urls": [
      "https://developers.mercadolivre.com.br"
    ],
    "text": "libera pedidos e anúncios próprios. Acesso OAuth com escopo de vendedor (mesmo app do item NP-INT-027). Onde: https://developers.mercadolivre.com.br ."
  },
  {
    "code": "NP-INT-044",
    "priority": "P2",
    "phase": "AGORA",
    "section": "comercio",
    "name": "Shopify",
    "accessKind": "chave",
    "access": "Chave (token de app personalizado) e webhooks",
    "confirmDoc": false,
    "urls": [
      "https://shopify.dev"
    ],
    "text": "libera pedidos, produtos e clientes. Acesso Chave (token de app personalizado) e webhooks. Onde: https://shopify.dev .",
    "integrationId": "shopify"
  },
  {
    "code": "NP-INT-045",
    "priority": "P2",
    "phase": "AGORA",
    "section": "comercio",
    "name": "WooCommerce",
    "accessKind": "chave",
    "access": "Chave (consumer key e secret) e webhooks",
    "confirmDoc": false,
    "urls": [
      "https://woocommerce.github.io/woocommerce-rest-api-docs/"
    ],
    "text": "libera pedidos e produtos de loja em WordPress. Acesso Chave (consumer key e secret) e webhooks. Onde: https://woocommerce.github.io/woocommerce-rest-api-docs/ .",
    "integrationId": "woocommerce"
  },
  {
    "code": "NP-INT-046",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "comercio",
    "name": "Nuvemshop",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": true,
    "urls": [
      "https://tiendanube.github.io/api-documentation/"
    ],
    "text": "libera pedidos e produtos. Acesso OAuth. Onde: https://tiendanube.github.io/api-documentation/ . ."
  },
  {
    "code": "NP-INT-047",
    "priority": "P3",
    "phase": "DEPOIS",
    "section": "comercio",
    "name": "Loja Integrada, Tray, Yampi e VTEX",
    "accessKind": "chave",
    "access": "Chave ou OAuth",
    "confirmDoc": true,
    "urls": [],
    "text": "libera pedidos e produtos. Acesso Chave ou OAuth.  a API de cada uma."
  },
  {
    "code": "NP-INT-048",
    "priority": "P0",
    "phase": "AGORA",
    "section": "infoprodutos",
    "name": "Webhook genérico",
    "accessKind": "webhook",
    "access": "Webhook",
    "confirmDoc": false,
    "urls": [],
    "text": "URL própria com token e assinatura HMAC; recebe POST de qualquer plataforma, guarda o corpo bruto, valida, deduplica e mostra no Registro de sincronização. Acesso Webhook. É a porta para tudo que não tiver conector pronto.",
    "integrationId": "webhooks"
  },
  {
    "code": "NP-INT-049",
    "priority": "P0",
    "phase": "AGORA",
    "section": "infoprodutos",
    "name": "Hotmart",
    "accessKind": "chave",
    "access": "Chave (client_id e client_secret) e Webhook (valida pelo hottok)",
    "confirmDoc": true,
    "urls": [
      "https://developers.hotmart.com"
    ],
    "text": "libera vendas, reembolsos, assinaturas e produtos. Acesso Chave (client_id e client_secret) e Webhook (valida pelo hottok). Onde: https://developers.hotmart.com e Hotmart > Ferramentas > Webhook.  os passos atuais.",
    "integrationId": "hotmart"
  },
  {
    "code": "NP-INT-050",
    "priority": "P0",
    "phase": "AGORA",
    "section": "infoprodutos",
    "name": "Kiwify",
    "accessKind": "chave",
    "access": "Chave (client_id e client_secret trocados por token Bearer em POST /oauth/token, validade de 24 horas) e Webhook assinado com HMAC-SHA1 sobre o corpo bruto (parâmetro signature)",
    "confirmDoc": false,
    "urls": [
      "https://docs.kiwify.com.br"
    ],
    "text": "libera compra aprovada, recusada, reembolso, chargeback, boleto e Pix gerados e assinaturas. Acesso Chave (client_id e client_secret trocados por token Bearer em POST /oauth/token, validade de 24 horas) e Webhook assinado com HMAC-SHA1 sobre o corpo bruto (parâmetro signature). Deduplicar por order_id mais tipo de evento. Onde: https://docs.kiwify.com.br .",
    "integrationId": "kiwify"
  },
  {
    "code": "NP-INT-051",
    "priority": "P1",
    "phase": "AGORA",
    "section": "infoprodutos",
    "name": "Eduzz",
    "accessKind": "chave",
    "access": "Chave e Webhook",
    "confirmDoc": true,
    "urls": [
      "https://developers.eduzz.com"
    ],
    "text": "libera vendas e assinaturas. Acesso Chave e Webhook. Onde: https://developers.eduzz.com . ."
  },
  {
    "code": "NP-INT-052",
    "priority": "P1",
    "phase": "AGORA",
    "section": "infoprodutos",
    "name": "Monetizze",
    "accessKind": "webhook",
    "access": "Webhook (postback) e Chave",
    "confirmDoc": true,
    "urls": [],
    "text": "libera vendas por postback. Acesso Webhook (postback) e Chave.  onde configurar."
  },
  {
    "code": "NP-INT-053",
    "priority": "P1",
    "phase": "AGORA",
    "section": "infoprodutos",
    "name": "Braip",
    "accessKind": "webhook",
    "access": "Webhook",
    "confirmDoc": true,
    "urls": [],
    "text": "libera vendas por webhook. Acesso Webhook. ."
  },
  {
    "code": "NP-INT-054",
    "priority": "P1",
    "phase": "AGORA",
    "section": "infoprodutos",
    "name": "Digistore24",
    "accessKind": "webhook",
    "access": "Webhook (IPN) com chave de verificação",
    "confirmDoc": true,
    "urls": [
      "https://help.digistore24.com"
    ],
    "text": "libera vendas internacionais por IPN. Acesso Webhook (IPN) com chave de verificação. Onde: https://help.digistore24.com . ."
  },
  {
    "code": "NP-INT-055",
    "priority": "P1",
    "phase": "AGORA",
    "section": "infoprodutos",
    "name": "ClickBank",
    "accessKind": "webhook",
    "access": "Webhook (IPN) e Chave",
    "confirmDoc": true,
    "urls": [
      "https://support.clickbank.com"
    ],
    "text": "libera vendas e comissões de afiliado por IPN. Acesso Webhook (IPN) e Chave. Onde: https://support.clickbank.com . ."
  },
  {
    "code": "NP-INT-056",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "infoprodutos",
    "name": "Perfect Pay, Ticto e Greenn",
    "accessKind": "webhook",
    "access": "Webhook",
    "confirmDoc": true,
    "urls": [],
    "text": "libera vendas por webhook. Acesso Webhook.  cada uma."
  },
  {
    "code": "NP-INT-057",
    "priority": "P3",
    "phase": "EXTERNO",
    "section": "infoprodutos",
    "name": "WarriorPlus e JVZoo (mercado gringo)",
    "accessKind": "webhook",
    "access": "Webhook",
    "confirmDoc": true,
    "urls": [],
    "text": "libera vendas por IPN. Acesso Webhook. ."
  },
  {
    "code": "NP-INT-058",
    "priority": "P0",
    "phase": "AGORA",
    "section": "pagamentos",
    "name": "Stripe (modo TESTE, já iniciado; preservar)",
    "accessKind": "chave",
    "access": "Chave (sk_test) e Webhook (whsec do destino de teste, assinatura Stripe-Signature sobre o corpo bruto)",
    "confirmDoc": false,
    "urls": [
      "https://dashboard.stripe.com/test/apikeys"
    ],
    "text": "libera cobrança, assinatura e reembolso. Acesso Chave (sk_test) e Webhook (whsec do destino de teste, assinatura Stripe-Signature sobre o corpo bruto). Onde: https://dashboard.stripe.com/test/apikeys . Produção só depois de um pagamento de teste completo, com chaves e webhook novos.",
    "integrationId": "stripe"
  },
  {
    "code": "NP-INT-059",
    "priority": "P1",
    "phase": "AGORA",
    "section": "pagamentos",
    "name": "Mercado Pago",
    "accessKind": "oauth",
    "access": "OAuth ou Chave (access token)",
    "confirmDoc": false,
    "urls": [
      "https://www.mercadopago.com.br/developers"
    ],
    "text": "libera Pix, cartão e boleto no Brasil. Acesso OAuth ou Chave (access token). Onde: https://www.mercadopago.com.br/developers . Identidade fica no Mercado Pago, nunca na Ninja Promax.",
    "integrationId": "mercado-pago"
  },
  {
    "code": "NP-INT-060",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "pagamentos",
    "name": "PayPal",
    "accessKind": "chave",
    "access": "Chave (client id e secret) e Webhook",
    "confirmDoc": false,
    "urls": [
      "https://developer.paypal.com"
    ],
    "text": "libera cobrança internacional. Acesso Chave (client id e secret) e Webhook. Onde: https://developer.paypal.com ."
  },
  {
    "code": "NP-INT-061",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "pagamentos",
    "name": "Asaas",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": true,
    "urls": [
      "https://docs.asaas.com"
    ],
    "text": "libera Pix, boleto e cartão no Brasil. Acesso Chave. Onde: https://docs.asaas.com . ."
  },
  {
    "code": "NP-INT-062",
    "priority": "P3",
    "phase": "DEPOIS",
    "section": "pagamentos",
    "name": "PagBank, Pagar.me e Iugu",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": true,
    "urls": [],
    "text": "libera cobrança no Brasil. Acesso Chave.  cada uma."
  },
  {
    "code": "NP-INT-063",
    "priority": "P3",
    "phase": "EM BREVE",
    "section": "pagamentos",
    "name": "Ninja Pay (checkout próprio)",
    "accessKind": "em_breve",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "Stripe e Mercado Pago por OAuth, preço por país. Fica POR ÚLTIMO; cartão visível como \"Em breve\"."
  },
  {
    "code": "NP-INT-064",
    "priority": "P0",
    "phase": "AGORA",
    "section": "mensageria",
    "name": "Telegram (alertas para o Mm)",
    "accessKind": "chave",
    "access": "Chave (token do bot, criado no @BotFather) mais o ID do chat",
    "confirmDoc": false,
    "urls": [
      "https://core.telegram.org/bots/api"
    ],
    "text": "libera alertas de venda, erro, teto de gasto e conexão vencida no celular. Acesso Chave (token do bot, criado no @BotFather) mais o ID do chat. Grátis. Onde: https://core.telegram.org/bots/api ."
  },
  {
    "code": "NP-INT-065",
    "priority": "P0",
    "phase": "AGORA",
    "section": "mensageria",
    "name": "E-mail transacional (Resend)",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": false,
    "urls": [
      "https://resend.com"
    ],
    "text": "libera e-mails de alerta e relatório. Acesso Chave. Onde: https://resend.com . Alternativas: SendGrid, Amazon SES, Mailgun."
  },
  {
    "code": "NP-INT-066",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "mensageria",
    "name": "SendGrid, Amazon SES e Mailgun",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": false,
    "urls": [
      "https://sendgrid.com",
      "https://aws.amazon.com/ses",
      "https://www.mailgun.com"
    ],
    "text": "alternativas de e-mail transacional. Acesso Chave. Onde: https://sendgrid.com , https://aws.amazon.com/ses , https://www.mailgun.com ."
  },
  {
    "code": "NP-INT-067",
    "priority": "P1",
    "phase": "DEPOIS",
    "section": "mensageria",
    "name": "E-mail marketing",
    "accessKind": "chave",
    "access": "Chave ou OAuth",
    "confirmDoc": false,
    "urls": [
      "https://developers.brevo.com",
      "https://mailchimp.com/developer",
      "https://developers.activecampaign.com",
      "https://developers.rdstation.com",
      "https://developers.mailerlite.com"
    ],
    "text": "Brevo, Mailchimp, ActiveCampaign, RD Station Marketing e MailerLite. Libera listas, envio e métricas. Acesso Chave ou OAuth. Só com opt-in e opção de sair. Onde: https://developers.brevo.com , https://mailchimp.com/developer , https://developers.activecampaign.com , https://developers.rdstation.com , https://developers.mailerlite.com ."
  },
  {
    "code": "NP-INT-068",
    "priority": "P1",
    "phase": "EXTERNO",
    "section": "mensageria",
    "name": "WhatsApp Business Platform (Cloud API da Meta)",
    "accessKind": "chave",
    "access": "Chave (token) + app",
    "confirmDoc": false,
    "urls": [
      "https://developers.facebook.com/docs/whatsapp"
    ],
    "text": "libera mensagens com modelos aprovados, só para quem deu opt-in. Acesso Chave (token) + app. Onde: https://developers.facebook.com/docs/whatsapp . Sem envio em massa sem confirmação e sem lista comprada."
  },
  {
    "code": "NP-INT-069",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "mensageria",
    "name": "SMS",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": true,
    "urls": [
      "https://www.twilio.com/docs"
    ],
    "text": "Twilio e Zenvia. Libera SMS e avisos. Acesso Chave. Só com opt-in. Onde: https://www.twilio.com/docs .  a Zenvia."
  },
  {
    "code": "NP-INT-070",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "mensageria",
    "name": "CRM externo",
    "accessKind": "oauth",
    "access": "OAuth ou Chave",
    "confirmDoc": false,
    "urls": [
      "https://developers.hubspot.com",
      "https://developers.pipedrive.com",
      "https://developers.kommo.com"
    ],
    "text": "HubSpot, Pipedrive, RD Station CRM e Kommo. Libera contatos e negócios. Acesso OAuth ou Chave. Onde: https://developers.hubspot.com , https://developers.pipedrive.com , https://developers.kommo.com ."
  },
  {
    "code": "NP-INT-071",
    "priority": "P1",
    "phase": "AGORA",
    "section": "mensageria",
    "name": "Zapier, Make e n8n",
    "accessKind": "webhook",
    "access": "Webhook",
    "confirmDoc": false,
    "urls": [
      "https://zapier.com",
      "https://www.make.com",
      "https://n8n.io"
    ],
    "text": "liga a plataforma a milhares de apps por webhook de entrada e de saída. Acesso Webhook. Onde: https://zapier.com , https://www.make.com , https://n8n.io ."
  },
  {
    "code": "NP-INT-072",
    "priority": "P2",
    "phase": "AGORA",
    "section": "mensageria",
    "name": "Slack e Discord (webhook de alerta)",
    "accessKind": "webhook",
    "access": "Webhook",
    "confirmDoc": false,
    "urls": [
      "https://api.slack.com",
      "https://discord.com/developers/docs/resources/webhook"
    ],
    "text": "libera alertas num canal. Acesso Webhook. Onde: https://api.slack.com e https://discord.com/developers/docs/resources/webhook ."
  },
  {
    "code": "NP-INT-073",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "mensageria",
    "name": "Notion e Airtable",
    "accessKind": "oauth",
    "access": "OAuth ou Chave",
    "confirmDoc": false,
    "urls": [
      "https://developers.notion.com",
      "https://airtable.com/developers"
    ],
    "text": "libera exportar relatórios e diário de testes. Acesso OAuth ou Chave. Onde: https://developers.notion.com e https://airtable.com/developers ."
  },
  {
    "code": "NP-INT-074",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "mensageria",
    "name": "Google Calendar",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": false,
    "urls": [
      "https://developers.google.com/calendar"
    ],
    "text": "libera lembrar a rotina diária de 20 minutos e datas comerciais. Acesso OAuth. Onde: https://developers.google.com/calendar ."
  },
  {
    "code": "NP-INT-075",
    "priority": "P1",
    "phase": "EXTERNO",
    "section": "social",
    "name": "Instagram (API Graph)",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": true,
    "urls": [
      "https://developers.facebook.com/docs/instagram-platform"
    ],
    "text": "libera publicar e ver métricas de conta Profissional ligada a uma Página do Facebook. Acesso OAuth. Onde: https://developers.facebook.com/docs/instagram-platform .  permissões e revisão do app."
  },
  {
    "code": "NP-INT-076",
    "priority": "P1",
    "phase": "EXTERNO",
    "section": "social",
    "name": "Facebook Páginas",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": true,
    "urls": [
      "https://developers.facebook.com"
    ],
    "text": "libera publicar e ver métricas da Página. Acesso OAuth. Onde: https://developers.facebook.com . ."
  },
  {
    "code": "NP-INT-077",
    "priority": "P1",
    "phase": "EXTERNO",
    "section": "social",
    "name": "TikTok (publicação de conteúdo)",
    "accessKind": "aprovacao",
    "access": "Aprovação + OAuth",
    "confirmDoc": false,
    "urls": [
      "https://developers.tiktok.com"
    ],
    "text": "libera enviar vídeos. Acesso Aprovação + OAuth. Limite conhecido: apps não auditados podem ficar limitados a vídeo privado. Onde: https://developers.tiktok.com ."
  },
  {
    "code": "NP-INT-078",
    "priority": "P2",
    "phase": "EXTERNO",
    "section": "social",
    "name": "Pinterest (orgânico)",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": false,
    "urls": [
      "https://developers.pinterest.com"
    ],
    "text": "libera criar pins. Acesso OAuth. Onde: https://developers.pinterest.com ."
  },
  {
    "code": "NP-INT-079",
    "priority": "P3",
    "phase": "EXTERNO",
    "section": "social",
    "name": "LinkedIn (páginas)",
    "accessKind": "aprovacao",
    "access": "Aprovação + OAuth",
    "confirmDoc": false,
    "urls": [
      "https://developer.linkedin.com"
    ],
    "text": "libera publicar em páginas. Acesso Aprovação + OAuth. Onde: https://developer.linkedin.com ."
  },
  {
    "code": "NP-INT-080",
    "priority": "P3",
    "phase": "EXTERNO",
    "section": "social",
    "name": "Threads",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": true,
    "urls": [
      "https://developers.facebook.com/docs/threads"
    ],
    "text": "libera publicar e ver métricas. Acesso OAuth. Onde: https://developers.facebook.com/docs/threads . ."
  },
  {
    "code": "NP-INT-081",
    "priority": "P3",
    "phase": "EM BREVE",
    "section": "social",
    "name": "X (Twitter)",
    "accessKind": "em_breve",
    "access": "Chave paga",
    "confirmDoc": true,
    "urls": [
      "https://developer.x.com"
    ],
    "text": "libera publicar. Acesso Chave paga. Onde: https://developer.x.com .  o custo atual; cartão visível como \"Em breve\"."
  },
  {
    "code": "NP-INT-082",
    "priority": "P0",
    "phase": "AGORA",
    "section": "ia",
    "name": "IA integrada da Lovable",
    "accessKind": "sem_credencial",
    "access": "Sem credencial",
    "confirmDoc": false,
    "urls": [],
    "text": "alimenta a Ninja AI sem chave extra, se estiver disponível. Acesso Sem credencial. Dizer ao Mm o nome exato da integração e onde ativar.",
    "appRoute": {
      "to": "/conversa-ia",
      "label": "Ninja AI"
    }
  },
  {
    "code": "NP-INT-083",
    "priority": "P2",
    "phase": "AGORA",
    "section": "ia",
    "name": "OpenAI",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": false,
    "urls": [
      "https://platform.openai.com"
    ],
    "text": "alternativa para a Ninja AI, transcrição e legendas. Acesso Chave. Onde: https://platform.openai.com ."
  },
  {
    "code": "NP-INT-084",
    "priority": "P2",
    "phase": "AGORA",
    "section": "ia",
    "name": "Anthropic (Claude)",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": false,
    "urls": [
      "https://console.anthropic.com"
    ],
    "text": "alternativa para a Ninja AI. Acesso Chave. Onde: https://console.anthropic.com ."
  },
  {
    "code": "NP-INT-085",
    "priority": "P2",
    "phase": "AGORA",
    "section": "ia",
    "name": "Google Gemini",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": false,
    "urls": [
      "https://aistudio.google.com"
    ],
    "text": "alternativa para a Ninja AI. Acesso Chave. Onde: https://aistudio.google.com ."
  },
  {
    "code": "NP-INT-086",
    "priority": "P2",
    "phase": "AGORA",
    "section": "ia",
    "name": "ElevenLabs",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": false,
    "urls": [
      "https://elevenlabs.io"
    ],
    "text": "libera narração de voz para vídeos e anúncios. Acesso Chave. Onde: https://elevenlabs.io ."
  },
  {
    "code": "NP-INT-087",
    "priority": "P1",
    "phase": "AGORA",
    "section": "ia",
    "name": "Tradução",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": false,
    "urls": [
      "https://www.deepl.com/pro-api",
      "https://cloud.google.com/translate"
    ],
    "text": "DeepL ou Google Cloud Translation. Libera traduzir oferta, anúncio e página para o idioma de cada país. Acesso Chave. Onde: https://www.deepl.com/pro-api e https://cloud.google.com/translate ."
  },
  {
    "code": "NP-INT-088",
    "priority": "P1",
    "phase": "AGORA",
    "section": "ia",
    "name": "Banco de mídia livre",
    "accessKind": "chave",
    "access": "Chave grátis",
    "confirmDoc": false,
    "urls": [
      "https://www.pexels.com/api",
      "https://pixabay.com/api/docs",
      "https://unsplash.com/developers"
    ],
    "text": "Pexels, Pixabay e Unsplash. Libera fotos e vídeos de licença livre no Editor, com o crédito do autor quando exigido. Acesso Chave grátis. Onde: https://www.pexels.com/api , https://pixabay.com/api/docs , https://unsplash.com/developers ."
  },
  {
    "code": "NP-INT-089",
    "priority": "P3",
    "phase": "EM BREVE",
    "section": "ia",
    "name": "Geração de imagem por IA",
    "accessKind": "em_breve",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "NÃO construir agora (decisão do Mm pendente). Cartão \"Em breve\"."
  },
  {
    "code": "NP-INT-090",
    "priority": "P0",
    "phase": "AGORA",
    "section": "infra",
    "name": "Supabase (banco, login, funções)",
    "accessKind": "sem_credencial",
    "access": "Sem credencial extra",
    "confirmDoc": false,
    "urls": [],
    "text": "já é a base; mostrar o estado, as funções publicadas e os segredos existentes (só nomes). Acesso Sem credencial extra.",
    "appRoute": {
      "to": "/diagnostico",
      "label": "Diagnóstico"
    }
  },
  {
    "code": "NP-INT-091",
    "priority": "P1",
    "phase": "AGORA",
    "section": "infra",
    "name": "GitHub",
    "accessKind": "oauth",
    "access": "OAuth",
    "confirmDoc": false,
    "urls": [],
    "text": "libera versionar o código e restaurar versões. Acesso OAuth. Preferir o conector nativo da Lovable, se existir."
  },
  {
    "code": "NP-INT-092",
    "priority": "P1",
    "phase": "AGORA",
    "section": "infra",
    "name": "Cloudflare",
    "accessKind": "chave",
    "access": "Chave (token de API com escopo mínimo)",
    "confirmDoc": false,
    "urls": [
      "https://dash.cloudflare.com"
    ],
    "text": "libera DNS, domínio e proteção. Acesso Chave (token de API com escopo mínimo). Onde: https://dash.cloudflare.com . Domínio e hospedagem nunca são descritos como gratuitos."
  },
  {
    "code": "NP-INT-093",
    "priority": "P1",
    "phase": "AGORA",
    "section": "infra",
    "name": "Cloudflare Turnstile ou reCAPTCHA",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": false,
    "urls": [
      "https://developers.cloudflare.com/turnstile",
      "https://www.google.com/recaptcha/admin"
    ],
    "text": "protege formulários de lead contra robô. Acesso Chave. Onde: https://developers.cloudflare.com/turnstile e https://www.google.com/recaptcha/admin ."
  },
  {
    "code": "NP-INT-094",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "infra",
    "name": "Monitoramento",
    "accessKind": "chave",
    "access": "Chave",
    "confirmDoc": false,
    "urls": [
      "https://uptimerobot.com",
      "https://sentry.io"
    ],
    "text": "UptimeRobot e Sentry. Libera aviso quando o site cai e erros no código. Acesso Chave. Onde: https://uptimerobot.com e https://sentry.io ."
  },
  {
    "code": "NP-INT-095",
    "priority": "P1",
    "phase": "AGORA",
    "section": "infra",
    "name": "API pública da Ninja Promax",
    "accessKind": "chave",
    "access": "Chave própria",
    "confirmDoc": false,
    "urls": [],
    "text": "chaves npk_<live|test>_<prefixo>_<segredo> (hash e prefixo guardados; valor completo aparece uma vez), com escopos e limite por chave. Acesso Chave própria.",
    "appRoute": {
      "to": "/api-keys",
      "label": "Chaves de API"
    }
  },
  {
    "code": "NP-INT-096",
    "priority": "P1",
    "phase": "AGORA",
    "section": "infra",
    "name": "Webhooks de saída",
    "accessKind": "webhook",
    "access": "Webhook",
    "confirmDoc": false,
    "urls": [],
    "text": "a plataforma avisa outros sistemas (venda, alerta, conexão vencida) com assinatura HMAC e nova tentativa com espera crescente. Acesso Webhook."
  },
  {
    "code": "NP-INT-097",
    "priority": "P0",
    "phase": "AGORA",
    "section": "regras",
    "name": "Regra 097",
    "accessKind": "regra",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "Todo cartão tem o botão certo para o tipo de acesso (Conectar com OAuth, Colar chave, Gerar URL do webhook, Ativar fonte, Abrir busca e Registrar, Ver pedido de acesso) mais Testar agora, Desconectar com confirmação, Ver detalhes e Como conectar."
  },
  {
    "code": "NP-INT-098",
    "priority": "P0",
    "phase": "AGORA",
    "section": "regras",
    "name": "Regra 098",
    "accessKind": "regra",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "Todo cartão OAuth mostra os endereços de retorno exatos (publicado e visualização) com botão Copiar, e diz qual app de desenvolvedor o Mm precisa criar."
  },
  {
    "code": "NP-INT-099",
    "priority": "P0",
    "phase": "AGORA",
    "section": "regras",
    "name": "Regra 099",
    "accessKind": "regra",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "Toda falha mostra causa, próximo passo, código técnico e Copiar detalhes do erro, sem segredo; nunca só \"tente novamente\".",
    "appRoute": {
      "to": "/diagnostico/conexoes",
      "label": "Testar conexões"
    }
  },
  {
    "code": "NP-INT-100",
    "priority": "P0",
    "phase": "AGORA",
    "section": "regras",
    "name": "Regra 100",
    "accessKind": "regra",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "O painel \"O que falta eu fazer\" lê este catálogo e mostra, por conexão, o site, o que clicar, o que copiar, onde colar e a caixa \"feito\".",
    "appRoute": {
      "to": "/integrations",
      "label": "O que falta eu fazer"
    }
  },
  {
    "code": "NP-INT-101",
    "priority": "P1",
    "phase": "AGORA",
    "section": "regras",
    "name": "Regra 101",
    "accessKind": "regra",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "A tela Segredos do projeto lista, por integração, os NOMES de segredo exigidos e se existem (sim ou não), sem nunca mostrar valor.",
    "appRoute": {
      "to": "/integrations",
      "label": "Segredos do projeto"
    }
  },
  {
    "code": "NP-INT-102",
    "priority": "P1",
    "phase": "AGORA",
    "section": "regras",
    "name": "Regra 102",
    "accessKind": "regra",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "Cada conexão tem cadência e cota visíveis (por exemplo YouTube 10.000 unidades por dia) e para sozinha ao esgotar a cota, marcando \"Cota esgotada\" até o dia seguinte."
  },
  {
    "code": "NP-INT-103",
    "priority": "P1",
    "phase": "AGORA",
    "section": "regras",
    "name": "Regra 103",
    "accessKind": "regra",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "Cada dado que entra por uma conexão grava source, source_type, collected_at, updated_at, confidence e methodology e leva o selo OBSERVADO; dado de webhook leva também o identificador do evento para deduplicar."
  },
  {
    "code": "NP-INT-104",
    "priority": "P2",
    "phase": "DEPOIS",
    "section": "regras",
    "name": "Regra 104",
    "accessKind": "regra",
    "access": "",
    "confirmDoc": false,
    "urls": [],
    "text": "Se um serviço aparecer neste catálogo sem API pública confirmada, o cartão fica como Assistido ou Aprovação, nunca como \"Conectado\"."
  }
];
