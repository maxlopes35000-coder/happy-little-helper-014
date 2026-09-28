import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

type Json = Record<string, unknown>;

function invalidate(qc: ReturnType<typeof useQueryClient>, projectId?: string) {
  qc.invalidateQueries({ queryKey: ["sales-suite", projectId] });
}

export type AffiliatePartnerRow = {
  id: string; name: string; email: string | null; code: string; commission_type: "percentage" | "fixed";
  commission_value: number; status: "pending" | "active" | "paused" | "blocked"; created_at: string;
};

export type SubscriptionRow = {
  id: string; customer_id: string; offer_id: string | null; provider: string; provider_subscription_id: string | null;
  status: string; currency: string; amount_cents: number; interval: string; interval_count: number;
  current_period_end: string | null; cancel_at_period_end: boolean; created_at: string;
};

export type MembershipRow = {
  id: string; customer_id: string; product_id: string | null; order_id: string | null; subscription_id: string | null;
  status: string; access_starts_at: string; access_ends_at: string | null;
};

export type AbandonedCartRow = {
  id: string; offer_id: string | null; customer_id: string | null; email: string | null; amount_cents: number;
  currency: string; status: string; recovery_attempts: number; last_recovery_at: string | null; expires_at: string | null; created_at: string;
};

export type CheckoutSessionRow = {
  id: string; offer_id: string; order_id: string | null; visitor_id: string | null; session_id: string | null;
  affiliate_code: string | null; country_code: string | null; currency: string | null; payment_method: string | null;
  status: string; idempotency_key: string; created_at: string; updated_at: string;
};

export function useAffiliatePartners(projectId?: string) {
  return useQuery({ enabled: Boolean(projectId), queryKey: ["sales-suite", projectId, "affiliates"], queryFn: async (): Promise<AffiliatePartnerRow[]> => {
    const { data, error } = await supabase.from("affiliate_partners" as never).select("id,name,email,code,commission_type,commission_value,status,created_at" as never).eq("project_id", projectId!).order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as unknown as AffiliatePartnerRow[];
  }});
}

export function useCreateAffiliatePartner(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (input: { name: string; email?: string; code: string; commission_type: "percentage" | "fixed"; commission_value: number }) => {
    if (!projectId) throw new Error("project_required");
    if (!input.name.trim() || !input.code.trim()) throw new Error("affiliate_identity_required");
    if (!Number.isInteger(input.commission_value) || input.commission_value < 0) throw new Error("invalid_commission");
    const { data, error } = await supabase.from("affiliate_partners" as never).insert({ project_id: projectId, ...input, name: input.name.trim(), email: input.email?.trim() || null, code: input.code.trim().toUpperCase() } as never).select("id" as never).single();
    if (error) throw error;
    return data as unknown as { id: string };
  }, onSuccess: () => invalidate(qc, projectId) });
}

export function useUpdateAffiliateStatus(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (input: { id: string; status: AffiliatePartnerRow["status"] }) => {
    if (!projectId) throw new Error("project_required");
    const { error } = await supabase.from("affiliate_partners" as never).update({ status: input.status } as never).eq("id", input.id).eq("project_id", projectId);
    if (error) throw error;
  }, onSuccess: () => invalidate(qc, projectId) });
}

export function useSubscriptions(projectId?: string) {
  return useQuery({ enabled: Boolean(projectId), queryKey: ["sales-suite", projectId, "subscriptions"], queryFn: async (): Promise<SubscriptionRow[]> => {
    const { data, error } = await supabase.from("customer_subscriptions" as never).select("id,customer_id,offer_id,provider,provider_subscription_id,status,currency,amount_cents,interval,interval_count,current_period_end,cancel_at_period_end,created_at" as never).eq("project_id", projectId!).order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return (data ?? []) as unknown as SubscriptionRow[];
  }});
}

