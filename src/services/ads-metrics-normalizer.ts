export type NormalizedAdMetrics = {
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  cpc: number | null;
  cpa: number | null;
  ctr: number | null;
  revenue: number | null;
  roas: number | null;
  source: "OBSERVADO";
};

function finite(value: number) {
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

export function normalizeAdMetrics(input: {
  spend?: number;
  impressions?: number;
  clicks?: number;
  conversions?: number;
  revenue?: number | null;
}): NormalizedAdMetrics {
  const spend = finite(Number(input.spend ?? 0));
  const impressions = finite(Number(input.impressions ?? 0));
  const clicks = finite(Number(input.clicks ?? 0));
  const conversions = finite(Number(input.conversions ?? 0));
  const revenue = input.revenue == null ? null : finite(Number(input.revenue));

  return {
    spend,
    impressions,
    clicks,
    conversions,
    cpc: clicks > 0 ? spend / clicks : null,
    cpa: conversions > 0 ? spend / conversions : null,
    ctr: impressions > 0 ? clicks / impressions : null,
    revenue,
    roas: revenue != null && spend > 0 ? revenue / spend : null,
    source: "OBSERVADO",
  };
}

export function hasReliableRoas(metrics: NormalizedAdMetrics) {
  return metrics.revenue != null && metrics.spend > 0 && metrics.roas != null;
}
