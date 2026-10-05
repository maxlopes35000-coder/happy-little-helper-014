import { formatMoneyLocalized } from "@/i18n/runtime";

export type ObservedOrder = {
  status: string;
  amountCents: number;
  feeCents: number;
  currency: string;
  productCostCents?: number;
  createdAt: string;
};

export type ObservedCampaignMetric = {
  spendCents: number;
  impressions: number;
  clicks: number;
  conversions: number;
  observedAt: string;
};

export type ObservedCommandMetrics = {
  revenueCents: number;
  spendCents: number;
  feesCents: number;
  productCostCents: number;
  profitCents: number;
  conversions: number;
  impressions: number;
  clicks: number;
  roas: number | null;
  margin: number | null;
  costPerConversionCents: number | null;
  observedAt: string | null;
};

const PAID_STATUSES = new Set(["paid", "approved", "succeeded", "completed"]);

function nonNegativeInteger(value: number | undefined): number {
  return Number.isFinite(value) && value! >= 0 ? Math.floor(value!) : 0;
}

/**
 * Builds Command Center metrics exclusively from observed records.
 * Demo values must never enter this calculation path.
 */
export function aggregateObservedCommandMetrics(
  orders: ObservedOrder[],
  campaignMetrics: ObservedCampaignMetric[],
): ObservedCommandMetrics {
  const paidOrders = orders.filter(
    (order) => PAID_STATUSES.has(order.status.toLowerCase()) && order.currency,
  );

  const revenueCents = paidOrders.reduce((sum, order) => sum + nonNegativeInteger(order.amountCents), 0);
  const feesCents = paidOrders.reduce((sum, order) => sum + nonNegativeInteger(order.feeCents), 0);
  const productCostCents = paidOrders.reduce((sum, order) => sum + nonNegativeInteger(order.productCostCents), 0);
  const spendCents = campaignMetrics.reduce((sum, metric) => sum + nonNegativeInteger(metric.spendCents), 0);
  const impressions = campaignMetrics.reduce((sum, metric) => sum + nonNegativeInteger(metric.impressions), 0);
  const clicks = campaignMetrics.reduce((sum, metric) => sum + nonNegativeInteger(metric.clicks), 0);
  const providerConversions = campaignMetrics.reduce((sum, metric) => sum + nonNegativeInteger(metric.conversions), 0);

  // Purchases are the authoritative conversion count when verified orders exist.
  const conversions = paidOrders.length > 0 ? paidOrders.length : providerConversions;
  const profitCents = revenueCents - feesCents - productCostCents - spendCents;
  const roas = spendCents > 0 ? revenueCents / spendCents : null;
  const margin = revenueCents > 0 ? profitCents / revenueCents : null;
  const costPerConversionCents = conversions > 0 ? Math.round(spendCents / conversions) : null;
  const observedDates = [
    ...paidOrders.map((order) => order.createdAt),
    ...campaignMetrics.map((metric) => metric.observedAt),
  ].filter((value) => !Number.isNaN(Date.parse(value)));

  return {
    revenueCents,
    spendCents,
    feesCents,
    productCostCents,
    profitCents,
    conversions,
    impressions,
    clicks,
    roas,
    margin,
    costPerConversionCents,
    observedAt: observedDates.length > 0 ? observedDates.sort().at(-1)! : null,
  };
}

export function formatObservedCurrency(cents: number, currency?: string): string {
  return formatMoneyLocalized(cents, currency as import("@/i18n/runtime").NinjaCurrency | undefined);
}
