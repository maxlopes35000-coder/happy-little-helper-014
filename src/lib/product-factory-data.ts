import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { RightsClass, RightsEvidence } from "@/services/product-rights";
import type { AnalysisResult } from "@/services/product-intelligence";
import type { QualityCheck } from "@/services/product-doc";

export const factoryKey = (p?: string) => ["product-factory", p] as const;

export type CandidateRow = {
  id: string; title: string; category: string | null; niche: string | null; description: string | null; audience: string | null; country: string | null;
  language: string | null; product_kind: string; format: string; source_id: string; source_url: string | null; collected_at: string; observed_price_cents: number | null;
  currency: string | null; distribution_model: string | null; confidence: string; status: string; notes: string | null; created_at: string;
  rights: (RightsEvidence & { id: string; approved_by: string | null; updated_at: string }) | null;
  analysis: { id: string; verdict: string; result: AnalysisResult; created_at: string } | null;
};
export type JobRow = { id: string; query: string; country: string | null; method: string; sources: string[]; found: number; imported: number; duplicates: number; blocked_rights: number; errors: string[]; created_at: string };
export type BuildRow = {
  id: string; title: string; product_type: string; audience: string | null; goal: string | null; depth: "essencial" | "completo" | "aprofundado"; language: string;
  rights_basis: "own_content" | "licensed_candidate"; own_content_confirmed: boolean; candidate_id: string | null; theme: { id?: string }; doc: unknown;
  manual_checks: Record<string, boolean>; quality: { ok: boolean; checks: QualityCheck[] } | null; quality_checked_at: string | null; status: string;
  planned_price_cents: number | null; unit_cost_cents: number | null; payment_fee_pct: number | null; tax_pct: number | null; currency: string; sales_product_id: string | null;
  approved_at: string | null; updated_at: string; created_at: string;
};
export type VersionRow = { id: string; version: number; note: string | null; file_path: string | null; file_bytes: number | null; page_count: number | null; created_at: string };

export function useCandidates(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...factoryKey(projectId), "candidates"],
    queryFn: async (): Promise<CandidateRow[]> => {
      const [c, r, a] = await Promise.all([
        supabase.from("product_candidates").select("id,title,category,niche,description,audience,country,language,product_kind,format,source_id,source_url,collected_at,observed_price_cents,currency,distribution_model,confidence,status,notes,created_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(500),
        supabase.from("product_rights_evidence").select("*").eq("project_id", projectId!).limit(1000),
        supabase.from("product_analyses").select("id,candidate_id,verdict,result,created_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(1000),
      ]);
      if (c.error) throw c.error;
      if (r.error) throw r.error;
      if (a.error) throw a.error;
      const rights = new Map((r.data ?? []).map((x) => [x.candidate_id, x]));
      const latest = new Map<string, CandidateRow["analysis"]>();
      for (const x of a.data ?? []) if (!latest.has(x.candidate_id)) latest.set(x.candidate_id, { id: x.id, verdict: x.verdict, result: x.result as unknown as AnalysisResult, created_at: x.created_at });
      return (c.data ?? []).map((x) => ({ ...x, rights: (rights.get(x.id) ?? null) as CandidateRow["rights"], analysis: latest.get(x.id) ?? null }));
    },
  });
}

export function useResearchJobs(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...factoryKey(projectId), "jobs"],
    queryFn: async (): Promise<JobRow[]> => {
      const { data, error } = await supabase.from("product_research_jobs").select("id,query,country,method,sources,found,imported,duplicates,blocked_rights,errors,created_at").eq("project_id", projectId!).order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      return (data ?? []) as unknown as JobRow[];
    },
  });
}

export function useBuilds(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: [...factoryKey(projectId), "builds"],
    queryFn: async (): Promise<BuildRow[]> => {
      const { data, error } = await supabase.from("product_builds").select("*").eq("project_id", projectId!).order("updated_at", { ascending: false }).limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as BuildRow[];
    },
  });
}

