import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Gauge, Loader2, LockKeyhole, PauseCircle, ShieldAlert } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { saveCampaignGuard } from "../lib/budget-guard.functions";
import { buildGuardRows, parseMoneyToCents, summarizeGuards, validateGuardInput, type GuardRow, type GuardState } from "../services/budget-guard";

const TITLE = "Orçamento e teto — NINJA PROMAX";
const DESCRIPTION = "Teto diário e total de cada campanha comparados com o orçamento e o gasto registrados. Nada é alterado na plataforma de anúncios.";

export const Route = createFileRoute("/media-amplifier")({
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESCRIPTION },
    { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: BudgetGuardPage,
});

const STATE: Record<GuardState, { label: string; cls: string }> = {
  atingido: { label: "TETO ATINGIDO", cls: "border-red-400/50 bg-red-500/[.12] text-red-200" },
  orcamento_acima: { label: "ACIMA DO TETO", cls: "border-amber-500/50 bg-amber-500/[.12] text-amber-200" },
  perto: { label: "PERTO DO TETO", cls: "border-amber-400/30 bg-amber-500/[.07] text-amber-300" },
  sem_teto: { label: "SEM TETO", cls: "border-white/15 bg-white/[.04] text-slate-300" },
  dentro: { label: "DENTRO", cls: "border-white/10 bg-white/[.02] text-slate-400" },
};

const centsToText = (c: number | null | undefined) => (typeof c === "number" ? (c / 100).toFixed(2).replace(".", ",") : "");

function useGuardData(projectId?: string) {
  return useQuery({
    queryKey: ["budget-guard", projectId],
    enabled: Boolean(projectId),
    queryFn: async () => {
      const [c, g] = await Promise.all([
        supabase.from("campaigns").select("id, name, channel, status, spend_cents, daily_budget_cents, data_kind").eq("project_id", projectId!).limit(2000),
        supabase.from("campaign_guardrails").select("campaign_id, max_daily_budget_cents, max_total_spend_cents, auto_pause_on_limit, updated_at").eq("project_id", projectId!).limit(2000),
      ]);
      if (c.error) throw c.error;
      if (g.error) throw g.error;
      return buildGuardRows(c.data ?? [], g.data ?? []);
    },
  });
}

function GuardEditor({ row, projectId, onDone }: { row: GuardRow; projectId: string; onDone: () => void }) {
  const save = useServerFn(saveCampaignGuard);
  const [daily, setDaily] = useState(centsToText(row.rule?.max_daily_budget_cents ?? row.campaign.daily_budget_cents));
  const [total, setTotal] = useState(centsToText(row.rule?.max_total_spend_cents));
  const [pause, setPause] = useState(row.rule?.auto_pause_on_limit ?? true);
  const d = parseMoneyToCents(daily), t = parseMoneyToCents(total);
  const localError = Number.isNaN(d) || Number.isNaN(t) ? "Use só números, como 50 ou 49,90." : validateGuardInput({ maxDailyBudgetCents: d, maxTotalSpendCents: t });
  const m = useMutation({
    mutationFn: () => save({ data: { projectId, campaignId: row.campaign.id, maxDailyBudgetCents: d, maxTotalSpendCents: t, autoPauseOnLimit: pause } }),
    onSuccess: (r) => { if (r.status === "saved") { toast.success("Teto salvo."); onDone(); } else toast.error(r.message); },
    onError: () => toast.error("Não foi possível salvar agora."),
  });
  return (
    <div className="mt-3 grid gap-3 rounded-xl border border-white/8 bg-white/[.02] p-3 sm:grid-cols-[1fr_1fr_auto]">
      <label className="text-[11px] text-slate-400">Teto diário<input inputMode="decimal" value={daily} onChange={(e) => setDaily(e.target.value)} placeholder="ex.: 50,00" className="mt-1 w-full rounded-lg border border-white/10 bg-background px-3 py-2 text-sm text-foreground" /></label>
      <label className="text-[11px] text-slate-400">Teto total (opcional)<input inputMode="decimal" value={total} onChange={(e) => setTotal(e.target.value)} placeholder="ex.: 500,00" className="mt-1 w-full rounded-lg border border-white/10 bg-background px-3 py-2 text-sm text-foreground" /></label>
      <div className="flex flex-col justify-end gap-2">
        <label className="flex items-center gap-2 text-[11px] text-slate-400"><input type="checkbox" checked={pause} onChange={(e) => setPause(e.target.checked)} /> Avisar para pausar no limite</label>
        <button disabled={Boolean(localError) || m.isPending} onClick={() => m.mutate()} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">{m.isPending && <Loader2 size={14} className="animate-spin" />}Salvar teto</button>
      </div>
      {localError && <p className="text-[11px] text-amber-300 sm:col-span-3">{localError}</p>}
    </div>
  );
}

