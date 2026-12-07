import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { aggregateObservedCommandMetrics } from "@/services/ninja-command-center-observed";
import { buildCommandTrend, type CommandTrendPoint } from "@/services/command-center-trend";
import { formatMoneyLocalized, type NinjaCurrency } from "@/i18n/runtime";

export type ProjectContext = { organizationId: string; organizationName: string; workspaceName: string; projectId: string; projectName: string };

export function formatMoney(cents: number, currency?: string) {
  return formatMoneyLocalized(cents, currency as NinjaCurrency | undefined);
}

export function setActiveProjectId(projectId: string) {
  if (typeof window !== "undefined") window.localStorage.setItem("ninja-active-project", projectId);
}

export function clearActiveProjectId() {
  if (typeof window !== "undefined") window.localStorage.removeItem("ninja-active-project");
}

export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: async (): Promise<Array<{ id: string; name: string }>> => {
      const { data, error } = await supabase.from("projects").select("id, name").order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSetActiveProject() {
  return (projectId: string) => {
    setActiveProjectId(projectId);
  };
}

export function useCurrentProject() {
  return useQuery({
    queryKey: ["current-project", typeof window !== "undefined" ? window.localStorage.getItem("ninja-active-project") : null],
    queryFn: async (): Promise<ProjectContext | null> => {
      const selectedProjectId = typeof window !== "undefined" ? window.localStorage.getItem("ninja-active-project") : null;
      const selectProject = () => supabase.from("projects").select("id, name, organization_id, organizations(name), workspaces(name)");
      const selected = selectedProjectId
        ? await selectProject().eq("id", selectedProjectId).maybeSingle()
        : { data: null, error: null };
      if (selected.error) throw selected.error;

      // A stale localStorage selection must not blank every project-scoped module.
      // Fall back to the first project the signed-in user can actually access.
      let data = selected.data;
      if (!data) {
        const fallback = await selectProject().order("created_at", { ascending: true }).limit(1).maybeSingle();
        if (fallback.error) throw fallback.error;
        data = fallback.data;
        if (data && typeof window !== "undefined") {
          window.localStorage.setItem("ninja-active-project", data.id);
        }
      }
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
  revenueCents: number; spendCents: number; profitCents: number; feeCents: number; mediaCostCents: number;
  totalKnownCostsCents: number; roas: number; orders: number; netRevenueCents: number; refundedCents: number;
  paymentStatus: { paid: number; pending: number; failed: number; canceled: number }; clicks: number; impressions: number;
  conversions: number; events: number; pageViews: number; trackedConversions: number; conversionRate: number; campaigns: number;
  products: number; margin: number; refundRate: number; costPerConversionCents: number; hasData: boolean;
  periodStart: string; periodEnd: string; latestObservedAt: string | null;
};

const CANONICAL_CONVERSION_EVENTS = ["lead", "checkout_start", "purchase", "subscription"];
const PAID_STATUSES = new Set(["paid", "approved", "succeeded", "completed"]);
const ORDER_COLUMNS = "status, amount_cents, fee_cents, currency, product_id, campaign_id, created_at";
type ObservedOrderRow = Record<string, unknown>;
type ProductCostRow = { id: string; cost_cents: number };

export function useLiveMetrics(projectId?: string, period = "Hoje") {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["live-metrics", projectId, period],
    staleTime: 15_000,
    refetchInterval: 30_000,
    refetchIntervalInBackground: true,
    queryFn: async (): Promise<LiveMetrics> => {
      const now = new Date();
      const end = new Date(now);
      const start = new Date(now);
      if (period === "Ontem") {
        end.setHours(0, 0, 0, 0);
        start.setDate(start.getDate() - 1);
        start.setHours(0, 0, 0, 0);
      } else {
        const days = period === "30 dias" ? 30 : period === "7 dias" ? 7 : 1;
        start.setDate(start.getDate() - (days - 1));
        start.setHours(0, 0, 0, 0);
      }
      const startIso = start.toISOString();
      const endIso = end.toISOString();

      const [orders, campaigns, eventsTotal, trackedConversions, pageViews, latestTrackingEvent, products] = await Promise.all([
        supabase.from("orders").select(ORDER_COLUMNS).eq("project_id", projectId!).gte("created_at", startIso).lt("created_at", endIso),
        supabase.from("campaigns").select("id, spend_cents, clicks, impressions, conversions, created_at").eq("project_id", projectId!).gte("created_at", startIso).lt("created_at", endIso),
        supabase.from("tracking_events").select("id", { count: "exact", head: true }).eq("project_id", projectId!).gte("created_at", startIso).lt("created_at", endIso),
        supabase.from("tracking_events").select("id", { count: "exact", head: true }).eq("project_id", projectId!).in("event_name", CANONICAL_CONVERSION_EVENTS).gte("created_at", startIso).lt("created_at", endIso),
        supabase.from("tracking_events").select("id", { count: "exact", head: true }).eq("project_id", projectId!).in("event_name", ["page_view", "pageview"]).gte("created_at", startIso).lt("created_at", endIso),
        supabase.from("tracking_events").select("created_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(1),
        supabase.from("products").select("id, cost_cents").eq("project_id", projectId!),
      ]);
      const results = [orders, campaigns, eventsTotal, trackedConversions, pageViews, latestTrackingEvent, products] as const;
      const failed = results.find((result) => result.error);
      if (failed) throw failed.error;

      const orderRows = (orders.data ?? []) as ObservedOrderRow[];
      const campaignRows = campaigns.data ?? [];
      const productRows = (products.data ?? []) as ProductCostRow[];
      const latestCandidates = [
        ...orderRows.map((row) => String(row["created_at"] ?? "")),
        ...campaignRows.map((row) => String(row.created_at ?? "")),
        ...((latestTrackingEvent.data ?? []) as Array<{ created_at: string }>).map((row) => String(row.created_at ?? "")),
      ].filter(Boolean).sort();
      const latestObservedAt = latestCandidates.at(-1) ?? null;
      const productCosts = new Map(productRows.map((product) => [product.id, Number(product.cost_cents ?? 0)]));
      const observedOrders = orderRows.map((row) => ({
        status: String(row["status"] ?? "pending"),
        amountCents: Number(row["amount_cents"] ?? 0),
        feeCents: Number(row["fee_cents"] ?? 0),
        currency: String(row["currency"] ?? "BRL"),
        productCostCents: productCosts.get(String(row["product_id"] ?? "")) ?? 0,
        createdAt: String(row["created_at"] ?? new Date(0).toISOString()),
      }));
      const observedCampaigns = campaignRows.map((row) => ({
        spendCents: Number(row.spend_cents ?? 0),
        impressions: Number(row.impressions ?? 0),
        clicks: Number(row.clicks ?? 0),
        conversions: Number(row.conversions ?? 0),
        observedAt: String(row.created_at ?? new Date(0).toISOString()),
      }));

      const aggregated = aggregateObservedCommandMetrics(observedOrders, observedCampaigns);
      const paidRows = orderRows.filter((row) => PAID_STATUSES.has(String(row["status"] ?? "pending").toLowerCase()));
      const refundedRows = orderRows.filter((row) => ["refunded", "refund"].includes(String(row["status"] ?? "").toLowerCase()));
      const revenueCents = aggregated.revenueCents;
      const refundedCents = refundedRows.reduce((total, row) => total + Math.max(0, Number(row["amount_cents"] ?? 0)), 0);
      const netRevenueCents = Math.max(0, revenueCents - refundedCents);
      const paymentStatus = { paid: paidRows.length, pending: 0, failed: 0, canceled: 0 };
      for (const row of orderRows) {
        const status = String(row["status"] ?? "pending").toLowerCase();
        if (status.includes("pending")) paymentStatus.pending++;
        else if (status.includes("fail")) paymentStatus.failed++;
        else if (status.includes("cancel")) paymentStatus.canceled++;
      }
      const events = eventsTotal.count ?? 0;
      const trackedConversionCount = trackedConversions.count ?? 0;
      const pageViewCount = pageViews.count ?? 0;
      const hasData = orderRows.length > 0 || campaignRows.length > 0 || events > 0;
      return {
        revenueCents, netRevenueCents, refundedCents, spendCents: aggregated.spendCents, profitCents: aggregated.profitCents,
        feeCents: aggregated.feesCents, mediaCostCents: aggregated.spendCents,
        totalKnownCostsCents: aggregated.feesCents + aggregated.productCostCents + aggregated.spendCents,
        roas: aggregated.roas ?? 0, orders: paidRows.length, paymentStatus, clicks: aggregated.clicks,
        impressions: aggregated.impressions, conversions: aggregated.conversions, events, pageViews: pageViewCount,
        trackedConversions: trackedConversionCount, conversionRate: pageViewCount > 0 ? (trackedConversionCount / pageViewCount) * 100 : 0,
        campaigns: campaignRows.length, products: productRows.length, margin: aggregated.margin !== null ? aggregated.margin * 100 : 0,
        refundRate: revenueCents > 0 ? (refundedCents / revenueCents) * 100 : 0,
        costPerConversionCents: aggregated.costPerConversionCents ?? 0, hasData,
        periodStart: startIso, periodEnd: endIso, latestObservedAt,
      };
    },
  });
}


export function useCommandCenterTrend(projectId?: string, period = "Hoje") {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["command-center-trend", projectId, period],
    staleTime: 15_000,
    refetchInterval: 30_000,
    queryFn: async (): Promise<CommandTrendPoint[]> => {
      const now = new Date();
      const end = new Date(now);
      const start = new Date(now);
      const days = period === "30 dias" ? 30 : period === "7 dias" ? 7 : period === "Ontem" ? 1 : 1;
      start.setDate(start.getDate() - (days - 1));
      start.setHours(0, 0, 0, 0);
      end.setDate(end.getDate() + 1);
      end.setHours(0, 0, 0, 0);
      const [orders, campaigns] = await Promise.all([
        supabase.from("orders").select("status, amount_cents, created_at").eq("project_id", projectId!).gte("created_at", start.toISOString()).lt("created_at", end.toISOString()),
        supabase.from("campaigns").select("spend_cents, clicks, created_at").eq("project_id", projectId!).gte("created_at", start.toISOString()).lt("created_at", end.toISOString()),
      ]);
      if (orders.error) throw orders.error;
      if (campaigns.error) throw campaigns.error;
      return buildCommandTrend(
        (orders.data ?? []) as Array<Record<string, unknown>>,
        (campaigns.data ?? []) as Array<Record<string, unknown>>,
        start,
        end,
      );
    },
  });
}
