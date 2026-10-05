import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** CRUD real (dados OBSERVED) sobre as tabelas do projeto atual. */

export type ProductRow = {
  id: string; name: string; description: string | null; price_cents: number; cost_cents: number;
  currency: string; status: string; type: string; created_at: string;
};

export type OfferRow = {
  id: string; project_id: string; product_id: string; name: string; slug: string;
  status: string; price_cents: number; currency: string; checkout_path: string | null;
  payment_provider: string | null; metadata: Record<string, unknown>; created_at: string; updated_at: string;
};

export type CampaignRow = {
  id: string; name: string; channel: string; status: string; spend_cents: number; daily_budget_cents: number;
  impressions: number; clicks: number; conversions: number; created_at: string;
};

export type OrderRow = {
  id: string; status: string; amount_cents: number; fee_cents: number; currency: string; product_id: string | null; campaign_id: string | null; offer_id: string | null;
  visitor_id: string | null; session_id: string | null; click_id: string | null; conversion_id: string | null;
  payment_status: string; checkout_idempotency_key: string | null;
  utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; utm_term: string | null; utm_content: string | null;
  created_at: string;
};

type CheckoutOrderInsert = {
  project_id: string; amount_cents: number; fee_cents: number; status: string; currency: string;
  product_id?: string | null; campaign_id?: string | null; offer_id?: string | null; visitor_id?: string | null; session_id?: string | null;
  click_id?: string | null; conversion_id?: string | null; checkout_idempotency_key?: string | null;
  utm_source?: string | null; utm_medium?: string | null; utm_campaign?: string | null; utm_term?: string | null; utm_content?: string | null;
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

export function useOffers(projectId?: string) {
  return useQuery({ enabled: Boolean(projectId), queryKey: ["offers", projectId], queryFn: async (): Promise<OfferRow[]> => {
    const { data, error } = await supabase.from("offers" as never).select("id, project_id, product_id, name, slug, status, price_cents, currency, checkout_path, payment_provider, metadata, created_at, updated_at" as never).eq("project_id", projectId!).order("created_at", { ascending: false });
    if (error) throw error; return (data ?? []) as unknown as OfferRow[];
  }});
}

export function useCreateOffer(projectId?: string) {
  const invalidate = useInvalidate([["offers", projectId]]);
  return useMutation({ mutationFn: async (input: { product_id: string; name: string; slug: string; price_cents: number; currency?: string; status?: string; checkout_path?: string | null; payment_provider?: string | null }) => {
    if (!projectId) throw new Error("project_required");
    if (!input.product_id || !input.name.trim() || !input.slug.trim()) throw new Error("offer_identity_required");
    if (!Number.isInteger(input.price_cents) || input.price_cents < 0) throw new Error("invalid_offer_price");
    const { data, error } = await supabase.from("offers" as never).insert({ project_id: projectId, status: "draft", ...input, currency: input.currency ?? "BRL" } as never).select("id").single();
    if (error) throw error; return data as unknown as { id: string };
  }, onSuccess: invalidate });
}

export function usePublishOffer(projectId?: string) {
  const invalidate = useInvalidate([["offers", projectId]]);
  return useMutation({ mutationFn: async (id: string) => {
    if (!projectId) throw new Error("project_required");
    const { error } = await supabase.from("offers" as never).update({ status: "active" } as never).eq("id", id).eq("project_id", projectId);
    if (error) throw error;
  }, onSuccess: invalidate });
}

export function useDeleteOffer(projectId?: string) {
  const invalidate = useInvalidate([["offers", projectId]]);
  return useMutation({ mutationFn: async (id: string) => { const { error } = await supabase.from("offers" as never).delete().eq("id", id).eq("project_id", projectId!); if (error) throw error; }, onSuccess: invalidate });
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
    const { data, error } = await supabase.from("orders").select("id, status, amount_cents, fee_cents, currency, product_id, campaign_id, offer_id, visitor_id, session_id, click_id, conversion_id, payment_status, checkout_idempotency_key, utm_source, utm_medium, utm_campaign, utm_term, utm_content, created_at" as never).eq("project_id", projectId!).order("created_at", { ascending: false }).limit(50);
    if (error) throw error; return (data ?? []) as unknown as OrderRow[];
  }});
}

export type CreateOrderInput = {
  amount_cents: number; fee_cents?: number; status?: string; product_id?: string | null; campaign_id?: string | null; offer_id?: string | null; currency?: string;
  visitor_id?: string | null; session_id?: string | null; click_id?: string | null; conversion_id?: string | null;
  checkout_idempotency_key?: string | null; utm_source?: string | null; utm_medium?: string | null; utm_campaign?: string | null; utm_term?: string | null; utm_content?: string | null;
};

