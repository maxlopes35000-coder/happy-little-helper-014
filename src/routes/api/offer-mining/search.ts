import { createFileRoute } from "@tanstack/react-router";
import { createMetaOfferMiningProvider } from "@/services/meta-offer-mining.server";
import { buildOfferFingerprint, buildStructuredAdAnalysis, classifySaturation, normalizeSaturationConfig } from "@/services/meta-ad-library-intelligence";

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
    };
    const token = process.env.META_AD_LIBRARY_ACCESS_TOKEN;
    if (!token) {
      return Response.json({
        evidenceStatus: "OBSERVADO",
        connected: false,
        message: "Meta Ad Library aguardando autorização do servidor. Nenhum anúncio foi inventado.",
        offers: [],
      }, { status: 200 });
    }

    const filters = {
      searchTerms: body.searchTerms ?? "",
      country: body.country ?? "BR",
      activeStatus: body.activeStatus ?? "ACTIVE",
      adType: body.adType ?? "ALL",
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
        sourceUrl: representative.snapshotUrl ?? null,
        observedAt: new Date().toISOString(),
        analysis,
        adReferences: group.map((item) => ({ libraryId: item.libraryId, snapshotUrl: item.snapshotUrl ?? null })),
      };
    });

    return Response.json({ evidenceStatus: "OBSERVADO", connected: true, config, offers });
  } catch (error) {
    return Response.json({ evidenceStatus: "OBSERVADO", connected: false, message: error instanceof Error ? error.message : "meta_ad_library_search_failed", offers: [] }, { status: 502 });
  }
}

export const Route = createFileRoute("/api/offer-mining/search")({
  server: { handlers: { POST: handler } },
});
