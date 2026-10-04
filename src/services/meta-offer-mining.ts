export type MetaOfferMiningFilters = {
  searchTerms: string;
  country: string;
  activeStatus: "ACTIVE" | "ALL" | "INACTIVE";
  adType: "ALL" | "EMPLOYMENT_ADS" | "FINANCIAL_PRODUCTS_AND_SERVICES_ADS" | "HOUSING_ADS" | "POLITICAL_AND_ISSUE_ADS";
  deliveryDateMin?: string;
  deliveryDateMax?: string;
};

export type MetaOfferCandidate = {
  libraryId: string;
  pageName?: string;
  pageId?: string;
  creativeBodies: string[];
  captions: string[];
  creativeLinkTitles: string[];
  platforms: string[];
  deliveryStart?: string;
  deliveryStop?: string;
  snapshotUrl?: string;
};

export type MetaOfferMiningReadiness = {
  configured: boolean;
  authorized: boolean;
  message: string;
};

/**
 * Provider boundary for Meta Ad Library research.
 * The browser must never receive a Meta access token. A server-side adapter
 * can call Meta's official API once the project has an authorized app/token.
 */
export function assessMetaOfferMiningReadiness(env: Record<string, string | undefined> = {}): MetaOfferMiningReadiness {
  const configured = Boolean(env["META_APP_ID"] && env["META_APP_SECRET"]);
  const authorized = Boolean(env["META_AD_LIBRARY_ACCESS_TOKEN"]);
  return {
    configured,
    authorized,
    message: authorized ? "API autorizada para pesquisa oficial" : configured ? "App configurado; autorização da API ainda não concluída" : "Configure o app Meta no servidor para habilitar a pesquisa oficial",
  };
}

export function buildMetaAdLibraryQuery(filters: MetaOfferMiningFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.searchTerms.trim()) params.set("search_terms", filters.searchTerms.trim());
  params.set("ad_reached_countries", JSON.stringify([filters.country]));
  params.set("ad_active_status", filters.activeStatus);
  params.set("ad_type", filters.adType);
  if (filters.deliveryDateMin) params.set("ad_delivery_date_min", filters.deliveryDateMin);
  if (filters.deliveryDateMax) params.set("ad_delivery_date_max", filters.deliveryDateMax);
  params.set("fields", ["id", "page_id", "page_name", "ad_creative_bodies", "ad_creative_link_captions", "ad_creative_link_titles", "publisher_platforms", "ad_delivery_start_time", "ad_delivery_stop_time", "ad_snapshot_url"].join(","));
  return params;
}

export function scoreOfferCandidate(candidate: MetaOfferCandidate): number {
  const text = [...candidate.creativeBodies, ...candidate.captions].join(" ").toLowerCase();
  const hooks = ["oferta", "desconto", "últimas", "limitado", "grátis", "resultado", "transformação", "agora", "garantia"];
  const hookScore = hooks.filter((term) => text.includes(term)).length * 7;
  const platformScore = Math.min(candidate.platforms.length, 3) * 5;
  const longevityScore = candidate.deliveryStart && candidate.deliveryStop ? 5 : 0;
  return Math.min(100, 35 + hookScore + platformScore + longevityScore);
}
