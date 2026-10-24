import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { buildExecutiveBreakdown, type ExecCampaignRow, type ExecOrderRow } from "@/services/executive-overview";

export function periodRange(period: string, now = new Date()) {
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
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

export function useExecutiveBreakdown(projectId?: string, period = "Hoje") {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["executive-breakdown", projectId, period],
    staleTime: 15_000,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { startIso, endIso } = periodRange(period);
      const [campaigns, orders] = await Promise.all([
        supabase.from("campaigns").select("id, name, channel, status, spend_cents, clicks, conversions, impressions").eq("project_id", projectId!).gte("created_at", startIso).lt("created_at", endIso),
        supabase.from("orders").select("campaign_id, amount_cents, status").eq("project_id", projectId!).gte("created_at", startIso).lt("created_at", endIso),
      ]);
      if (campaigns.error) throw campaigns.error;
      if (orders.error) throw orders.error;
      return buildExecutiveBreakdown((campaigns.data ?? []) as ExecCampaignRow[], (orders.data ?? []) as ExecOrderRow[]);
    },
  });
}
