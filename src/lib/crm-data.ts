import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ConsentStatus, ContactOrder, ContactRow, ContactStage, InteractionKind } from "@/services/crm-contacts";

const CONTACT_COLUMNS = "id,name,email,phone,stage,tags,notes,consent_status,consent_source,consent_at,entry_mode,first_source,created_at,updated_at";

export type InteractionRow = { id: string; customer_id: string; kind: InteractionKind; body: string; occurred_at: string; created_at: string };

const key = (projectId?: string) => ["crm", projectId] as const;

export function useContacts(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...key(projectId), "contacts"],
    queryFn: async (): Promise<ContactRow[]> => {
      const { data, error } = await supabase.from("customers").select(CONTACT_COLUMNS).eq("project_id", projectId!).order("updated_at", { ascending: false }).limit(2000);
      if (error) throw error;
      return (data ?? []) as unknown as ContactRow[];
    },
  });
}

/** Orders linked to a contact (any data kind; the pure summary keeps only OBSERVED). */
export function useContactOrders(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...key(projectId), "orders"],
    queryFn: async (): Promise<ContactOrder[]> => {
      const { data, error } = await supabase.from("orders").select("id,customer_id,status,amount_cents,currency,data_kind,created_at,paid_at").eq("project_id", projectId!).not("customer_id", "is", null).order("created_at", { ascending: false }).limit(5000);
      if (error) throw error;
      return (data ?? []) as unknown as ContactOrder[];
    },
  });
}

export type ContactWrite = {
  name: string | null; email: string | null; phone: string | null; stage: ContactStage; tags: string[];
  notes: string | null; consent_status: ConsentStatus; consent_source: string | null;
};

export function useCreateContact(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ContactWrite) => {
      if (!projectId) throw new Error("project_required");
      const { data, error } = await supabase.from("customers").insert({ project_id: projectId, ...input }).select("id").single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(projectId) }),
  });
}

export function useUpdateContact(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: Partial<ContactWrite> & { id: string }) => {
      const { error } = await supabase.from("customers").update(patch).eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(projectId) }),
  });
}

export function useDeleteContact(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("customers").delete().eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(projectId) }),
  });
}

export function useInteractions(projectId?: string, customerId?: string | null) {
  return useQuery({
    enabled: Boolean(projectId && customerId),
    queryKey: [...key(projectId), "interactions", customerId],
    queryFn: async (): Promise<InteractionRow[]> => {
      const { data, error } = await supabase.from("customer_interactions").select("id,customer_id,kind,body,occurred_at,created_at").eq("customer_id", customerId!).order("occurred_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as InteractionRow[];
    },
  });
}

export function useAddInteraction(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { customer_id: string; kind: InteractionKind; body: string; occurred_at?: string }) => {
      // project_id is derived from the contact by the database trigger
      const { error } = await supabase.from("customer_interactions").insert({ ...input, project_id: projectId! });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(projectId) }),
  });
}

export function useDeleteInteraction(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("customer_interactions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(projectId) }),
  });
}