export function useMemberships(projectId?: string) {
  return useQuery({ enabled: Boolean(projectId), queryKey: ["sales-suite", projectId, "memberships"], queryFn: async (): Promise<MembershipRow[]> => {
    const { data, error } = await supabase.from("customer_memberships" as never).select("id,customer_id,product_id,order_id,subscription_id,status,access_starts_at,access_ends_at" as never).eq("project_id", projectId!).order("created_at", { ascending: false }).limit(100);
    if (error) throw error;
    return (data ?? []) as unknown as MembershipRow[];
  }});
}

export function useAbandonedCarts(projectId?: string) {
  return useQuery({ enabled: Boolean(projectId), queryKey: ["sales-suite", projectId, "abandoned-carts"], queryFn: async (): Promise<AbandonedCartRow[]> => {
    const { data, error } = await supabase.from("abandoned_carts" as never).select("id,offer_id,customer_id,email,amount_cents,currency,status,recovery_attempts,last_recovery_at,expires_at,created_at" as never).eq("project_id", projectId!).order("updated_at", { ascending: false }).limit(100);
    if (error) throw error;
    return (data ?? []) as unknown as AbandonedCartRow[];
  }});
}

export function useCreateAbandonedCart(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (input: { offer_id?: string; email?: string; visitor_id?: string; session_id?: string; amount_cents: number; currency: string; expires_at?: string }) => {
    if (!projectId) throw new Error("project_required");
    if (!Number.isInteger(input.amount_cents) || input.amount_cents < 0) throw new Error("invalid_cart_amount");
    const { data, error } = await supabase.from("abandoned_carts" as never).insert({ project_id: projectId, ...input, status: "open" } as never).select("id" as never).single();
    if (error) throw error;
    return data as unknown as { id: string };
  }, onSuccess: () => invalidate(qc, projectId) });
}

export function useMarkCartRecovered(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (input: { id: string; recovered_order_id: string }) => {
    if (!projectId) throw new Error("project_required");
    const { error } = await supabase.from("abandoned_carts" as never).update({ status: "recovered", recovered_order_id: input.recovered_order_id } as never).eq("id", input.id).eq("project_id", projectId);
    if (error) throw error;
  }, onSuccess: () => invalidate(qc, projectId) });
}

export function useCreateCheckoutSession(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (input: { offer_id: string; order_id?: string; visitor_id?: string; session_id?: string; affiliate_code?: string; country_code?: string; currency?: string; payment_method?: string; idempotency_key: string }) => {
    if (!projectId) throw new Error("project_required");
    if (!input.offer_id || !input.idempotency_key) throw new Error("checkout_session_identity_required");
    const { data, error } = await supabase.from("checkout_sessions" as never).insert({ project_id: projectId, ...input, status: "started" } as never).select("id" as never).single();
    if (error) throw error;
    return data as unknown as { id: string };
  }, onSuccess: () => invalidate(qc, projectId) });
}

export function usePostCheckoutSteps(projectId?: string, offerId?: string) {
  return useQuery({ enabled: Boolean(projectId && offerId), queryKey: ["sales-suite", projectId, "post-checkout", offerId], queryFn: async (): Promise<Json[]> => {
    const { data, error } = await supabase.from("checkout_offer_steps" as never).select("id,offer_id,step_type,step_order,target_offer_id,enabled,created_at" as never).eq("project_id", projectId!).eq("offer_id", offerId!).eq("enabled", true).order("step_order", { ascending: true });
    if (error) throw error;
    return (data ?? []) as unknown as Json[];
  }});
}

export function useCreatePostCheckoutStep(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: async (input: { offer_id: string; step_type: "upsell" | "downsell"; step_order: number; target_offer_id: string }) => {
    if (!projectId) throw new Error("project_required");
    if (!input.offer_id || !input.target_offer_id || input.offer_id === input.target_offer_id) throw new Error("invalid_target_offer");
    const { data, error } = await supabase.from("checkout_offer_steps" as never).insert({ project_id: projectId, ...input, enabled: true } as never).select("id" as never).single();
    if (error) throw error;
    return data as unknown as { id: string };
  }, onSuccess: () => invalidate(qc, projectId) });
}
