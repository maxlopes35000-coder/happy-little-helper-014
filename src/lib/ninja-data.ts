import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type MetricQueryResult<T> = { data: T | null; error: unknown; count?: number | null };

export type ProjectContext = {
  organizationId: string;
  organizationName: string;
  workspaceName: string;
  projectId: string;
  projectName: string;
};

export function useCurrentProject() {
  return useQuery({
    queryKey: ["current-project"],
    queryFn: async (): Promise<ProjectContext | null> => {
      const { data, error } = await supabase
        .from("projects")
        .select("id, name, organization_id, organizations(name), workspaces(name)")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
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
  roas: number;
  orders: number;
  clicks: number;
  impressions: number;
  conversions: number;
  events: number;
  trackedConversions: number;
  conversionRate: number;
  campaigns: number;
  products: number;
  hasData: boolean;
};

export function useLiveMetrics(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["live-metrics", projectId],
    queryFn: async (): Promise<LiveMetrics> => {
      const [orders, campaigns, events, products] = await Promise.all([
        supabase.from("orders").select("amount_cents, fee_cents").eq("project_id", projectId!),
        supabase
          .from("campaigns")
          .select("spend_cents, clicks, impressions, conversions")
          .eq("project_id", projectId!),
        supabase.from("tracking_events").select("event_name", { count: "exact" }).eq("project_id", projectId!),
        supabase.from("products").select("id", { count: "exact", head: true }).eq("project_id", projectId!),
      ]);

      const results = [orders, campaigns, events, products] as const;
      const failed = results.find((result) => result.error);
      if (failed) throw failed.error;

      const orderRows = orders.data ?? [];
      const campaignRows = campaigns.data ?? [];
      const revenueCents = orderRows.reduce((total, row) => total + (row.amount_cents ?? 0), 0);
      const feeCents = orderRows.reduce((total, row) => total + (row.fee_cents ?? 0), 0);
      const spendCents = campaignRows.reduce((total, row) => total + (row.spend_cents ?? 0), 0);
      const profitCents = revenueCents - feeCents - spendCents;
      const eventRows = events.data ?? [];
      const conversionEvents = new Set(["Lead", "InitiateCheckout", "Purchase"]);
      const trackedConversions = eventRows.filter((row) => conversionEvents.has(row.event_name)).length;
      const pageViews = eventRows.filter((row) => row.event_name === "PageView").length;

      return {
        revenueCents,
        spendCents,
        profitCents,
        roas: spendCents > 0 ? revenueCents / spendCents : 0,
        orders: orderRows.length,
        clicks: campaignRows.reduce((total, row) => total + (row.clicks ?? 0), 0),
        impressions: campaignRows.reduce((total, row) => total + (row.impressions ?? 0), 0),
        conversions: campaignRows.reduce((total, row) => total + (row.conversions ?? 0), 0),
        events: events.count ?? 0,
        trackedConversions,
        conversionRate: pageViews > 0 ? trackedConversions / pageViews : 0,
        campaigns: campaignRows.length,
        products: products.count ?? 0,
        hasData: orderRows.length > 0 || campaignRows.length > 0 || (events.count ?? 0) > 0,
      };
    },
  });
}

export function formatMoney(cents: number, currency = "BRL") {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(cents / 100);
}
