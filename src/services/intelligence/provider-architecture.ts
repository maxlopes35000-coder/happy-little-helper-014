import { freshness, type RadarSource } from "@/services/radar/sources";

/**
 * Arquitetura Universal de Provedores (Etapas 1 e 2 — NINJA PROMAX).
 * Regra: nenhuma fonte é marcada "conectada_funcionando" sem coleta real bem-sucedida e dados válidos.
 */
export type ProviderAuditStatus =
  | "conectada_funcionando"
  | "configurada_sem_dados"
  | "parcialmente_funcional"
  | "sem_credenciais"
  | "dependente_aprovacao"
  | "indisponivel_descontinuada";

export type ProviderQualityTier =
  | "observado_verificado"
  | "estimado_oficial"
  | "contexto_macro"
  | "manual_declarado"
  | "sem_evidencia";

export type ProviderAuthKind = "publica_sem_chave" | "connector_oauth" | "api_key_servidor" | "oauth_servidor" | "webhook_assinado" | "assistido_manual";

export type ProviderAdapterSpec = {
  id: string;
  radarSlug?: string;
  name: string;
  category: "busca" | "video" | "publicidade" | "analytics_seo" | "marketplace" | "infoprodutos" | "contexto" | "inteligencia_competitiva";
  authKind: ProviderAuthKind;
  secretNames: readonly string[];
  connectorId?: string;
  cacheTtlMinutes: number;
  qualityTier: ProviderQualityTier;
  supportsCommercialAutomation: boolean;
  requiresExternalApproval: boolean;
  availabilityNote: string;
  docUrl: string | null;
};

export type ProviderAuditRecord = {
  spec: ProviderAdapterSpec;
  status: ProviderAuditStatus;
  syncState: "sincronizada" | "desatualizada" | "aguardando_coleta" | "erro" | "sem_coletor";
  lastUpdatedAt: string | null;
  cadenceMinutes: number | null;
  dailyQuota: number | null;
  quotaUsedToday: number;
  quotaUnit: string | null;
  rowsObserved: number;
  lastError: string | null;
  reason: string;
};

export const AUDIT_STATUS_LABEL: Record<ProviderAuditStatus, string> = {
  conectada_funcionando: "Conectada e funcionando",
  configurada_sem_dados: "Configurada, mas sem dados",
  parcialmente_funcional: "Parcialmente funcional",
  sem_credenciais: "Sem credenciais",
  dependente_aprovacao: "Dependente de aprovação externa",
  indisponivel_descontinuada: "Indisponível ou descontinuada",
};

