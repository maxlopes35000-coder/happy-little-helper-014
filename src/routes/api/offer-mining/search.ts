import { createFileRoute } from "@tanstack/react-router";
import { createMetaOfferMiningProvider } from "@/services/meta-offer-mining.server";
import { buildOfferFingerprint, buildStructuredAdAnalysis, classifySaturation, normalizeSaturationConfig } from "@/services/meta-ad-library-intelligence";
import { getLongevityLabel, scoreOfferCandidate } from "@/services/meta-offer-mining";
import { cacheKey, getNinjaCache, setNinjaCache } from "@/services/ninja-cache.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { getStoredAccessToken, listIntegrationConnections } from "@/services/integration-accounts.server";
import { publicAdLibraryUrl } from "@/services/ad-library-reference";

async function handler({ request }: { request: Request }) {
  if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  try {
    const body = await request.json() as {
      searchTerms?: string;
      country?: string;
      activeStatus?: "ACTIVE" | "ALL" | "INACTIVE";
      adType?: "ALL" | "EMPLOYMENT_ADS" | "FINANCIAL_PRODUCTS_AND_SERVICES_ADS" | "HOUSING_ADS" | "POLITICAL_AND_ISSUE_ADS";
      deliveryDateMin?: string;
      deliveryDateMax?: string;
      healthyMin?: number;
      healthyMax?: number;
      projectId?: string;
      mediaType?: "ALL" | "IMAGE" | "MEME" | "VIDEO" | "NONE";
      publisherPlatforms?: string[];
    };
    const authorization = request.headers.get("authorization") ?? "";
    const bearer = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
    let token = process.env.META_AD_LIBRARY_ACCESS_TOKEN?.trim() ?? "";

    if (body.projectId && bearer) {
      const { data: userData } = await supabaseAdmin.auth.getUser(bearer);
      if (userData.user) {
        const connections = await listIntegrationConnections(body.projectId, userData.user.id);
        const metaConnection = (connections as Array<Record<string, unknown>>).find(
          (item) => item.provider_id === "meta-ads" && item.status === "connected",
        );
        if (metaConnection?.id) {
          try {
            token = await getStoredAccessToken(String(metaConnection.id), body.projectId, userData.user.id);
          } catch {
            token = "";
          }
        }
      }
    }

    if (!token) {
      return Response.json({
        evidenceStatus: "OBSERVADO",
        connected: false,
        message: "Meta Ad Library aguardando autorização. Nenhum anúncio foi inventado.",
        setup: { metaAppConfigured: Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET) },
        offers: [],
      }, { status: 200 });
    }

    const cacheLookupKey = cacheKey({ projectId: body.projectId ?? "global", searchTerms: body.searchTerms ?? "", country: body.country ?? "BR", activeStatus: body.activeStatus ?? "ACTIVE", adType: body.adType ?? "ALL", mediaType: body.mediaType ?? "ALL", publisherPlatforms: body.publisherPlatforms ?? [], deliveryDateMin: body.deliveryDateMin ?? null, deliveryDateMax: body.deliveryDateMax ?? null, healthyMin: body.healthyMin ?? null, healthyMax: body.healthyMax ?? null });
    const cached = await getNinjaCache<{ evidenceStatus:string; connected:boolean; config:unknown; offers:unknown[] }>("global","offer-mining",cacheLookupKey);
    if (cached) return Response.json({ ...cached, cache: "HIT_OBSERVADO" }, { status: 200 });

    const filters = {
      searchTerms: body.searchTerms ?? "",
      country: body.country ?? "BR",
      activeStatus: body.activeStatus ?? "ACTIVE",
      adType: body.adType ?? "ALL",
      mediaType: body.mediaType ?? "ALL",
      publisherPlatforms: body.publisherPlatforms ?? [],
      ...(body.deliveryDateMin ? { deliveryDateMin: body.deliveryDateMin } : {}),
      ...(body.deliveryDateMax ? { deliveryDateMax: body.deliveryDateMax } : {}),
    } as const;

    const candidates = await createMetaOfferMiningProvider({
      accessToken: token,
      graphApiVersion: process.env.META_GRAPH_API_VERSION ?? "v25.0",
    }).search(filters);

    const config = normalizeSaturationConfig({ healthyMin: body.healthyMin, healthyMax: body.healthyMax });
    const groups = new Map<string, typeof candidates>();
    for (const candidate of candidates) {
      const key = buildOfferFingerprint({
        pageId: candidate.pageId,
        pageName: candidate.pageName,
        creativeLinkCaptions: candidate.captions,
        creativeLinkTitles: candidate.creativeLinkTitles,
      });
      const group = groups.get(key) ?? [];
      group.push(candidate);
      groups.set(key, group);
    }

    const offers = [...groups.entries()].map(([fingerprint, group]) => {
      const representative = group[0]!;
      const saturation = classifySaturation(new Set(group.map((item) => item.libraryId)).size, config);
      const analysis = buildStructuredAdAnalysis({
        creativeBodies: representative.creativeBodies,
        captions: representative.captions,
        platforms: representative.platforms,
        deliveryStart: representative.deliveryStart,
      });
      return {
        offerKey: fingerprint,
        offerName: representative.pageName ?? "Oferta observada",
        pageId: representative.pageId ?? null,
        activeDistinctAds: saturation.index,
        saturationLabel: saturation.label,
        saturationExplanation: saturation.explanation,
        saturationEvidence: "ESTIMADO — contagem própria da NINJA PROMAX a partir dos anúncios públicos retornados pela Meta Ad Library; não é métrica oficial da Meta.",
        source: "Meta Ad Library",
        // Public Ad Library page. The API snapshot URL embeds our access token, so it never leaves the server.
        sourceUrl: publicAdLibraryUrl(representative.libraryId),
        libraryId: representative.libraryId,
        deliveryStart: representative.deliveryStart ?? null,
        observedAt: new Date().toISOString(),
        ninjaScore: scoreOfferCandidate(representative, Date.now()),
        longevity: getLongevityLabel(representative, Date.now()),
        mediaType: representative.mediaType ?? null,
        platforms: representative.platforms ?? [],
        analysis,
        adReferences: group.map((item) => ({
          libraryId: item.libraryId,
          libraryUrl: publicAdLibraryUrl(item.libraryId),
          mediaType: item.mediaType ?? null,
          platforms: item.platforms ?? [],
        })),
      };
    });

    offers.sort((a, b) => (b.ninjaScore ?? 0) - (a.ninjaScore ?? 0));
    const responseBody = { evidenceStatus: "OBSERVADO", connected: true, config, rankingBasis: "ESTIMADO — longevidade observada, diversidade de plataformas e sinais textuais públicos; não representa ROAS, vendas ou performance oficial da Meta.", offers };
    await setNinjaCache({ scopeKey: "global", namespace: "offer-mining", key: cacheLookupKey, value: responseBody, ttlSeconds: 300, sourceUpdatedAt: new Date().toISOString() });
    return Response.json({ ...responseBody, cache: "MISS_OBSERVADO" });
  } catch (error) {
    return Response.json({ evidenceStatus: "OBSERVADO", connected: false, message: error instanceof Error ? error.message : "meta_ad_library_search_failed", offers: [] }, { status: 502 });
  }
}

export const Route = createFileRoute("/api/offer-mining/search")({
  server: { handlers: { POST: handler } },
});
