import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { FunnelEvent, FunnelOrder, FunnelSession } from "@/services/funnel-lab";

/** Per-source row cap; when hit, the screen says the window was cut (partial coverage). */
export const FUNNEL_ROW_CAP = 20000;

export type FunnelSources = {
  events: FunnelEvent[];
  sessions: FunnelSession[];
  orders: FunnelOrder[];
  campaignNames: Record<string, string>;
  products: { id: string; name: string; price_cents: number; cost_cents: number; currency: string }[];
  truncated: string[];
  since: string;
};

export function useFunnelSources(projectId: string | undefined, days: number) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["funnel-lab", projectId, days],
    queryFn: async (): Promise<FunnelSources> => {
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const [ev, ses, ord, camp, prod] = await Promise.all([
        supabase.from("tracking_events").select("event_name,visitor_id,session_id,utm_source,utm_campaign,data_kind,created_at").eq("project_id", projectId!).gte("created_at", since).in("event_name", ["page_view", "landing_view", "lead", "checkout_start", "checkout_started"]).limit(FUNNEL_ROW_CAP),
        supabase.from("checkout_sessions").select("id,status,visitor_id,created_at").eq("project_id", projectId!).gte("created_at", since).limit(FUNNEL_ROW_CAP),
        supabase.from("orders").select("id,status,amount_cents,currency,utm_source,utm_campaign,campaign_id,data_kind,created_at").eq("project_id", projectId!).gte("created_at", since).limit(FUNNEL_ROW_CAP),
        supabase.from("campaigns").select("id,name").eq("project_id", projectId!).limit(2000),
        supabase.from("products").select("id,name,price_cents,cost_cents,currency").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(500),
      ]);
      for (const r of [ev, ses, ord, camp, prod]) if (r.error) throw r.error;
      const truncated: string[] = [];
      if ((ev.data?.length ?? 0) >= FUNNEL_ROW_CAP) truncated.push("visitas");
      if ((ses.data?.length ?? 0) >= FUNNEL_ROW_CAP) truncated.push("checkouts");
      if ((ord.data?.length ?? 0) >= FUNNEL_ROW_CAP) truncated.push("pedidos");
      return {
        events: (ev.data ?? []) as unknown as FunnelEvent[],
        sessions: (ses.data ?? []) as unknown as FunnelSession[],
        orders: (ord.data ?? []) as unknown as FunnelOrder[],
        campaignNames: Object.fromEntries((camp.data ?? []).map((c: { id: string; name: string }) => [c.id, c.name])),
        products: (prod.data ?? []) as FunnelSources["products"],
        truncated,
        since,
      };
    },
  });
}
