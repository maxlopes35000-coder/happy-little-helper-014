import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** CRUD real (dados OBSERVED) sobre as tabelas do projeto atual. */

export type ProductRow = {
  id: string; name: string; description: string | null; price_cents: number; cost_cents: number;
  currency: string; status: string; type: string; created_at: string;
};

export type CampaignRow = {
  id: string; name: string; channel: string; status: string; spend_cents: number; daily_budget_cents: number;
  impressions: number; clicks: number; conversions: number; created_at: string;
};

export type OrderRow = {
  id: string; status: string; amount_cents: number; fee_cents: number; currency: string; product_id: string | null;
  visitor_id: string | null; session_id: string | null; click_id: string | null; conversion_id: string | null;
  payment_status: string; checkout_idempotency_key: string | null;
  utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; utm_term: string | null; utm_content: string | null;
  created_at: string;
};

/**
 * The checked-in Supabase schema types can lag behind applied migrations.
 * Keep this bridge local and explicit so checkout fields stay typed here without
 * weakening the rest of the Supabase client. The database migration remains the
 * source of truth and this bridge is removed when generated types are refreshed.
 */
type CheckoutOrderInsert = {
  project_id: string;
  amount_cents: number;
  fee_cents: number;
  status: string;
  currency: string;
  product_id?: string | null;
  visitor_id?: string | null;
  session_id?: string | null;
  click_id?: string | null;
  conversion_id?: string | null;
  checkout_idempotency_key?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_term?: string | null;
  utm_content?: string | null;
};

function useInvalidate(keys: (string | undefined)[][]) {
  const qc = useQueryClient(); return () => keys.forEach((key) => qc.invalidateQueries({ queryKey: key }));
}

export function useProducts(projectId?: string) {
  return useQuery({ enabled: Boolean(projectId), queryKey: ["products", projectId], queryFn: async (): Promise<ProductRow[]> => {
    const { data, error } = await supabase.from("products").select("id, name, description, price_cents, cost_cents, currency, status, type, created_at").eq("project_id", projectId!).order("created_at", { ascending: false });
    if (error) throw error; return data ?? [];
  }});
}

export function useCreateProduct(projectId?: string) {
  const invalidate = useInvalidate([["products", projectId], ["live-metrics", projectId]]);
  return useMutation({ mutationFn: async (input: { name: string; price_cents: number; cost_cents: number; type: string; description?: string }) => {
    if (!projectId) throw new Error("project_required");
    const { error } = await supabase.from("products").insert({ project_id: projectId, ...input }); if (error) throw error;
  }, onSuccess: invalidate });
}
export function useDeleteProduct(projectId?: string) {
  const invalidate = useInvalidate([["products", projectId], ["live-metrics", projectId]]);
  return useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("products").delete().eq("id", id).eq("project_id", projectId!); if (error) throw error; }, onSuccess: invalidate });
}
export function useCampaigns(projectId?: string) {
  return useQuery({ enabled: Boolean(projectId), queryKey: ["campaigns", projectId], queryFn: async (): Promise<CampaignRow[]> => {
    const { data, error } = await supabase.from("campaigns").select("id, name, channel, status, spend_cents, daily_budget_cents, impressions, clicks, conversions, created_at").eq("project_id", projectId!).order("created_at", { ascending: false });
    if (error) throw error; return data ?? [];
  }});
}
export function useCreateCampaign(projectId?: string) {
  const invalidate = useInvalidate([["campaigns", projectId], ["live-metrics", projectId]]);
  return useMutation({ mutationFn: async (input: { name: string; channel: string; daily_budget_cents: number }) => { if (!projectId) throw new Error("project_required"); const { error } = await supabase.from("campaigns").insert({ project_id: projectId, ...input }); if (error) throw error; }, onSuccess: invalidate });
}
export function useDeleteCampaign(projectId?: string) {
  const invalidate = useInvalidate([["campaigns", projectId], ["live-metrics", projectId]]);
  return useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("campaigns").delete().eq("id", id).eq("project_id", projectId!); if (error) throw error; }, onSuccess: invalidate });
}
export function useOrders(projectId?: string) {
  return useQuery({ enabled: Boolean(projectId), queryKey: ["orders", projectId], queryFn: async (): Promise<OrderRow[]> => {
    const { data, error } = await supabase.from("orders").select("id, status, amount_cents, fee_cents, currency, product_id, visitor_id, session_id, click_id, conversion_id, payment_status, checkout_idempotency_key, utm_source, utm_medium, utm_campaign, utm_term, utm_content, created_at" as never).eq("project_id", projectId!).order("created_at", { ascending: false }).limit(50);
    if (error) throw error; return (data ?? []) as unknown as OrderRow[];
  }});
}

export type CreateOrderInput = {
  amount_cents: number; fee_cents?: number; status?: string; product_id?: string | null; currency?: string;
  visitor_id?: string | null; session_id?: string | null; click_id?: string | null; conversion_id?: string | null;
  checkout_idempotency_key?: string | null; utm_source?: string | null; utm_medium?: string | null; utm_campaign?: string | null; utm_term?: string | null; utm_content?: string | null;
};

export function useCreateOrder(projectId?: string) {
  const invalidate = useInvalidate([["orders", projectId], ["live-metrics", projectId]]);
  return useMutation({ mutationFn: async (input: CreateOrderInput) => {
    if (!projectId) throw new Error("project_required");
    if (!Number.isInteger(input.amount_cents) || input.amount_cents < 0) throw new Error("invalid_amount");
    const payload: CheckoutOrderInsert = { project_id: projectId, fee_cents: 0, status: "pending", currency: "BRL", ...input };
    const { data, error } = await supabase.from("orders").upsert(payload as unknown as never, { onConflict: "project_id,checkout_idempotency_key", ignoreDuplicates: false }).select("id").single();
    if (error) throw error; return data;
  }, onSuccess: invalidate });
}
