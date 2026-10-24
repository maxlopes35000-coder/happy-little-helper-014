import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  KIND_LABEL,
  STATUS_LABEL,
  sanitizeFlags,
  type FlagAnswers,
  type OpportunityDraft,
  type OpportunityKind,
  type OpportunityStatus,
  type RiskLevel,
} from "@/services/income-discovery";

export type IncomeOpportunity = OpportunityDraft & { id: string; riskLevel: RiskLevel; updatedAt: string };

const asKind = (v: string): OpportunityKind => (v in KIND_LABEL ? (v as OpportunityKind) : "outro");
const asStatus = (v: string): OpportunityStatus => (v in STATUS_LABEL ? (v as OpportunityStatus) : "investigar");
const asRisk = (v: string): RiskLevel => (v === "baixo" || v === "atencao" || v === "alto" ? v : "nao_avaliado");

export function useIncomeOpportunities(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["income-opportunities", projectId],
    queryFn: async (): Promise<IncomeOpportunity[]> => {
      const { data, error } = await supabase
        .from("income_opportunities")
        .select("id, name, kind, source_url, commission_text, payout_terms, notes, red_flags, risk_level, status, updated_at")
        .eq("project_id", projectId!)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        kind: asKind(r.kind),
        sourceUrl: r.source_url ?? "",
        commissionText: r.commission_text ?? "",
        payoutTerms: r.payout_terms ?? "",
        notes: r.notes ?? "",
        flags: sanitizeFlags(r.red_flags),
        riskLevel: asRisk(r.risk_level),
        status: asStatus(r.status),
        updatedAt: r.updated_at,
      }));
    },
  });
}

/** Saves and returns the stored row's risk level as recomputed by the database trigger. */
export function useSaveIncomeOpportunity(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: OpportunityDraft & { id?: string | null }): Promise<{ id: string; riskLevel: RiskLevel }> => {
      if (!projectId) throw new Error("no_project");
      const row = {
        name: input.name.trim(),
        kind: input.kind,
        source_url: input.sourceUrl.trim() || null,
        commission_text: input.commissionText.trim() || null,
        payout_terms: input.payoutTerms.trim() || null,
        notes: input.notes.trim() || null,
        red_flags: input.flags as FlagAnswers,
        status: input.status,
      };
      if (input.id) {
        const { data, error } = await supabase.from("income_opportunities").update(row).eq("id", input.id).eq("project_id", projectId).select("id, risk_level").single();
        if (error) throw error;
        return { id: data.id, riskLevel: asRisk(data.risk_level) };
      }
      const { data, error } = await supabase
        .from("income_opportunities")
        // workspace_id is derived by a BEFORE trigger from project_id; the generated Insert type still marks it required.
        .insert({ ...row, project_id: projectId } as never)
        .select("id, risk_level")
        .single();
      if (error) throw error;
      return { id: data.id, riskLevel: asRisk(data.risk_level) };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["income-opportunities", projectId] }),
  });
}

export function useDeleteIncomeOpportunity(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!projectId) throw new Error("no_project");
      const { error } = await supabase.from("income_opportunities").delete().eq("id", id).eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["income-opportunities", projectId] }),
  });
}

/** Maps backend errors to safe pt-BR messages. */
export function incomeErrorMessage(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  if (msg.includes("approval_blocked_by_risk")) return "Não foi possível aprovar: o checklist precisa estar completo e sem nenhum sinal crítico.";
  if (msg.includes("no_project")) return "Selecione um projeto antes de salvar.";
  if (/permission|policy|42501/i.test(msg)) return "Você não tem permissão para alterar este projeto.";
  return "Não foi possível salvar agora. Tente de novo em instantes.";
}
