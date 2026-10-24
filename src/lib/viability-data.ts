import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  EMPTY_INPUTS,
  EMPTY_TEST,
  sanitizeAnswers,
  type ChecklistAnswers,
  type GateDecision,
  type ManualStage,
  type TestResults,
  type ValidationStatus,
  type ViabilityInputs,
} from "@/services/ninja-viability";

export type ViabilityRecord = {
  id: string;
  name: string;
  productId: string | null;
  inputs: ViabilityInputs;
  test: TestResults;
  checklist: ChecklistAnswers;
  manualStage: ManualStage | null;
  criterion: string;
  period: string;
  nextAction: string;
  gateDecision: GateDecision;
  validationStatus: ValidationStatus;
  updatedAt: string;
};

export type ViabilityHistoryRow = { id: string; gate_decision: string; validation_status: string; changed_at: string };

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Rows from the database are untrusted: rebuild typed inputs field by field. */
function parseInputs(raw: unknown, mode: string): ViabilityInputs {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const evidence = r.evidence === "estimada" || r.evidence === "observada" ? r.evidence : "nenhuma";
  return {
    ...EMPTY_INPUTS,
    mode: mode === "affiliate" ? "affiliate" : "own",
    currency: typeof r.currency === "string" && /^[A-Z]{3}$/.test(r.currency) ? r.currency : EMPTY_INPUTS.currency,
    priceCents: num(r.priceCents), productCostCents: num(r.productCostCents), commissionPct: num(r.commissionPct),
    shippingCents: num(r.shippingCents), paymentFeePct: num(r.paymentFeePct), paymentFeeFixedCents: num(r.paymentFeeFixedCents),
    taxPct: num(r.taxPct), refundRatePct: num(r.refundRatePct), otherCostsCents: num(r.otherCostsCents), cpaCents: num(r.cpaCents),
    conversionRatePct: num(r.conversionRatePct), testBudgetCents: num(r.testBudgetCents), evidence,
  };
}

function parseTest(raw: unknown): TestResults {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const status = r.status === "em_andamento" || r.status === "encerrado" ? r.status : "nao_iniciado";
  return { ...EMPTY_TEST, status, spendCents: num(r.spendCents), revenueCents: num(r.revenueCents), orders: num(r.orders) };
}

export function useViabilityAssessments(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["viability", projectId],
    queryFn: async (): Promise<ViabilityRecord[]> => {
      const { data, error } = await supabase
        .from("product_viability_assessments")
        .select("id, name, product_id, mode, inputs, test_results, checklist, manual_stage, validation_criterion, validation_period, next_action, gate_decision, validation_status, updated_at")
        .eq("project_id", projectId!)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        productId: row.product_id,
        inputs: parseInputs(row.inputs, row.mode),
        test: parseTest(row.test_results),
        checklist: sanitizeAnswers(row.checklist),
        manualStage: (row.manual_stage as ManualStage | null) ?? null,
        criterion: row.validation_criterion ?? "",
        period: row.validation_period ?? "",
        nextAction: row.next_action ?? "",
        gateDecision: row.gate_decision as GateDecision,
        validationStatus: row.validation_status as ValidationStatus,
        updatedAt: row.updated_at,
      }));
    },
  });
}

export function useViabilityHistory(assessmentId?: string | null) {
  return useQuery({
    enabled: Boolean(assessmentId),
    queryKey: ["viability-history", assessmentId],
    queryFn: async (): Promise<ViabilityHistoryRow[]> => {
      const { data, error } = await supabase
        .from("product_viability_history")
        .select("id, gate_decision, validation_status, changed_at")
        .eq("assessment_id", assessmentId!)
        .order("changed_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export type SaveViabilityInput = Omit<ViabilityRecord, "id" | "updatedAt"> & { id?: string | null };

export function useSaveViability(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SaveViabilityInput): Promise<string> => {
      if (!projectId) throw new Error("no_project");
      const { mode, ...inputs } = input.inputs;
      const row = {
        name: input.name.trim(),
        product_id: input.productId,
        mode,
        inputs,
        test_results: input.test,
        checklist: input.checklist,
        manual_stage: input.manualStage,
        validation_criterion: input.criterion.trim() || null,
        validation_period: input.period.trim() || null,
        next_action: input.nextAction.trim() || null,
        gate_decision: input.gateDecision,
        validation_status: input.validationStatus,
      };
      if (input.id) {
        const { error } = await supabase.from("product_viability_assessments").update(row).eq("id", input.id).eq("project_id", projectId);
        if (error) throw error;
        return input.id;
      }
      const { data, error } = await supabase.from("product_viability_assessments")
      // workspace_id is derived by a BEFORE trigger from project_id; the generated Insert type still marks it required.
      .insert({ ...row, project_id: projectId } as never).select("id").single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ["viability", projectId] });
      qc.invalidateQueries({ queryKey: ["viability-history", id] });
    },
  });
}

export function useDeleteViability(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("product_viability_assessments").delete().eq("id", id).eq("project_id", projectId!);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["viability", projectId] }),
  });
}