export function useVersions(buildId?: string) {
  return useQuery({
    enabled: Boolean(buildId),
    queryKey: ["product-factory-versions", buildId],
    queryFn: async (): Promise<VersionRow[]> => {
      const { data, error } = await supabase.from("product_build_versions").select("id,version,note,file_path,file_bytes,page_count,created_at").eq("build_id", buildId!).order("version", { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as VersionRow[];
    },
  });
}

export function useLaunch(buildId?: string) {
  return useQuery({
    enabled: Boolean(buildId),
    queryKey: ["product-factory-launch", buildId],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_launches").select("offer,campaign_draft_id,updated_at").eq("build_id", buildId!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function factoryErrorMessage(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
  if (m.includes("license_doc_required")) return "Para uma licença verificada, informe o endereço (https) do documento da licença.";
  if (m.includes("build_published")) return "Produto publicado não pode ser alterado. Crie uma nova versão.";
  if (m.includes("server_check_required")) return "Esse status só muda pela revisão automática.";
  if (m.includes("approval_required")) return "Aprove para venda antes de marcar como publicado.";
  if (m.includes("sales_product_required")) return "Cadastre o produto em Vendas antes de publicar.";
  if (m.includes("row-level security") || m.includes("permission")) return "Seu papel neste projeto só permite ver.";
  if (m.includes("duplicate key")) return "Já existe um registro igual.";
  return "Não foi possível salvar. Tente de novo.";
}

export function useSaveRights(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { candidateId: string } & RightsEvidence & { rights_class: RightsClass }) => {
      const { candidateId, ...rest } = input;
      const row = { candidate_id: candidateId, project_id: projectId!, rights_class: rest.rights_class, holder: rest.holder || null, origin: rest.origin || null, url: rest.url || null, license_doc_url: rest.license_doc_url || null, can_modify: Boolean(rest.can_modify), can_distribute: Boolean(rest.can_distribute), can_resell: Boolean(rest.can_resell), restrictions: rest.restrictions || null, valid_until: rest.valid_until || null, confirmed: Boolean(rest.confirmed) };
      const { error } = await supabase.from("product_rights_evidence").upsert(row, { onConflict: "candidate_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: factoryKey(projectId) }),
  });
}

export function useUpdateCandidate(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; status?: string; notes?: string | null }) => {
      const { id, ...patch } = input;
      const { error } = await supabase.from("product_candidates").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: factoryKey(projectId) }),
  });
}

export function useSaveBuild(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<Omit<BuildRow, "quality" | "quality_checked_at" | "approved_at" | "created_at" | "updated_at">> & { id?: string }) => {
      const { id, ...patch } = input;
      if (id) {
        const { error } = await supabase.from("product_builds").update(patch as never).eq("id", id);
        if (error) throw error;
        return id;
      }
      const { data, error } = await supabase.from("product_builds").insert({ ...(patch as object), project_id: projectId! } as never).select("id").single();
      if (error) throw error;
      return (data as { id: string }).id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: factoryKey(projectId) }),
  });
}

export function useDeleteBuild(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("product_builds").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: factoryKey(projectId) }),
  });
}

/** Saves the exact PDF the person previewed (same bytes) as an immutable version. */
export function useExportVersion(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { buildId: string; doc: unknown; bytes: Uint8Array; pages: number; note: string | null; fileName: string }) => {
      const path = `${projectId}/factory/${input.buildId}/${Date.now()}-${input.fileName}`;
      const up = await supabase.storage.from("creator-media").upload(path, new Blob([input.bytes as BlobPart], { type: "application/pdf" }), { contentType: "application/pdf", upsert: false });
      if (up.error) throw up.error;
      const { error } = await supabase.from("product_build_versions").insert({ build_id: input.buildId, project_id: projectId!, version: 0, doc: input.doc as never, note: input.note, file_path: path, file_bytes: input.bytes.byteLength, page_count: input.pages });
      if (error) { await supabase.storage.from("creator-media").remove([path]); throw error; }
    },
    onSuccess: (_d, v) => { qc.invalidateQueries({ queryKey: ["product-factory-versions", v.buildId] }); qc.invalidateQueries({ queryKey: factoryKey(projectId) }); },
  });
}

export async function versionDownloadUrl(path: string, name: string) {
  const { data, error } = await supabase.storage.from("creator-media").createSignedUrl(path, 300, { download: name });
  if (error || !data) throw error ?? new Error("no url");
  return data.signedUrl;
}

export function useSaveOffer(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { buildId: string; offer: unknown }) => {
      const { error } = await supabase.from("product_launches").upsert({ build_id: input.buildId, project_id: projectId!, offer: input.offer as never }, { onConflict: "build_id" });
      if (error) throw error;
    },
    onSuccess: (_d, v) => { qc.invalidateQueries({ queryKey: ["product-factory-launch", v.buildId] }); qc.invalidateQueries({ queryKey: factoryKey(projectId) }); },
  });
}
