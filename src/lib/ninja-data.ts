import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { aggregateObservedCommandMetrics } from "@/services/ninja-command-center-observed";

export type ProjectContext = { organizationId: string; organizationName: string; workspaceName: string; projectId: string; projectName: string };

export function useCurrentProject() {
  return useQuery({
    queryKey: ["current-project"],
    queryFn: async (): Promise<ProjectContext | null> => {
      const { data, error } = await supabase.from("projects").select("id, name, organization_id, organizations(name), workspaces(name)").order("created_at", { ascending: true }).limit(1).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        organizationId: data.organization_id,
        organizationName: (data as never as { organizations: { name: string } | null }).organizations?.name ?? "—",
        workspaceName: (data as never as { workspaces: { name: string } | null }).workspaces?.name ?? "—",
        projectId: data.id,
        projectName: data.name,
      };
    },
  });
}

export type LiveMetrics = {
  revenueCents: number;
  spendCents: number;
  profitCents: number;
  feeCents: number;
  mediaCostCents: number;
  totalKnownCostsCents: number;
  roas: number;
  orders: number;
  netRevenueCents: number;
  refundedCents: number;
  paymentStatus: { paid: number; pending: number; failed: number; canceled: number };
  clicks: number;
  impressions: number;
  conversions: number;
  events: number;
  trackedConversions: number;
  conversionRate: number;
  campaigns: number;
  products: number;
  margin: number;
  refundRate: number;
  costPerConversionCents: number;
  hasData: boolean;
};

const CANONICAL_CONVERSION_EVENTS = ["lead", "checkout_start", "purchase", "subscription"];
const PAID_STATUSES = new Set(["paid", "approved", "succeeded", "completed"]);
const ORDER_COLUMNS = "payment_status, status, amount_cents, fee_cents, currency, product_cost_cents, paid_at, created_at";

export function useLiveMetrics(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["live-metrics", projectId],
    staleTime: 15_000,
    refetchInterval: 30_000,
    refetchIntervalInBackground: true,
    queryFn: async (): Promise<LiveMetrics> => {
      // Keep the live dashboard authoritative while avoiding full tracking-event scans.
      // Conversion/page-view counts are calculated by indexed database counts; order rows
      // only request the fields needed for financial aggregation.
      const [orders, campaigns, eventsTotal, trackedConversions, pageViews, products] = await Promise.all([
        supabase.from("orders").select(ORDER_COLUMNS).eq("project_id", projectId!),
        supabase.from("campaigns").select("id, spend_cents, clicks, impressions, conversions").eq("project_id", projectId!),
        supabase.from("tracking_events").select("id", { count: "exact", head: true }).eq("project_id", projectId!),
        supabase.from("tracking_events").select("id", { count: "exact", head: true }).eq("project_id", projectId!).in("event_name", CANONICAL_CONVERSION_EVENTS),
        supabase.from("tracking_events").select("id", { count: "exact", head: true }).eq("project_id", projectId!).in("event_name", ["page_view", "pageview"]),
        supabase.from("products").select("id", { count: "exact", head: true }).eq("project_id", projectId!),
      ]);

      const results = [orders, campaigns, eventsTotal, trackedConversions, pageViews, products] as const;
      const failed = results.find((result) => result.error);
      if (failed) throw failed.error;

      const orderRows = orders.data ?? [];
      const campaignRows = campaigns.data ?? [];
      const observedOrders = orderRows.map((row) => ({
        status: String((row as Record<string, unknown>).payment_status ?? (row as Record<string, unknown>).status ?? "pending"),
        amountCents: Number((row as Record<string, unknown>).amount_cents ?? 0),
        feeCents: Number((row as Record<string, unknown>).fee_cents ?? 0),
        currency: String((row as Record<string, unknown>).currency ?? "BRL"),
        productCostCents: Number((row as Record<string, unknown>).product_cost_cents ?? 0),
        createdAt: String((row as Record<string, unknown>).paid_at ?? (row as Record<string, unknown>).created_at ?? new Date(0).toISOString()),
      }));
      const observedCampaigns = campaignRows.map((row) => ({
        spendCents: Number(row.spend_cents ?? 0),
        impressions: Number(row.impressions ?? 0),
        clicks: Number(row.clicks ?? 0),
        conversions: Number(row.conversions ?? 0),
        observedAt: new Date().toISOString(),
      }));

      const aggregated = aggregateObservedCommandMetrics(observedOrders, observedCampaigns);
      const paidRows = orderRows.filter((row) => PAID_STATUSES.has(String((row as Record<string, unknown>).payment_status ?? (row as Record<string, unknown>).status ?? "pending").toLowerCase()));
      const refundedRows = orderRows.filter((row) => ["refunded", "refund"].includes(String((row as Record<string, unknown>).status ?? "").toLowerCase()));
      const revenueCents = aggregated.revenueCents;
      const refundedCents = refundedRows.reduce((total, row) => total + Math.max(0, Number((row as Record<string, unknown>).amount_cents ?? 0)), 0);
      const netRevenueCents = Math.max(0, revenueCents - refundedCents);
      const paymentStatus = { paid: paidRows.length, pending: 0, failed: 0, canceled: 0 };
      for (const row of orderRows) {
        const status = String((row as Record<string, unknown>).payment_status ?? (row as Record<string, unknown>).status ?? "pending").toLowerCase();
        if (status.includes("pending")) paymentStatus.pending++;
        else if (status.includes("fail")) paymentStatus.failed++;
        else if (status.includes("cancel")) paymentStatus.canceled++;
      }

      const events = eventsTotal.count ?? 0;
      const trackedConversionCount = trackedConversions.count ?? 0;
      const pageViewCount = pageViews.count ?? 0;
      const hasData = orderRows.length > 0 || campaignRows.length > 0 || events > 0;
      return {
        revenueCents,
        netRevenueCents,
        refundedCents,
        paymentStatus,
        spendCents: aggregated.spendCents,
        feeCents: aggregated.feesCents,
        mediaCostCents: aggregated.spendCents,
        totalKnownCostsCents: aggregated.feesCents + aggregated.productCostCents + aggregated.spendCents,
        profitCents: netRevenueCents - aggregated.feesCents - aggregated.productCostCents - aggregated.spendCents,
        roas: aggregated.roas ?? 0,
        orders: paidRows.length,
        clicks: aggregated.clicks,
        impressions: aggregated.impressions,
        conversions: aggregated.conversions,
        events,
        trackedConversions: trackedConversionCount,
        conversionRate: pageViewCount > 0 ? trackedConversionCount / pageViewCount : 0,
        campaigns: campaignRows.length,
        products: products.count ?? 0,
        margin: netRevenueCents > 0 ? (netRevenueCents - aggregated.feesCents - aggregated.productCostCents - aggregated.spendCents) / netRevenueCents : 0,
        refundRate: revenueCents > 0 ? refundedCents / revenueCents : 0,
        costPerConversionCents: aggregated.costPerConversionCents ?? 0,
        hasData,
      };
    },
  });
}

export function formatMoney(cents: number, currency = "BRL") {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100);
}
