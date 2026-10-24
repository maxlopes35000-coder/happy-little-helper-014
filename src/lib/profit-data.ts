import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { buildProfitStatement, lastNDays, type OperatingCost, type ProfitStatement } from "@/services/ninja-profit";

export type OperatingCostRecord = OperatingCost & { category: string; notes: string };

const mapCost = (r: { id: string; name: string; category: string; amount_cents: number; currency: string; recurrence: string; starts_on: string; ends_on: string | null; notes: string | null }): OperatingCostRecord => ({
  id: r.id, name: r.name, category: r.category, amountCents: Number(r.amount_cents), currency: r.currency,
  recurrence: r.recurrence === "unico" ? "unico" : "mensal", startsOn: r.starts_on, endsOn: r.ends_on, notes: r.notes ?? "",
});

export function useOperatingCosts(projectId?: string) {
  return useQuery({
    enabled: Boolean(projectId),
    queryKey: ["operating-costs", projectId],
    queryFn: async (): Promise<OperatingCostRecord[]> => {
      const { data, error } = await supabase.from("operating_costs")
        .select("id, name, category, amount_cents, currency, recurrence, starts_on, ends_on, notes")
        .eq("project_id", projectId!).order("starts_on", { ascending: false });
      if (error) throw error;
      return (data ?? []).map(mapCost);
    },
  });
}

export type ProfitResult = ProfitStatement & { startDate: string; endDate: string };

export function useProfitStatement(projectId: string | undefined, days: number, costs: OperatingCostRecord[] | undefined) {
  return useQuery({
    enabled: Boolean(projectId) && costs !== undefined,
    queryKey: ["profit-statement", projectId, days, costs?.map((c) => `${c.id}:${c.amountCents}:${c.startsOn}:${c.endsOn}:${c.recurrence}:${c.currency}`).join("|")],
    staleTime: 30_000,
    queryFn: async (): Promise<ProfitResult> => {
      const range = lastNDays(days);
      const [orders, products, metrics, commissions] = await Promise.all([
        supabase.from("orders").select("status, amount_cents, fee_cents, currency, product_id, quantity, data_kind").eq("project_id", projectId!).gte("created_at", range.startIso).lt("created_at", range.endIsoExclusive),
        supabase.from("products").select("id, cost_cents").eq("project_id", projectId!),
        supabase.from("daily_metrics").select("spend_cents").eq("project_id", projectId!).gte("metric_date", range.startDate).lte("metric_date", range.endDate),
        supabase.from("affiliate_conversions").select("commission_cents, currency, status").eq("project_id", projectId!).gte("created_at", range.startIso).lt("created_at", range.endIsoExclusive),
      ]);
      for (const r of [orders, products, metrics, commissions]) if (r.error) throw r.error;
      const statement = buildProfitStatement({
        orders: (orders.data ?? []).map((o) => ({ status: o.status, amountCents: Number(o.amount_cents), feeCents: Number(o.fee_cents), currency: o.currency, productId: o.product_id, quantity: Number(o.quantity), dataKind: String(o.data_kind) })),
        productCosts: new Map((products.data ?? []).map((p) => [p.id, Number(p.cost_cents)])),
        mediaSpendCents: (metrics.data ?? []).reduce((t, m) => t + Number(m.spend_cents ?? 0), 0),
        commissions: (commissions.data ?? []).map((c) => ({ commissionCents: Number(c.commission_cents), currency: c.currency, status: c.status })),
        operatingCosts: costs ?? [],
        periodStart: range.startDate,
        periodEnd: range.endDate,
        fallbackCurrency: costs?.[0]?.currency ?? "BRL",
      });
      return { ...statement, startDate: range.startDate, endDate: range.endDate };
    },
  });
}

export type SaveCostInput = { id?: string | null; name: string; category: string; amountCents: number; currency: string; recurrence: "mensal" | "unico"; startsOn: string; endsOn: string | null; notes: string };

export function useSaveOperatingCost(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SaveCostInput) => {
      if (!projectId) throw new Error("no_project");
      const row = { name: input.name.trim(), category: input.category, amount_cents: input.amountCents, currency: input.currency, recurrence: input.recurrence, starts_on: input.startsOn, ends_on: input.recurrence === "unico" ? null : input.endsOn, notes: input.notes.trim() || null };
      if (input.id) {
        const { error } = await supabase.from("operating_costs").update(row).eq("id", input.id).eq("project_id", projectId);
        if (error) throw error;
        return;
      }
      // workspace_id is derived by a BEFORE trigger from project_id; the generated Insert type still marks it required.
      const { error } = await supabase.from("operating_costs").insert({ ...row, project_id: projectId } as never);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["operating-costs", projectId] }),
  });
}

export function useDeleteOperatingCost(projectId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!projectId) throw new Error("no_project");
      const { error } = await supabase.from("operating_costs").delete().eq("id", id).eq("project_id", projectId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["operating-costs", projectId] }),
  });
}

export function profitErrorMessage(error: unknown) {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  if (msg.includes("no_project")) return "Selecione um projeto antes de salvar.";
  if (/permission|policy|42501/i.test(msg)) return "Você não tem permissão para alterar este projeto.";
  if (/check constraint|23514/i.test(msg)) return "Confira os valores: o custo precisa ser maior que zero e o fim não pode ser antes do início.";
  return "Não foi possível salvar agora. Tente de novo em instantes.";
}