function BudgetGuardPage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const q = useGuardData(projectId);
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const rows = q.data ?? [];
  const s = summarizeGuards(rows);
  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
        <PageHeader eyebrow="CAMPANHAS › ORÇAMENTO E TETO" title="Orçamento e teto" description="Cada campanha com o teto salvo comparado ao orçamento e ao gasto registrados. Salvar um teto não muda nada na plataforma de anúncios." />
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat icon={<ShieldAlert size={16} />} label="Teto atingido" value={q.isSuccess ? s.atingido : "—"} />
          <Stat icon={<Gauge size={16} />} label="Acima ou perto" value={q.isSuccess ? s.orcamento_acima + s.perto : "—"} />
          <Stat icon={<LockKeyhole size={16} />} label="Sem teto" value={q.isSuccess ? s.sem_teto : "—"} />
          <Stat icon={<PauseCircle size={16} />} label="Campanhas reais" value={q.isSuccess ? s.total : "—"} />
        </div>
        <p className="text-[11px] text-slate-500">Fonte: campanhas e travas salvas neste projeto (selo OBSERVADO/MANUAL conforme cada campanha; DEMONSTRAÇÃO não entra na contagem). O gasto do dia não é registrado, por isso o teto diário é comparado com o orçamento diário.</p>

        {q.isError && <p className="rounded-xl border border-amber-500/40 bg-amber-500/[.08] p-4 text-sm text-amber-200">Não verificado: não foi possível ler as campanhas agora.</p>}
        {(project.isLoading || q.isLoading) && <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 size={14} className="animate-spin" /> Carregando campanhas…</p>}
        {q.isSuccess && rows.length === 0 && (
          <section className="ninja-panel rounded-2xl p-6 text-sm text-slate-300">
            <p className="font-semibold text-white">Nenhuma campanha registrada neste projeto.</p>
            <p className="mt-2 text-slate-400">AGUARDANDO CONEXÃO: quando houver campanhas (conta de anúncios conectada ou cadastro manual), os tetos aparecem aqui.</p>
            <div className="mt-4 flex flex-wrap gap-2"><Link to="/campaigns" className="rounded-lg border border-white/10 px-3 py-2 text-xs text-foreground hover:bg-white/5">Ver campanhas</Link><Link to="/integrations" className="rounded-lg border border-white/10 px-3 py-2 text-xs text-foreground hover:bg-white/5">Conexões</Link></div>
          </section>
        )}

        <div className="space-y-3">
          {rows.map((r) => (
            <article key={r.campaign.id} className={`ninja-cyber-panel rounded-2xl p-4 ${r.isDemo ? "opacity-70" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-white">{r.campaign.name ?? "Campanha sem nome"}</h3>
                  <p className="text-[11px] text-slate-500">{r.campaign.channel ?? "canal não informado"} · {r.campaign.status ?? "status não informado"} · {r.isDemo ? "DEMONSTRAÇÃO" : (r.campaign.data_kind ?? "OBSERVADO")}</p>
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold tracking-wider ${STATE[r.state].cls}`}>{STATE[r.state].label}</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Cell label="Orçamento diário" value={r.campaign.daily_budget_cents != null ? formatMoney(r.campaign.daily_budget_cents) : "não informado"} />
                <Cell label="Teto diário" value={r.rule?.max_daily_budget_cents != null ? formatMoney(r.rule.max_daily_budget_cents) : "nenhum"} />
                <Cell label="Gasto registrado" value={r.campaign.spend_cents != null ? formatMoney(r.campaign.spend_cents) : "não informado"} />
                <Cell label="Teto total" value={r.rule?.max_total_spend_cents != null ? `${formatMoney(r.rule.max_total_spend_cents)}${r.usedPercent != null ? ` (${r.usedPercent}%)` : ""}` : "nenhum"} />
              </dl>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12px] text-slate-400">{r.message}</p>
                {!r.isDemo && projectId && <button onClick={() => setEditing(editing === r.campaign.id ? null : r.campaign.id)} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-foreground hover:bg-white/5">{editing === r.campaign.id ? "Fechar" : r.rule ? "Editar teto" : "Definir teto"}</button>}
              </div>
              {editing === r.campaign.id && projectId && <GuardEditor row={r} projectId={projectId} onDone={() => { setEditing(null); qc.invalidateQueries({ queryKey: ["budget-guard", projectId] }); }} />}
            </article>
          ))}
        </div>
      </div>
    </AppShell>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | string }) {
  return <div className="ninja-panel rounded-2xl p-4"><div className="flex items-center gap-2 text-slate-400">{icon}<span className="text-[11px] uppercase tracking-wider">{label}</span></div><p className="mt-2 text-2xl font-semibold text-white">{value}</p></div>;
}
function Cell({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-white/6 bg-white/[.02] px-2.5 py-2"><dt className="text-[9px] uppercase tracking-wider text-slate-500">{label}</dt><dd className="mt-0.5 truncate text-[12px] font-semibold text-white" title={value}>{value}</dd></div>;
}
