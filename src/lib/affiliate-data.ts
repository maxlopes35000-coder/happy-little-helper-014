import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Conversion } from "@/services/affiliate-ledger";

export function useAffiliateConversions(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["affiliate-conversions", projectId],
    queryFn: async (): Promise<Conversion[]> => {
      const { data, error } = await supabase.from("affiliate_conversions")
        .select("id, affiliate_id, order_id, commission_cents, currency, status, eligible_at, approved_at, paid_at, payout_reference, reversed_reason, created_at")
        .eq("project_id", projectId!).order("created_at", { ascending: false }).limit(500);
      if (error) throw error;
      return (data ?? []).map((r) => ({
        id: r.id, affiliateId: r.affiliate_id, orderId: r.order_id, commissionCents: Number(r.commission_cents), currency: r.currency,
        status: r.status, eligibleAt: r.eligible_at, approvedAt: r.approved_at, paidAt: r.paid_at, payoutReference: r.payout_reference,
        reversedReason: r.reversed_reason, createdAt: r.created_at,
      }));
    },
  });
}

export function useRefundWindow(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["affiliate-refund-window", projectId],
    queryFn: async (): Promise<number | null> => {
      const { data, error } = await supabase.from("commerce_settings").select("affiliate_refund_window_days").eq("project_id", projectId!).maybeSingle();
      if (error) throw error;
      return typeof data?.affiliate_refund_window_days === "number" ? data.affiliate_refund_window_days : null;
    },
  });
}

export function useSaveRefundWindow(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (days: number) => {
      if (!projectId) throw new Error("no_project");
      if (!Number.isInteger(days) || days < 0 || days > 365) throw new Error("invalid_window");
      const { error } = await supabase.from("commerce_settings").upsert({ project_id: projectId, affiliate_refund_window_days: days } as never, { onConflict: "project_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["affiliate-refund-window", projectId] }),
  });
}

/** Moves pending commissions whose anti-refund window ended (and whose order is still paid) to approved. Returns how many moved. */
export function usePromoteCommissions(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<number> => {
      if (!projectId) throw new Error("no_project");
      const { data, error } = await supabase.rpc("commerce_promote_affiliate_commissions", { _project: projectId });
      if (error) throw error;
      return Number(data ?? 0);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["affiliate-conversions", projectId] }),
  });
}

/** Records that you already paid this commission outside the platform (Pix, transfer…). Does not move money. */
export function useMarkCommissionPaid(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { conversionId: string; reference: string }) => {
      const { error } = await supabase.rpc("commerce_mark_commission_paid", { _conversion: input.conversionId, _payout_reference: input.reference });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["affiliate-conversions", projectId] }),
  });
}

export function affiliateErrorMessage(error: unknown): string {
  const msg = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : String(error ?? "");
  if (msg.includes("commission_not_eligible")) return "Esta comissão ainda não pode ser paga: a carência não terminou ou o pedido foi reembolsado.";
  if (msg.includes("payout_reference_required")) return "Informe a referência do pagamento (ex.: código do Pix).";
  if (msg.includes("forbidden") || /permission|policy|42501/i.test(msg)) return "Só quem gerencia o projeto pode fazer isso.";
  if (/duplicate|23505/i.test(msg)) return "Já existe um afiliado com esse código.";
  if (msg.includes("invalid_window")) return "Use um número inteiro de dias entre 0 e 365.";
  if (msg.includes("no_project") || msg.includes("project_required")) return "Selecione um projeto primeiro.";
  return "Não foi possível concluir agora. Tente de novo em instantes.";
}
