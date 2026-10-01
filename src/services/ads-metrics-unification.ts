export const ADS_METRIC_PROVIDERS = ["meta", "google", "tiktok"] as const;

export type AdsMetricProvider = (typeof ADS_METRIC_PROVIDERS)[number];

export type ObservedAdsMetrics = {
  provider: AdsMetricProvider;
  campaignId: string;
  impressions: number;
  clicks: number;
  conversions: number;
  spendCents: number;
  revenueCents: number;
  observedAt: string;
};

export type UnifiedAdsMetrics = {
  source: "OBSERVADO";
  campaigns: number;
  impressions: number;
  clicks: number;
  conversions: number;
  spendCents: number;
  revenueCents: number;
  cpcCents: number | null;
  cpaCents: number | null;
  roas: number | null;
  providers: AdsMetricProvider[];
  observedFrom: string | null;
  observedUntil: string | null;
};

function assertNonNegativeInteger(value: number, field: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${field} must be a non-negative integer`);
  }
}

function assertValidMetric(metric: ObservedAdsMetrics): void {
  if (!metric.campaignId.trim()) {
    throw new Error("campaignId is required");
  }

  if (!ADS_METRIC_PROVIDERS.includes(metric.provider)) {
    throw new Error("provider is not supported");
  }

  if (!metric.observedAt || Number.isNaN(Date.parse(metric.observedAt))) {
    throw new Error("observedAt must be a valid date");
  }

  assertNonNegativeInteger(metric.impressions, "impressions");
  assertNonNegativeInteger(metric.clicks, "clicks");
  assertNonNegativeInteger(metric.conversions, "conversions");
  assertNonNegativeInteger(metric.spendCents, "spendCents");
  assertNonNegativeInteger(metric.revenueCents, "revenueCents");

  if (metric.clicks > metric.impressions) {
    throw new Error("clicks cannot exceed impressions");
  }

  if (metric.conversions > metric.clicks) {
    throw new Error("conversions cannot exceed clicks");
  }
}

export function unifyObservedAdsMetrics(
  metrics: readonly ObservedAdsMetrics[],
): UnifiedAdsMetrics {
  metrics.forEach(assertValidMetric);

  if (metrics.length === 0) {
    return {
      source: "OBSERVADO",
      campaigns: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      spendCents: 0,
      revenueCents: 0,
      cpcCents: null,
      cpaCents: null,
      roas: null,
      providers: [],
      observedFrom: null,
      observedUntil: null,
    };
  }

  const totals = metrics.reduce(
    (accumulator, metric) => ({
      impressions: accumulator.impressions + metric.impressions,
      clicks: accumulator.clicks + metric.clicks,
      conversions: accumulator.conversions + metric.conversions,
      spendCents: accumulator.spendCents + metric.spendCents,
      revenueCents: accumulator.revenueCents + metric.revenueCents,
    }),
    {
      impressions: 0,
      clicks: 0,
      conversions: 0,
      spendCents: 0,
      revenueCents: 0,
    },
  );

  const observedTimes = metrics.map((metric) => Date.parse(metric.observedAt));
  const providers = [...new Set(metrics.map((metric) => metric.provider))].sort();

  return {
    source: "OBSERVADO",
    campaigns: new Set(metrics.map((metric) => metric.campaignId)).size,
    ...totals,
    cpcCents: totals.clicks > 0 ? Math.round(totals.spendCents / totals.clicks) : null,
    cpaCents:
      totals.conversions > 0 ? Math.round(totals.spendCents / totals.conversions) : null,
    roas: totals.spendCents > 0 ? totals.revenueCents / totals.spendCents : null,
    providers,
    observedFrom: new Date(Math.min(...observedTimes)).toISOString(),
    observedUntil: new Date(Math.max(...observedTimes)).toISOString(),
  };
}


export function unifyCampaignMetricSnapshots(
  snapshots: readonly Array<{
    channel: string;
    campaignId: string;
    providerCampaignId?: string;
    observedAt: string;
    spendCents: number;
    impressions: number;
    clicks: number;
    conversions: number;
    revenueCents?: number;
  }>,
): UnifiedAdsMetrics {
  const supported = snapshots
    .filter((snapshot): snapshot is typeof snapshot & { channel: AdsMetricProvider } =>
      ADS_METRIC_PROVIDERS.includes(snapshot.channel as AdsMetricProvider),
    )
    .map((snapshot) => ({
      provider: snapshot.channel as AdsMetricProvider,
      campaignId: snapshot.providerCampaignId ?? snapshot.campaignId,
      impressions: snapshot.impressions,
      clicks: snapshot.clicks,
      conversions: snapshot.conversions,
      spendCents: snapshot.spendCents,
      revenueCents: snapshot.revenueCents ?? 0,
      observedAt: snapshot.observedAt,
    }));

  return unifyObservedAdsMetrics(supported);
}
