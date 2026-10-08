import { buildMetaAdLibraryQuery, type MetaOfferCandidate, type MetaOfferMiningFilters } from "./meta-offer-mining";

export type MetaOfferMiningServerConfig = { accessToken: string; graphApiVersion: string };

export function createMetaOfferMiningProvider(config: MetaOfferMiningServerConfig) {
  const baseUrl = `https://graph.facebook.com/${config.graphApiVersion}`;
  return {
    async search(filters: MetaOfferMiningFilters): Promise<MetaOfferCandidate[]> {
      if (!config.accessToken.trim()) throw new Error("Meta Ad Library authorization is required");
      const url = new URL(`${baseUrl}/ads_archive`);
      const params = buildMetaAdLibraryQuery(filters);
      params.set("access_token", config.accessToken);
      params.set("ad_type", filters.adType);
      for (const [key, value] of params) url.searchParams.set(key, value);
      const response = await fetch(url);
      const body = await response.json() as { data?: Array<Record<string, unknown>>; error?: { message?: string } };
      if (!response.ok) throw new Error(body.error?.message ?? `Meta Ad Library request failed (${response.status})`);
      return (body.data ?? []).flatMap((row) => {
        const libraryId = typeof row.id === "string" ? row.id : "";
        if (!libraryId) return [];
        return [{
          libraryId,
          ...(typeof row.page_name === "string" ? { pageName: row.page_name } : {}),
          ...(typeof row.page_id === "string" ? { pageId: row.page_id } : {}),
          creativeBodies: Array.isArray(row.ad_creative_bodies) ? row.ad_creative_bodies.filter((v): v is string => typeof v === "string") : [],
          captions: Array.isArray(row.ad_creative_link_captions) ? row.ad_creative_link_captions.filter((v): v is string => typeof v === "string") : [],
          creativeLinkTitles: Array.isArray(row.ad_creative_link_titles) ? row.ad_creative_link_titles.filter((v): v is string => typeof v === "string") : [],
          platforms: Array.isArray(row.publisher_platforms) ? row.publisher_platforms.filter((v): v is string => typeof v === "string") : [],
          ...(typeof row.ad_delivery_start_time === "string" ? { deliveryStart: row.ad_delivery_start_time } : {}),
          ...(typeof row.ad_delivery_stop_time === "string" ? { deliveryStop: row.ad_delivery_stop_time } : {}),
          ...(typeof row.ad_snapshot_url === "string" ? { snapshotUrl: row.ad_snapshot_url } : {}),
          ...(filters.mediaType && filters.mediaType !== "ALL" ? { mediaType: filters.mediaType } : {}),
        }];
      });
    },
    async readiness(): Promise<{ connected: boolean; message: string }> {
      return config.accessToken.trim()
        ? { connected: true, message: "Token presente; a autorização será confirmada pela chamada oficial." }
        : { connected: false, message: "Meta Ad Library não conectada." };
    },
  };
}