export const UNIVERSAL_PROVIDER_REGISTRY: readonly ProviderAdapterSpec[] = [
  { id: "google_ads_planejador", radarSlug: "google_ads_planejador", name: "Google Ads (Keyword Planner)", category: "busca", authKind: "connector_oauth", secretNames: ["LOVABLE_API_KEY", "GOOGLE_ADS_API_KEY"], connectorId: "google_ads", cacheTtlMinutes: 1440, qualityTier: "estimado_oficial", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Média mensal 12m via API oficial (somente leitura; não cria anúncios).", docUrl: "https://developers.google.com/google-ads/api" },
  { id: "google_trends_rss", radarSlug: "google_trends_rss", name: "Google Trends (Feed Oficial)", category: "busca", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 60, qualityTier: "manual_declarado", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Feed público oficial de buscas em alta em 20 países (faixa mínima de interesse).", docUrl: "https://trends.google.com" },
  { id: "google_trends_api", radarSlug: "google_trends_api", name: "Google Trends API (Alpha)", category: "busca", authKind: "oauth_servidor", secretNames: [], cacheTtlMinutes: 720, qualityTier: "sem_evidencia", supportsCommercialAutomation: false, requiresExternalApproval: true, availabilityNote: "API oficial em acesso fechado (alpha) mediante aprovação do Google.", docUrl: "https://developers.google.com/search/blog/2025/07/trends-api" },
  { id: "youtube_populares", radarSlug: "youtube_populares", name: "YouTube Data API v3", category: "video", authKind: "api_key_servidor", secretNames: ["YOUTUBE_API_KEY"], cacheTtlMinutes: 60, qualityTier: "observado_verificado", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Vídeos populares em 10 países; cota diária 10.000 unidades.", docUrl: "https://developers.google.com/youtube/v3" },
  { id: "wikimedia_interesse", radarSlug: "wikimedia_interesse", name: "Wikimedia Pageviews", category: "contexto", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 720, qualityTier: "observado_verificado", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Assuntos mais lidos por país (atraso padrão de 2 dias da Wikimedia).", docUrl: "https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/" },
  { id: "banco_mundial", radarSlug: "banco_mundial", name: "Banco Mundial (Contexto Macro)", category: "contexto", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 10080, qualityTier: "contexto_macro", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "PIB per capita e % da população online em 216 países.", docUrl: "https://datahelpdesk.worldbank.org/knowledgebase/articles/889392" },
  { id: "ibge_sidra_populacao", radarSlug: "ibge_sidra_populacao", name: "IBGE SIDRA — população municipal", category: "contexto", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 10080, qualityTier: "estimado_oficial", supportsCommercialAutomation: false, requiresExternalApproval: false, availabilityNote: "Estimativa anual de população residente por município (tabela 6579, variável 9324); contexto territorial, não demanda.", docUrl: "https://sidra.ibge.gov.br/tabela/6579" },
  { id: "bcb_sgs_contexto", radarSlug: "bcb_sgs_contexto", name: "Banco Central — SGS macroeconômico", category: "contexto", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 1440, qualityTier: "contexto_macro", supportsCommercialAutomation: false, requiresExternalApproval: false, availabilityNote: "Câmbio USD/BRL e IPCA nacional via séries oficiais SGS 1, 433 e 4447; não mede demanda.", docUrl: "https://dadosabertos.bcb.gov.br/dataset/1-taxa-de-cambio---livre---dolar-americano-venda---diario" },
  { id: "nager_feriados", radarSlug: "nager_feriados", name: "Nager.Date (Feriados/Sazonalidade)", category: "contexto", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 1440, qualityTier: "observado_verificado", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Calendário oficial de feriados por país para janelas sazonais.", docUrl: "https://date.nager.at/Api" },
  { id: "search_console", radarSlug: "search_console", name: "Google Search Console", category: "analytics_seo", authKind: "connector_oauth", secretNames: ["GOOGLE_SEARCH_CONSOLE_API_KEY"], connectorId: "google_search_console", cacheTtlMinutes: 720, qualityTier: "sem_evidencia", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Conector vinculado ao projeto; coletor automático no Radar ainda planejado.", docUrl: "https://developers.google.com/webmaster-tools" },
  { id: "ga4", name: "Google Analytics 4 (GA4)", category: "analytics_seo", authKind: "connector_oauth", secretNames: ["GOOGLE_ANALYTICS_API_KEY"], connectorId: "google_analytics", cacheTtlMinutes: 360, qualityTier: "sem_evidencia", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Conector vinculado ao projeto; sincronização de eventos/propriedade ainda sem dados.", docUrl: "https://developers.google.com/analytics/devguides/reporting/data/v1" },
  { id: "meta_ads", radarSlug: "meta_biblioteca_api", name: "Meta Ads & Ad Library API", category: "publicidade", authKind: "oauth_servidor", secretNames: ["META_AD_LIBRARY_TOKEN"], cacheTtlMinutes: 720, qualityTier: "manual_declarado", supportsCommercialAutomation: false, requiresExternalApproval: true, availabilityNote: "Sem token configurado; API da Biblioteca não cobre anúncios comerciais no BR (modo assistido disponível).", docUrl: "https://www.facebook.com/ads/library/api/" },
  { id: "tiktok_creative_center", radarSlug: "tiktok_creative_center", name: "TikTok & Creative Center", category: "video", authKind: "assistido_manual", secretNames: [], cacheTtlMinutes: 0, qualityTier: "manual_declarado", supportsCommercialAutomation: false, requiresExternalApproval: true, availabilityNote: "Research API restrita a uso acadêmico; coleta comercial apenas em modo assistido manual.", docUrl: "https://developers.tiktok.com" },
  { id: "ml_tendencias", radarSlug: "ml_tendencias", name: "Mercado Livre (Tendências)", category: "marketplace", authKind: "oauth_servidor", secretNames: ["MERCADOLIVRE_CLIENT_ID", "MERCADOLIVRE_CLIENT_SECRET"], cacheTtlMinutes: 360, qualityTier: "sem_evidencia", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Coletor pronto para 7 países LATAM; aguardando Client ID e Client Secret.", docUrl: "https://developers.mercadolivre.com.br" },
  { id: "amazon_afiliados", radarSlug: "amazon_afiliados", name: "Amazon Associados (PA-API)", category: "marketplace", authKind: "oauth_servidor", secretNames: [], cacheTtlMinutes: 720, qualityTier: "manual_declarado", supportsCommercialAutomation: false, requiresExternalApproval: true, availabilityNote: "Exige aprovação no programa de Associados e vendas mínimas qualificadas.", docUrl: "https://webservices.amazon.com/paapi5/documentation/" },
  { id: "shopee_afiliados", radarSlug: "shopee_afiliados", name: "Shopee Afiliados", category: "marketplace", authKind: "oauth_servidor", secretNames: [], cacheTtlMinutes: 720, qualityTier: "manual_declarado", supportsCommercialAutomation: false, requiresExternalApproval: true, availabilityNote: "Depende de aprovação oficial no programa de afiliados.", docUrl: "https://affiliate.shopee.com.br" },
  { id: "shopify", name: "Shopify", category: "marketplace", authKind: "oauth_servidor", secretNames: [], cacheTtlMinutes: 360, qualityTier: "sem_evidencia", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Sem loja/credenciais conectadas ao projeto.", docUrl: "https://shopify.dev/docs/api" },
  { id: "hotmart_mercado", radarSlug: "hotmart_mercado", name: "Hotmart", category: "infoprodutos", authKind: "webhook_assinado", secretNames: [], cacheTtlMinutes: 0, qualityTier: "manual_declarado", supportsCommercialAutomation: false, requiresExternalApproval: false, availabilityNote: "Webhooks de vendas próprias suportados; vitrine/ranking de mercado só em modo assistido.", docUrl: "https://developers.hotmart.com" },
  { id: "semrush", name: "Semrush", category: "inteligencia_competitiva", authKind: "connector_oauth", secretNames: ["SEMRUSH_API_KEY"], connectorId: "semrush", cacheTtlMinutes: 1440, qualityTier: "sem_evidencia", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Conector oficial OAuth disponível na plataforma, ainda não vinculado ao projeto.", docUrl: "https://custom-integrations.custom.semrush.com/docs/oauth" },
  { id: "similarweb", name: "Similarweb", category: "inteligencia_competitiva", authKind: "api_key_servidor", secretNames: ["SIMILARWEB_API_KEY"], cacheTtlMinutes: 1440, qualityTier: "sem_evidencia", supportsCommercialAutomation: false, requiresExternalApproval: true, availabilityNote: "Sem credencial/contrato corporativo configurado; sem scraping.", docUrl: "https://developers.similarweb.com" },
  { id: "ahrefs", name: "Ahrefs", category: "inteligencia_competitiva", authKind: "api_key_servidor", secretNames: ["AHREFS_API_KEY"], cacheTtlMinutes: 1440, qualityTier: "sem_evidencia", supportsCommercialAutomation: false, requiresExternalApproval: true, availabilityNote: "API v3 exige plano Enterprise/chave oficial; sem credencial configurada.", docUrl: "https://docs.ahrefs.com" },
  { id: "openseo", name: "OpenSEO / SEO Público", category: "inteligencia_competitiva", authKind: "api_key_servidor", secretNames: [], cacheTtlMinutes: 1440, qualityTier: "sem_evidencia", supportsCommercialAutomation: false, requiresExternalApproval: false, availabilityNote: "Sem provedor oficial configurado no projeto.", docUrl: null },
  { id: "vidiq", name: "vidIQ", category: "video", authKind: "assistido_manual", secretNames: [], cacheTtlMinutes: 0, qualityTier: "sem_evidencia", supportsCommercialAutomation: false, requiresExternalApproval: true, availabilityNote: "Não oferece API pública aberta para integração comercial direta.", docUrl: null },
  { id: "gdelt_news", radarSlug: "gdelt_news", name: "GDELT DOC 2.0 (Notícias globais)", category: "contexto", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 30, qualityTier: "sem_evidencia", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "API pública sem chave; coletor implementado para cobertura editorial global de comércio eletrônico/varejo, com cadência conservadora. Sinal contextual, não mede procura por produto nem vendas. Uso comercial com atribuição e link ao GDELT; depende da primeira coleta real para ser considerado funcionando.", docUrl: "https://www.gdeltproject.org/data.html" },
  { id: "reddit_data_api", name: "Reddit Data API", category: "contexto", authKind: "oauth_servidor", secretNames: ["REDDIT_CLIENT_ID", "REDDIT_CLIENT_SECRET"], cacheTtlMinutes: 120, qualityTier: "manual_declarado", supportsCommercialAutomation: false, requiresExternalApproval: true, availabilityNote: "OAuth obrigatório; uso comercial em produto monetizado exige permissão/contrato do Reddit. Não conectar nem coletar até aprovação. Coletor ainda não implementado.", docUrl: "https://support.reddithelp.com/hc/en-us/articles/14945211791892-Developer-Platform-Accessing-Reddit-Data" },
  { id: "ebay_browse", name: "eBay Browse API", category: "marketplace", authKind: "oauth_servidor", secretNames: ["EBAY_CLIENT_ID", "EBAY_CLIENT_SECRET"], cacheTtlMinutes: 360, qualityTier: "sem_evidencia", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Exige conta no Developers Program e chave de aplicação; limites e licença dependem do endpoint. Coletor ainda não implementado.", docUrl: "https://developer.ebay.com/api-docs/buy/browse/overview.html" },
  { id: "ibge_sidra", name: "IBGE SIDRA", category: "contexto", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 1440, qualityTier: "contexto_macro", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Adaptador/parser inicial no código; integração de coleta e persistência ainda pendente. Estatísticas oficiais brasileiras, sem equivalência com buscas ou vendas.", docUrl: "https://apisidra.ibge.gov.br/" },
  { id: "ibge_localidades", name: "IBGE Localidades", category: "contexto", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 10080, qualityTier: "observado_verificado", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Adaptador/parser inicial no código; integração de coleta e persistência ainda pendente. Cadastro geográfico oficial.", docUrl: "https://servicodados.ibge.gov.br/api/docs/" },
  { id: "bcb_sgs", name: "Banco Central SGS", category: "contexto", authKind: "publica_sem_chave", secretNames: [], cacheTtlMinutes: 1440, qualityTier: "contexto_macro", supportsCommercialAutomation: true, requiresExternalApproval: false, availabilityNote: "Adaptador/parser inicial no código; integração de coleta e persistência ainda pendente. Séries econômicas brasileiras, não demanda por produto.", docUrl: "https://dadosabertos.bcb.gov.br/" },
];

export function classifyProviderStatus(input: {
  spec: ProviderAdapterSpec;
  liveSource?: RadarSource | null;
  rowsObserved?: number;
  connectorLinked?: boolean;
  hasRequiredSecrets?: boolean;
  now?: Date;
}): ProviderAuditRecord {
  const { spec, liveSource, now = new Date() } = input;
  const rowsObserved = Math.max(0, input.rowsObserved ?? 0);
  const lastUpdatedAt = liveSource?.last_ok_at ?? null;
  const cadenceMinutes = liveSource?.cadence_minutes ?? (spec.cacheTtlMinutes || null);
  const hasValidLastOk = Boolean(lastUpdatedAt && Number.isFinite(Date.parse(lastUpdatedAt)));
  const f = freshness({ lastCollectedAt: lastUpdatedAt, cadenceMinutes, sourceSlug: spec.radarSlug, now });

  const base = {
    spec,
    lastUpdatedAt,
    cadenceMinutes,
    dailyQuota: liveSource?.daily_quota ?? null,
    quotaUsedToday: liveSource?.quota_used_today ?? 0,
    quotaUnit: liveSource?.quota_unit ?? null,
    rowsObserved,
    lastError: liveSource?.last_error ?? null,
  };

  if (liveSource?.state === "conectada" && hasValidLastOk && rowsObserved > 0) {
    const stale = f.state === "desatualizado";
    return {
      ...base,
      status: stale ? "parcialmente_funcional" : "conectada_funcionando",
      syncState: stale ? "desatualizada" : "sincronizada",
      reason: stale
        ? `Coleta real registrada (${rowsObserved} linhas), mas acima do dobro da cadência.`
        : `Coleta oficial verificada com ${rowsObserved.toLocaleString("pt-BR")} registro(s).`,
    };
  }

  if (liveSource?.state === "erro" || liveSource?.state === "expirada" || liveSource?.state === "cota_esgotada") {
    return {
      ...base,
      status: rowsObserved > 0 ? "parcialmente_funcional" : "configurada_sem_dados",
      syncState: "erro",
      reason: liveSource.last_error ?? "Fonte retornou erro ou limite na última execução.",
    };
  }

  if (spec.authKind === "publica_sem_chave" && liveSource?.collector_status === "pronto") {
    return {
      ...base,
      status: "configurada_sem_dados",
      syncState: "aguardando_coleta",
      reason: "Coletor público disponível no código; aguardando primeira coleta real e linhas válidas.",
    };
  }

  if (spec.authKind === "publica_sem_chave" && !liveSource?.collector_status) {
    return {
      ...base,
      status: "configurada_sem_dados",
      syncState: "sem_coletor",
      reason: "Fonte pública identificada; integração/coletor ainda não foi implementado no Radar.",
    };
  }

  if (input.connectorLinked || input.hasRequiredSecrets) {
    return {
      ...base,
      status: "configurada_sem_dados",
      syncState: liveSource?.collector_status === "pronto" ? "aguardando_coleta" : "sem_coletor",
      reason: liveSource?.collector_status === "pronto"
        ? "Credencial/conector presente, mas ainda sem linhas válidas coletadas."
        : "Conector vinculado ao projeto, porém sem coletor automático ativo nesta camada.",
    };
  }

  if (spec.authKind === "assistido_manual" && !spec.supportsCommercialAutomation) {
    return {
      ...base,
      status: "indisponivel_descontinuada",
      syncState: "sem_coletor",
      reason: spec.availabilityNote,
    };
  }

  if (spec.requiresExternalApproval || liveSource?.kind === "aprovacao") {
    return {
      ...base,
      status: "dependente_aprovacao",
      syncState: "sem_coletor",
      reason: spec.availabilityNote,
    };
  }

  return {
    ...base,
    status: "sem_credenciais",
    syncState: liveSource?.collector_status === "pronto" ? "aguardando_coleta" : "sem_coletor",
    reason: spec.secretNames.length
      ? `Aguardando credenciais no servidor: ${spec.secretNames.join(", ")}.`
      : spec.availabilityNote,
  };
}

export function summarizeProviderAudit(records: readonly ProviderAuditRecord[]) {
  const counts: Record<ProviderAuditStatus, number> = {
    conectada_funcionando: 0,
    configurada_sem_dados: 0,
    parcialmente_funcional: 0,
    sem_credenciais: 0,
    dependente_aprovacao: 0,
    indisponivel_descontinuada: 0,
  };
  for (const r of records) counts[r.status] += 1;
  return { total: records.length, counts };
}