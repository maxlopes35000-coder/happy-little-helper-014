import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Channel, PostStatus } from "@/services/distribution-queue";
import type { MsgChannel, Recipient } from "@/services/crm-messages";

// ───────────── Publishing queue ─────────────
export type PostRow = {
  id: string; channel: Channel; channel_kind: "own" | "third_party"; body: string; link_url: string | null; final_url: string | null; utm_campaign: string | null;
  creator_asset_id: string | null; scheduled_for: string | null; status: PostStatus; published_at: string | null; published_url: string | null; created_at: string;
};
export type AssetOption = { id: string; name: string; asset_type: string; usage_rights: string | null };
const qKey = (p?: string) => ["distribution", p] as const;

export function usePosts(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...qKey(projectId), "posts"],
    queryFn: async (): Promise<PostRow[]> => {
      const { data, error } = await supabase.from("distribution_posts").select("id,channel,channel_kind,body,link_url,final_url,utm_campaign,creator_asset_id,scheduled_for,status,published_at,published_url,created_at").eq("project_id", projectId!).order("scheduled_for", { ascending: true, nullsFirst: false }).limit(500);
      if (error) throw error;
      return (data ?? []) as unknown as PostRow[];
    },
  });
}

export function useAssetOptions(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...qKey(projectId), "assets"],
    queryFn: async (): Promise<AssetOption[]> => {
      const { data, error } = await supabase.from("creator_assets").select("id,name,asset_type,usage_rights").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(300);
      if (error) throw error;
      return (data ?? []) as AssetOption[];
    },
  });
}

export type PostWrite = { channel: Channel; body: string; link_url: string | null; final_url: string | null; utm_campaign: string | null; creator_asset_id: string | null; scheduled_for: string | null; status: PostStatus; published_url?: string | null };

export function useSavePost(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: Partial<PostWrite> & { id?: string }) => {
      if (!projectId) throw new Error("project_required");
      const q = id
        ? supabase.from("distribution_posts").update(input).eq("id", id).eq("project_id", projectId)
        : supabase.from("distribution_posts").insert({ project_id: projectId, ...(input as PostWrite) });
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qKey(projectId) }),
  });
}

/** Inserts several drafts at once (copies of one post for other channels). Rows are drafts: nothing is published. */
export function useInsertPosts(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rows: PostWrite[]) => {
      if (!projectId) throw new Error("project_required");
      if (!rows.length) return;
      const { error } = await supabase.from("distribution_posts").insert(rows.map((r) => ({ project_id: projectId, ...r })));
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qKey(projectId) }),
  });
}

export function useDeletePost(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("distribution_posts").delete().eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qKey(projectId) }),
  });
}

// ───────────── CRM messages ─────────────
export type TemplateRow = { id: string; name: string; channel: MsgChannel; subject: string | null; body: string; updated_at: string };
export type SentRow = { id: string; customer_id: string; kind: string; body: string; occurred_at: string };
const mKey = (p?: string) => ["crm-messages", p] as const;

export function useTemplates(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...mKey(projectId), "templates"],
    queryFn: async (): Promise<TemplateRow[]> => {
      const { data, error } = await supabase.from("crm_message_templates").select("id,name,channel,subject,body,updated_at").eq("project_id", projectId!).order("updated_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as TemplateRow[];
    },
  });
}

export function useRecipients(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...mKey(projectId), "recipients"],
    queryFn: async (): Promise<Recipient[]> => {
      const { data, error } = await supabase.from("customers").select("id,name,email,phone,consent_status,tags").eq("project_id", projectId!).order("name", { ascending: true }).limit(2000);
      if (error) throw error;
      return (data ?? []) as unknown as Recipient[];
    },
  });
}

export function useSentMessages(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...mKey(projectId), "sent"],
    queryFn: async (): Promise<SentRow[]> => {
      const { data, error } = await supabase.from("customer_interactions").select("id,customer_id,kind,body,occurred_at").eq("project_id", projectId!).in("kind", ["email", "whatsapp"]).like("body", "[Mensagem enviada]%").order("occurred_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as SentRow[];
    },
  });
}

export function useSaveTemplate(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: { id?: string; name: string; channel: MsgChannel; subject: string | null; body: string }) => {
      if (!projectId) throw new Error("project_required");
      const q = id
        ? supabase.from("crm_message_templates").update(input).eq("id", id).eq("project_id", projectId)
        : supabase.from("crm_message_templates").insert({ project_id: projectId, ...input });
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: mKey(projectId) }),
  });
}

export function useDeleteTemplate(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("crm_message_templates").delete().eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: mKey(projectId) }),
  });
}

/** Records that the person sent the message (the app did not send it). */
export function useMarkSent(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ customerId, channel, text }: { customerId: string; channel: MsgChannel; text: string }) => {
      if (!projectId) throw new Error("project_required");
      const { error } = await supabase.from("customer_interactions").insert({ project_id: projectId, customer_id: customerId, kind: channel, body: `[Mensagem enviada] ${text}`.slice(0, 2000) });
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: mKey(projectId) });
      void qc.invalidateQueries({ queryKey: ["crm", projectId] });
    },
  });
}

export function distributionErrorMessage(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : "";
  if (m.includes("published_url_required")) return "Cole o endereço do post publicado.";
  if (m.includes("schedule_required")) return "Escolha data e hora para agendar.";
  if (m.includes("asset_not_in_project")) return "Essa mídia não é deste projeto.";
  if (/check constraint|violates/i.test(m)) return "Algum campo está fora do formato (links precisam começar com https://).";
  if (/row-level security|permission/i.test(m)) return "Sem permissão para alterar este projeto.";
  return "Não foi possível salvar. Tente de novo.";
}