export function useCreateOrder(projectId?: string) {
  const invalidate = useInvalidate([["orders", projectId], ["live-metrics", projectId]]);
  return useMutation({
    mutationFn: async (_input: CreateOrderInput) => {
      void invalidate;
      if (!projectId) throw new Error("project_required");
      // Orders are server-authoritative: price, currency, product and offer are
      // derived from the persisted offer by /api/checkout/order.
      throw new Error("server_checkout_required");
    },
  });
}

export type LeadRow = {
  id: string; project_id: string; name: string; email: string | null; phone: string | null;
  source: string | null; visitor_id: string | null; session_id: string | null;
  utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; utm_term: string | null; utm_content: string | null;
  stage: "new" | "qualified" | "proposal" | "won" | "lost";
  score: number; value_cents: number; notes: string | null; created_at: string; updated_at: string;
};

export function useLeads(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["leads", projectId],
    queryFn: async (): Promise<LeadRow[]> => {
      const { data, error } = await supabase.from("crm_leads" as never)
        .select("id, project_id, name, email, phone, source, visitor_id, session_id, utm_source, utm_medium, utm_campaign, utm_term, utm_content, stage, score, value_cents, notes, created_at, updated_at" as never)
        .eq("project_id", projectId!)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as LeadRow[];
    },
  });
}

export function useCreateLead(projectId?: string) {
  const invalidate = useInvalidate([["leads", projectId], ["live-metrics", projectId]]);
  return useMutation({
    mutationFn: async (input: { name: string; email?: string; phone?: string; source?: string; visitor_id?: string; session_id?: string; utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_term?: string; utm_content?: string; stage?: LeadRow["stage"]; score?: number; value_cents?: number; notes?: string }) => {
      if (!projectId) throw new Error("project_required");
      if (!input.name.trim()) throw new Error("lead_name_required");
      const score = Math.max(0, Math.min(100, Math.trunc(input.score ?? 0)));
      const value_cents = Math.max(0, Math.trunc(input.value_cents ?? 0));
      const { data, error } = await supabase.from("crm_leads" as never)
        .insert({ project_id: projectId, name: input.name.trim(), email: input.email?.trim() || null, phone: input.phone?.trim() || null, source: input.source?.trim() || input.utm_source?.trim() || null, visitor_id: input.visitor_id ?? null, session_id: input.session_id ?? null, utm_source: input.utm_source?.trim() || null, utm_medium: input.utm_medium?.trim() || null, utm_campaign: input.utm_campaign?.trim() || null, utm_term: input.utm_term?.trim() || null, utm_content: input.utm_content?.trim() || null, stage: input.stage ?? "new", score, value_cents, notes: input.notes?.trim() || null } as never)
        .select("id" as never).single();
      if (error) throw error;
      return data as unknown as { id: string };
    },
    onSuccess: invalidate,
  });
}

