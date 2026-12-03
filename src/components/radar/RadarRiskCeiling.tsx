import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { radarKeys, useRiskCeiling } from "@/lib/radar-data";
import { parseMoneyToCents } from "@/services/radar/test-plan";
import { CURRENCIES, FILLED_BY_DATABASE, btnCls, inputCls } from "./radar-ui";
import { formatMoney } from "./radar-format";

/** Teto de Risco: the most the project accepts to lose in one test. Test plans can never pass it (database-enforced). */
export function RadarRiskCeiling({ projectId }: { projectId: string }) {
  const qc = useQueryClient();
  const ceiling = useRiskCeiling(projectId);
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<string>("BRL");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ceiling.data) { setAmount((ceiling.data.maxTestCostCents / 100).toFixed(2).replace(".", ",")); setCurrency(ceiling.data.currency); }
  }, [ceiling.data]);

  const save = async () => {
    const cents = parseMoneyToCents(amount);
    if (cents == null || cents < 100) { toast.error("Informe um valor de pelo menos 1,00."); return; }
    setBusy(true);
    const { error } = await supabase.from("radar_risk_ceilings").upsert({ project_id: projectId, max_test_cost_cents: cents, currency, workspace_id: FILLED_BY_DATABASE }, { onConflict: "project_id" });
    setBusy(false);
    if (error) { toast.error(error.message.includes("row-level security") ? "Seu papel neste projeto só permite ver." : "Não foi possível salvar o teto agora."); return; }
    toast.success("Teto de Risco salvo.");
    setEditing(false);
    void qc.invalidateQueries({ queryKey: radarKeys.ceiling(projectId) });
  };

  return (
    <div className="radar-cut-sm flex flex-wrap items-center gap-3 border border-radar-line bg-radar-bg px-3 py-2 text-xs">
      <span className="inline-flex items-center gap-1.5 text-radar-silver"><ShieldCheck size={14} />Teto de Risco</span>
      {ceiling.isLoading ? <span className="text-radar-muted">carregando…</span> : editing || !ceiling.data ? (
        <span className="flex flex-wrap items-center gap-2">
          <input aria-label="Valor máximo por teste" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Ex.: 150,00" inputMode="decimal" className={`${inputCls} w-28`} />
          <select aria-label="Moeda do teto" value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${inputCls} w-20`}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
          <button type="button" onClick={save} disabled={busy} className={btnCls}>{busy ? "Salvando…" : "Salvar teto"}</button>
          {!ceiling.data ? <span className="text-radar-muted">O máximo que você aceita perder em um teste. Sem teto, não dá para criar plano de teste.</span> : null}
        </span>
      ) : (
        <span className="flex flex-wrap items-center gap-2">
          <b className="font-mono text-radar-silver-bright">{formatMoney(ceiling.data.maxTestCostCents, ceiling.data.currency)}</b>
          <span className="text-radar-muted">por teste · o banco recusa qualquer plano acima disso</span>
          <button type="button" onClick={() => setEditing(true)} className="underline text-radar-silver">alterar</button>
        </span>
      )}
    </div>
  );
}
