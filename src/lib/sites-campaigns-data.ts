import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type SiteRow = Tables<"sites">;
export type DraftRow = Tables<"campaign_drafts">;

export function friendlyDbError(e: unknown): string {
  const m = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e);
  if (m.includes("sites_project_url_uq")) return "Esse site já está cadastrado.";
  if (m.includes("product_not_in_project")) return "Esse produto não pertence ao projeto.";
  if (m.includes("currency_required")) return "Informe a moeda do orçamento.";
  if (m.includes("row-level security") || m.includes("permission")) return "Seu papel neste projeto só permite ver.";
  if (m.includes("check constraint")) return "Algum campo está fora do formato aceito.";
  return "Não foi possível salvar agora.";
}

export function useSites(projectId?: string) {
  return useQuery({
    queryKey: ["sites", projectId], enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase.from("sites").select("*").eq("project_id", projectId!).order("created_at");
      if (error) throw error;
      return data;
    },
  });
}

export function useSeoPagesLite(projectId?: string) {
  return useQuery({
    queryKey: ["seo-pages-lite", projectId], enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase.from("seo_pages").select("id,site_url,slug,title").eq("project_id", projectId!).limit(2000);
      if (error) throw error;
      return data;
    },
  });
}

export function useGoogleConnected(projectId?: string) {
  return useQuery({
    queryKey: ["google-connection", projectId], enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase.from("integration_connections").select("provider_id,status").eq("project_id", projectId!);
      if (error) throw error;
      return (data ?? []).some((c) => /google/i.test(String(c.provider_id)) && String(c.status) === "connected");
    },
  });
}

export function useSaveSite(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { name: string; base_url: string }) => {
      const row: TablesInsert<"sites"> = { project_id: projectId!, name: v.name, base_url: v.base_url };
      const { error } = await supabase.from("sites").insert(row);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sites", projectId] }),
  });
}

export function useDeleteSite(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("sites").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sites", projectId] }),
  });
}

export function useDrafts(projectId?: string) {
  return useQuery({
    queryKey: ["campaign-drafts", projectId], enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase.from("campaign_drafts").select("*").eq("project_id", projectId!).order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useWizardRefs(projectId?: string) {
  return useQuery({
    queryKey: ["campaign-wizard-refs", projectId], enabled: !!projectId,
    queryFn: async () => {
      const [products, guardrails, connections] = await Promise.all([
        supabase.from("products").select("id,name").eq("project_id", projectId!).order("name").limit(500),
        supabase.from("campaign_guardrails").select("max_daily_budget_cents,max_daily_spend_cents").eq("project_id", projectId!),
        supabase.from("integration_connections").select("provider_id,status").eq("project_id", projectId!),
      ]);
      if (products.error) throw products.error;
      if (guardrails.error) throw guardrails.error;
      return {
        products: products.data ?? [],
        guardrails: guardrails.data ?? [],
        connectedProviders: (connections.data ?? []).filter((c) => String(c.status) === "connected").map((c) => String(c.provider_id).toLowerCase()),
      };
    },
  });
}

export function useSaveDraft(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id?: string | undefined; row: Omit<TablesInsert<"campaign_drafts">, "project_id"> }) => {
      if (v.id) {
        const { data, error } = await supabase.from("campaign_drafts").update(v.row as TablesUpdate<"campaign_drafts">).eq("id", v.id).select("*").single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase.from("campaign_drafts").insert({ ...v.row, project_id: projectId! }).select("*").single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["campaign-drafts", projectId] }),
  });
}

export function useDeleteDraft(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("campaign_drafts").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["campaign-drafts", projectId] }),
  });
}

export type SearchSnapshotRow = Tables<"site_search_snapshots">;

export function useSiteSearchSnapshots(projectId?: string) {
  return useQuery({
    queryKey: ["site-search-snapshots", projectId], enabled: !!projectId,
    queryFn: async () => {
      const { data, error } = await supabase.from("site_search_snapshots").select("*").eq("project_id", projectId!);
      if (error) throw error;
      return data;
    },
  });
}