export function useUpdateLead(projectId?: string) {
  const invalidate = useInvalidate([["leads", projectId]]);
  return useMutation({
    mutationFn: async (input: { id: string; stage?: LeadRow["stage"]; score?: number; value_cents?: number; notes?: string }) => {
      if (!projectId) throw new Error("project_required");
      const patch = { ...input, score: input.score === undefined ? undefined : Math.max(0, Math.min(100, Math.trunc(input.score))), value_cents: input.value_cents === undefined ? undefined : Math.max(0, Math.trunc(input.value_cents)) };
      delete (patch as { id?: string }).id;
      const { error } = await supabase.from("crm_leads" as never).update(patch as never).eq("id", input.id).eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}


export type ContactInteractionRow = { id:string; lead_id:string; channel:string; direction:string; event_type:string; summary:string|null; occurred_at:string };
export function useContactInteractions(projectId?:string){ return useQuery({ enabled:Boolean(projectId), queryKey:["contact-interactions",projectId], queryFn:async():Promise<ContactInteractionRow[]>=>{ const {data,error}=await supabase.from("contact_interactions" as never).select("id,lead_id,channel,direction,event_type,summary,occurred_at" as never).eq("project_id",projectId!).order("occurred_at",{ascending:false}).limit(500); if(error) throw error; return (data??[]) as unknown as ContactInteractionRow[]; }}); }

export function useDeleteLead(projectId?: string) {
  const invalidate = useInvalidate([["leads", projectId]]);
  return useMutation({
    mutationFn: async (id: string) => {
      if (!projectId) throw new Error("project_required");
      const { error } = await supabase.from("crm_leads" as never).delete().eq("id", id).eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}


export type FunnelDefinitionRow = {
  id: string; project_id: string; name: string; stages: Array<{ id: string; label: string; order: number }>; created_at: string; updated_at: string;
};

export function useFunnelDefinitions(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["funnel-definitions", projectId],
    queryFn: async (): Promise<FunnelDefinitionRow[]> => {
      const { data, error } = await supabase.from("funnel_definitions" as never)
        .select("id,project_id,name,stages,created_at,updated_at" as never)
        .eq("project_id", projectId!).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row) => {
        const r = row as unknown as FunnelDefinitionRow;
        return { ...r, stages: Array.isArray(r.stages) ? r.stages : [] };
      });
    },
  });
}

export function useCreateFunnelDefinition(projectId?: string) {
  const invalidate = useInvalidate([["funnel-definitions", projectId]]);
  return useMutation({
    mutationFn: async (input: { name: string; stages: Array<{ id: string; label: string; order: number }> }) => {
      if (!projectId) throw new Error("project_required");
      if (!input.name.trim() || input.stages.length < 2) throw new Error("funnel_requires_stages");
      const { data, error } = await supabase.from("funnel_definitions" as never)
        .insert({ project_id: projectId, name: input.name.trim(), stages: input.stages } as never)
        .select("id" as never).single();
      if (error) throw error;
      return data as unknown as { id: string };
    },
    onSuccess: invalidate,
  });
}

export function useDeleteFunnelDefinition(projectId?: string) {
  const invalidate = useInvalidate([["funnel-definitions", projectId]]);
  return useMutation({
    mutationFn: async (id: string) => {
      if (!projectId) throw new Error("project_required");
      const { error } = await supabase.from("funnel_definitions" as never).delete().eq("id", id).eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export type AutomationWorkflowRow = {
  id: string; project_id: string; name: string; enabled: boolean;
  trigger: unknown; conditions: unknown[]; wait_minutes: number; actions: unknown[];
  created_at: string; updated_at: string;
};

export function useAutomationWorkflows(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["automation-workflows", projectId],
    queryFn: async (): Promise<AutomationWorkflowRow[]> => {
      const { data, error } = await supabase.from("crm_automation_workflows" as never)
        .select("id, project_id, name, enabled, trigger, conditions, wait_seconds, actions, requires_human_confirmation, confirmation_scope, channel, consent_required, created_at, updated_at" as never)
        .eq("project_id", projectId!).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []).map((row) => { const r = row as unknown as Record<string, unknown>; return { ...r, wait_minutes: Math.floor(Number(r.wait_seconds ?? 0) / 60) } as unknown as AutomationWorkflowRow; });
    },
  });
}

export function useCreateAutomationWorkflow(projectId?: string) {
  const invalidate = useInvalidate([["automation-workflows", projectId]]);
  return useMutation({
    mutationFn: async (input: { name: string; enabled?: boolean; trigger: unknown; conditions?: unknown[]; wait_minutes?: number; actions: unknown[] }) => {
      if (!projectId) throw new Error("project_required");
      if (!input.name.trim() || input.actions.length === 0) throw new Error("invalid_workflow");
      const { data, error } = await supabase.from("crm_automation_workflows" as never)
        .insert({ project_id: projectId, name: input.name.trim(), enabled: input.enabled ?? true, trigger: input.trigger, conditions: input.conditions ?? [], wait_seconds: Math.max(0, Math.min(31536000, Math.trunc((input.wait_minutes ?? 0) * 60))), actions: input.actions } as never)
        .select("id" as never).single();
      if (error) throw error;
      return data as unknown as { id: string };
    },
    onSuccess: invalidate,
  });
}

export function useUpdateAutomationWorkflow(projectId?: string) {
  const invalidate = useInvalidate([["automation-workflows", projectId]]);
  return useMutation({
    mutationFn: async (input: { id: string; name?: string; enabled?: boolean; trigger?: unknown; conditions?: unknown[]; wait_minutes?: number; actions?: unknown[] }) => {
      if (!projectId) throw new Error("project_required");
      const { id, ...patch } = input;
      if (patch.name !== undefined && !patch.name.trim()) throw new Error("invalid_workflow_name");
      const normalized = { ...patch, ...(patch.wait_minutes === undefined ? {} : { wait_seconds: Math.max(0, Math.min(31536000, Math.trunc(patch.wait_minutes * 60))) }) }; delete (normalized as { wait_minutes?: unknown }).wait_minutes;
      const { error } = await supabase.from("crm_automation_workflows" as never).update(normalized as never).eq("id", id).eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useDeleteAutomationWorkflow(projectId?: string) {
  const invalidate = useInvalidate([["automation-workflows", projectId]]);
  return useMutation({
    mutationFn: async (id: string) => {
      if (!projectId) throw new Error("project_required");
      const { error } = await supabase.from("crm_automation_workflows" as never).delete().eq("id", id).eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export type AutomationExecutionRow = {
  id: string; workflow_id: string; event_id: string; status: string; matched: boolean;
  actions: unknown[]; scheduled_for: string | null; started_at: string | null;
  finished_at: string | null; error: string | null; created_at: string;
};

export function useAutomationExecutions(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["automation-executions", projectId],
    queryFn: async (): Promise<AutomationExecutionRow[]> => {
      const { data, error } = await supabase.from("crm_automation_runs" as never)
        .select("id, workflow_id, event_id, status, scheduled_for, executed_at, result, created_at" as never)
        .eq("project_id", projectId!).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []).map((row) => { const r = row as unknown as Record<string, unknown>; const result = (r.result && typeof r.result === "object" ? r.result : {}) as Record<string, unknown>; return { ...r, matched: Boolean(result.matched), actions: Array.isArray(result.actions) ? result.actions : [], started_at: null, finished_at: r.executed_at ?? null, error: typeof result.error === "string" ? result.error : null } as unknown as AutomationExecutionRow; });
    },
  });
}

export function useCreateAutomationExecution(projectId?: string) {
  const invalidate = useInvalidate([["automation-executions", projectId]]);
  return useMutation({
    mutationFn: async (input: { workflow_id: string; event_id: string; status?: string; matched?: boolean; actions?: unknown[]; scheduled_for?: string | null; error?: string | null }) => {
      if (!projectId) throw new Error("project_required");
      const { data, error } = await supabase.from("crm_automation_runs" as never)
        .insert({ project_id: projectId, workflow_id: input.workflow_id, event_id: input.event_id, status: input.status ?? "pending", scheduled_for: input.scheduled_for ?? null, result: { matched: input.matched ?? false, actions: input.actions ?? [], ...(input.error ? { error: input.error } : {}) } } as never)
        .select("id" as never).single();
      if (error) throw error;
      return data as unknown as { id: string };
    },
    onSuccess: invalidate,
  });
}

export type AlertRow = {
  id: string; project_id: string; title: string; detail: string | null; severity: string;
  rule_id: string | null; fingerprint: string | null; source: string | null; window_key: string | null;
  resolved: boolean; created_at: string;
};

export function useAlerts(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["alerts", projectId],
    queryFn: async (): Promise<AlertRow[]> => {
      const { data, error } = await supabase.from("alerts" as never)
        .select("id, project_id, title, detail, severity, rule_id, fingerprint, source, window_key, resolved, created_at" as never)
        .eq("project_id", projectId!).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as AlertRow[];
    },
  });
}

export function useCreateAlert(projectId?: string) {
  const invalidate = useInvalidate([["alerts", projectId]]);
  return useMutation({
    mutationFn: async (input: {
      title: string; detail?: string | null; severity: "info" | "warning" | "critical";
      rule_id?: string | null; fingerprint?: string | null; source?: string | null; window_key?: string | null;
    }) => {
      if (!projectId) throw new Error("project_required");
      if (!input.title.trim()) throw new Error("alert_title_required");
      const { data, error } = await supabase.from("alerts" as never)
        .upsert({
          project_id: projectId,
          title: input.title.trim(),
          detail: input.detail ?? null,
          severity: input.severity,
          rule_id: input.rule_id ?? null,
          fingerprint: input.fingerprint ?? null,
          source: input.source ?? "ninja_alert_engine",
          window_key: input.window_key ?? null,
          resolved: false,
        } as never, { onConflict: "project_id,fingerprint", ignoreDuplicates: true })
        .select("id" as never).maybeSingle();
      if (error) throw error;
      return data as unknown as { id: string } | null;
    },
    onSuccess: invalidate,
  });
}

export function useResolveAlert(projectId?: string) {
  const invalidate = useInvalidate([["alerts", projectId]]);
  return useMutation({
    mutationFn: async (id: string) => {
      if (!projectId) throw new Error("project_required");
      const { error } = await supabase.from("alerts" as never).update({ resolved: true } as never).eq("id", id).eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}
