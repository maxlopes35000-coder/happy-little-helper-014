import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { HelpCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { radarKeys, useRiskCeiling } from "@/lib/radar-data";
import { formatMoney } from "@/lib/ninja-data";
import { parseMoneyToCents } from "@/services/radar/test-plan";

const FILLED_BY_DATABASE = "00000000-0000-0000-0000-000000000000";
const toText = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));
const field = "min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm";

/** Teto de Risco por teste, dia, semana e mês. The database refuses any plan above them. */
export function RiskCapsEditor({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const ceiling = useRiskCeiling(projectId);
  const [v, setV] = useState({ test: "", day: "", week: "", month: "", currency: "BRL" });
  const [why, setWhy] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const c = ceiling.data;
    if (c) setV({ test: toText(c.maxTestCostCents), day: toText(c.dailyCapCents), week: toText(c.weeklyCapCents), month: toText(c.monthlyCapCents), currency: c.currency });
  }, [ceiling.data]);

  const save = async () => {
    const test = parseMoneyToCents(v.test);
    if (test == null || test < 100) { toast.error("Informe o máximo por teste (pelo menos 1,00)."); return; }
    const opt = (s: string) => (s.trim() ? parseMoneyToCents(s) : null);
    const day = opt(v.day), week = opt(v.week), month = opt(v.month);
    if ((v.day.trim() && day == null) || (v.week.trim() && week == null) || (v.month.trim() && month == null)) { toast.error("Algum valor está inválido. Use números, ex.: 50,00."); return; }
    setBusy(true);
    const { error } = await supabase.from("radar_risk_ceilings").upsert({ project_id: projectId, workspace_id: FILLED_BY_DATABASE, currency: v.currency, max_test_cost_cents: test, daily_cap_cents: day, weekly_cap_cents: week, monthly_cap_cents: month }, { onConflict: "project_id" });
    setBusy(false);
    if (error) { toast.error(error.message.includes("row-level security") ? "Seu papel neste projeto só permite ver." : "Não foi possível salvar o teto agora."); return; }
    await qc.invalidateQueries({ queryKey: radarKeys.ceiling(projectId) });
    toast.success("Teto de Risco salvo e conferido no banco.");
  };

  const c = ceiling.data;
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Teto de Risco</h2>
        <button type="button" onClick={() => setWhy((x) => !x)} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"><HelpCircle size={14} /> O que é isso?</button>
      </div>
      {why ? <p className="mt-2 rounded-lg border border-border bg-background p-3 text-sm text-muted-foreground">É o máximo que você aceita perder. Valor recomendado: um valor que você possa perder sem afetar suas contas do mês. Nenhum plano de teste registrado aqui passa desses limites — o próprio banco de dados recusa. Os limites de dia, semana e mês são opcionais.</p> : null}
      {ceiling.isLoading ? <p className="mt-3 text-sm text-muted-foreground">Carregando…</p> : ceiling.isError ? <p className="mt-3 text-sm text-destructive">Não foi possível ler o teto agora.</p> : (
        <>
          {!c ? <p className="mt-2 text-sm text-warning">Sem teto definido, nenhum plano de teste pode ser criado.</p> : null}
          <div className="mt-4 grid gap-3 sm:grid-cols-5">
            <label className="text-xs text-muted-foreground">Por teste (obrigatório)<input aria-label="Máximo por teste" value={v.test} onChange={(e) => setV({ ...v, test: e.target.value })} inputMode="decimal" placeholder="150,00" className={field} /></label>
            <label className="text-xs text-muted-foreground">Por dia<input aria-label="Máximo por dia" value={v.day} onChange={(e) => setV({ ...v, day: e.target.value })} inputMode="decimal" placeholder="sem limite" className={field} /></label>
            <label className="text-xs text-muted-foreground">Por semana<input aria-label="Máximo por semana" value={v.week} onChange={(e) => setV({ ...v, week: e.target.value })} inputMode="decimal" placeholder="sem limite" className={field} /></label>
            <label className="text-xs text-muted-foreground">Por mês<input aria-label="Máximo por mês" value={v.month} onChange={(e) => setV({ ...v, month: e.target.value })} inputMode="decimal" placeholder="sem limite" className={field} /></label>
            <label className="text-xs text-muted-foreground">Moeda<select aria-label="Moeda" value={v.currency} onChange={(e) => setV({ ...v, currency: e.target.value })} className={field}>{["BRL", "USD", "EUR"].map((x) => <option key={x}>{x}</option>)}</select></label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" onClick={save} disabled={busy} className="inline-flex min-h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">{busy ? "Salvando…" : "Salvar Teto de Risco"}</button>
            {c ? <span className="text-xs text-muted-foreground">Atual: {formatMoney(c.maxTestCostCents, c.currency)} por teste <span className="rounded border border-border px-1">MANUAL</span></span> : null}
          </div>
        </>
      )}
    </section>
  );
}
