import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ModelingStructure } from "@/services/ad-library-reference";

export type AdCollection = { id: string; name: string; created_at: string };
export type AdReferenceItem = {
  id: string;
  collection_id: string;
  source: "meta_ad_library" | "manual_import";
  library_id: string | null;
  library_url: string | null;
  page_name: string | null;
  media_type: string | null;
  platforms: string[];
  structure: Partial<ModelingStructure>;
  notes: string | null;
  created_at: string;
};

export function useAdCollections(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["ad-collections", projectId],
    queryFn: async (): Promise<AdCollection[]> => {
      const { data, error } = await supabase.from("ad_reference_collections").select("id,name,created_at").eq("project_id", projectId!).order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAdReferenceItems(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["ad-reference-items", projectId],
    queryFn: async (): Promise<AdReferenceItem[]> => {
      const { data, error } = await supabase
        .from("ad_reference_items")
        .select("id,collection_id,source,library_id,library_url,page_name,media_type,platforms,structure,notes,created_at")
        .eq("project_id", projectId!)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as unknown as AdReferenceItem[];
    },
  });
}

export function useCreateAdCollection(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string): Promise<AdCollection> => {
      if (!projectId) throw new Error("Selecione um projeto.");
      const clean = name.trim();
      if (!clean || clean.length > 80) throw new Error("O nome da coleção deve ter entre 1 e 80 caracteres.");
      // workspace_id is filled by the database from the project.
      const { data, error } = await supabase.from("ad_reference_collections").insert({ project_id: projectId, name: clean } as never).select("id,name,created_at").single();
      if (error) throw error;
      return data as AdCollection;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["ad-collections", projectId] }),
  });
}

export function useDeleteAdCollection(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("ad_reference_collections").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["ad-collections", projectId] });
      void qc.invalidateQueries({ queryKey: ["ad-reference-items", projectId] });
    },
  });
}

export type NewAdReference = {
  collectionId: string;
  source: AdReferenceItem["source"];
  libraryId?: string | null;
  libraryUrl?: string | null;
  pageName?: string | null;
  mediaType?: string | null;
  platforms?: string[];
  structure?: Partial<ModelingStructure>;
  notes?: string | null;
};

export function useAddAdReference(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewAdReference) => {
      const { error } = await supabase.from("ad_reference_items").insert({
        collection_id: input.collectionId,
        source: input.source,
        library_id: input.libraryId ?? null,
        library_url: input.libraryUrl ?? null,
        page_name: input.pageName?.slice(0, 200) ?? null,
        media_type: input.mediaType ?? null,
        platforms: input.platforms ?? [],
        structure: (input.structure ?? {}) as never,
        notes: input.notes?.trim().slice(0, 1000) || null,
      } as never);
      if (error) {
        if (error.code === "23505") throw new Error("Este anúncio já está nesta coleção.");
        throw error;
      }
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["ad-reference-items", projectId] }),
  });
}

export function useUpdateAdReferenceStructure(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, structure }: { id: string; structure: ModelingStructure }) => {
      const { error } = await supabase.from("ad_reference_items").update({ structure: structure as never }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["ad-reference-items", projectId] }),
  });
}

export function useDeleteAdReference(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("ad_reference_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["ad-reference-items", projectId] }),
  });
}
