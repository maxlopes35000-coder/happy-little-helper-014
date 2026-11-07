import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { HelpCircle, Snowflake } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { RiskCapsEditor } from "../components/lab/RiskCapsEditor";
import { supabase } from "../integrations/supabase/client";
import type { Database } from "../integrations/supabase/types";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { radarKeys, useRadarOffers, useTestPlans, type TestPlanRow } from "../lib/radar-data";
import { parseMoneyToCents } from "../services/radar/test-plan";
import { coolingRemainingMs, daysLeft, labDbError, labHistory } from "../services/test-lab";

const TITLE = "Laboratório de testes — NINJA PROMAX";
const DESCRIPTION = "Diário de decisões: cada plano de teste com hipótese, custo máximo, critério de parada, resultado e aprendizado, dentro do seu Teto de Risco.";

export const Route = createFileRoute("/laboratorio")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LabPage,
});

const STATUS_LABEL: Record<string, string> = { rascunho: "Rascunho", em_andamento: "Em andamento", encerrado: "Encerrado", arquivado: "Arquivado" };
const OUTCOME_LABEL: Record<string, string> = { acertou: "Acertou", errou: "Errou", inconclusivo: "Inconclusivo" };
const field = "min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm";
const btn = "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs hover:border-primary/50 disabled:opacity-50";

function useNow(ms: number) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = window.setInterval(() => setNow(new Date()), ms); return () => window.clearInterval(t); }, [ms]);
  return now;
}

function LabPage() {
  const { data: project, isLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const plans = useTestPlans(projectId);
  const offers = useRadarOffers(projectId);
  const [why, setWhy] = useState(false);
  const names = useMemo(() => new Map((offers.data ?? []).map((o) => [o.id, o.name])), [offers.data]);
  const list = (plans.data ?? []).filter((p) => p.status !== "arquivado");
  const h = labHistory(plans.data ?? []);
  const currency = list[0]?.currency;

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <PageHeader eyebrow="RADAR DE MERCADO // LABORATÓRIO DE TESTES" title="Laboratório de testes" description="Seu diário de decisões. Cada teste tem hipótese, custo máximo, critério de parada, resultado e aprendizado. Nenhum dinheiro é gasto aqui." />
        <button type="button" onClick={() => setWhy((x) => !x)} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><HelpCircle size={15} /> O que é isso?</button>
        {why ? <p className="rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground">Um teste é uma aposta pequena para responder uma dúvida. Antes de começar, a plataforma pede 10 minutos de esfriamento com o pior caso à vista. Ao encerrar, você registra o que aprendeu — e só então pode abrir outro teste parecido. A taxa de acerto é ESTIMADA e mostra o tamanho da amostra.</p> : null}

        {isLoading ? <p className="text-sm text-muted-foreground">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">Entre na sua conta e escolha um projeto. <Link to="/auth" className="underline">Entrar</Link></p>
        ) : (
          <>
            <RiskCapsEditor projectId={projectId} />

            <section aria-label="Meu histórico" className="grid gap-3 sm:grid-cols-5">
              {[
                ["Testes", String(h.total)],
                ["Encerrados", String(h.closed)],
                ["Com aprendizado", String(h.learned)],
                ["Custo total registrado", currency ? formatMoney(h.spentCents, currency) : "—"],
                ["Taxa de acerto (ESTIMADA)", h.hitRate == null ? "sem amostra" : `${Math.round(h.hitRate * 100)}% em ${h.sample}`],
              ].map(([k, val]) => (
                <div key={k} className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="mt-1 text-lg font-semibold">{val}</p></div>
              ))}
            </section>
            <p className="text-xs text-muted-foreground">Taxa de acerto = acertos ÷ (acertos + erros). Testes inconclusivos ({h.inconclusive}) não contam como acerto. Fonte: seus testes encerrados (MANUAL).</p>

            {plans.isError ? <p className="text-sm text-destructive">Não foi possível ler seus testes agora.</p> : plans.isLoading ? <p className="text-sm text-muted-foreground">Carregando testes…</p> : list.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
                Nenhum teste ainda. Crie o primeiro na aba <Link to="/radar" search={{ aba: "ofertas" }} className="underline">Ofertas do Radar</Link>, no botão "Plano de teste" de uma oferta.
              </div>
            ) : (
              <ul className="space-y-3">{list.map((p) => <PlanCard key={p.id} plan={p} offerName={names.get(p.offer_id)} projectId={projectId} />)}</ul>
            )}
            <p className="text-xs text-muted-foreground">Planejado: gravar o aprendizado na memória da Ninja AI e pausar campanhas reais (sempre com sua confirmação).</p>
          </>
        )}
      </main>
    </AppShell>
  );
}

function PlanCard({ plan, offerName, projectId }: { plan: TestPlanRow; offerName?: string | undefined; projectId: string }) {
  const qc = useQueryClient();
  const now = useNow(1000);
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);
  const [form, setForm] = useState({ outcome: "", spent: "", revenue: "", result: "", learning: plan.learning ?? "" });
  const cooling = coolingRemainingMs(plan.cooling_started_at, now);
  const left = daysLeft(plan, now);

  const update = async (patch: Database["public"]["Tables"]["radar_test_plans"]["Update"], ok: string) => {
    setBusy(true);
    const { error } = await supabase.from("radar_test_plans").update(patch).eq("id", plan.id);
    setBusy(false);
    if (error) { toast.error(labDbError(error.message)); return false; }
    await qc.invalidateQueries({ queryKey: radarKeys.plans(projectId) });
    toast.success(ok);
    return true;
  };

  const close = async () => {
    if (!form.outcome) { toast.error("Diga se o teste acertou, errou ou foi inconclusivo."); return; }
    if (form.learning.trim().length < 5) { toast.error("Escreva o aprendizado em uma frase."); return; }
    const spent = form.spent.trim() ? parseMoneyToCents(form.spent) ?? (form.spent.trim() === "0" ? 0 : null) : null;
    const revenue = form.revenue.trim() ? parseMoneyToCents(form.revenue) ?? (form.revenue.trim() === "0" ? 0 : null) : null;
    if (await update({ status: "encerrado", outcome: form.outcome, spent_cents: spent, revenue_cents: revenue, result: form.result.trim() || null, learning: form.learning.trim() }, "Teste encerrado e aprendizado registrado.")) setClosing(false);
  };

  return (
    <li className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{offerName ?? "Oferta do Radar"} · <span className="rounded border border-border px-1">MANUAL</span></p>
          <h3 className="mt-1 font-semibold">{plan.hypothesis}</h3>
        </div>
        <span className="rounded-full border border-border px-2 py-0.5 text-xs">{STATUS_LABEL[plan.status] ?? plan.status}{left != null ? ` · faltam ${left} dia(s)` : ""}</span>
      </div>
      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-4">
        <div><dt className="text-muted-foreground">Custo máximo (pior caso)</dt><dd className="font-semibold">{formatMoney(plan.max_cost_cents, plan.currency)}</dd></div>
        <div><dt className="text-muted-foreground">Dias</dt><dd className="font-semibold">{plan.duration_days}</dd></div>
        <div><dt className="text-muted-foreground">Evidência usada</dt><dd className="font-semibold">{plan.evidence_level ? `${plan.evidence_level} de 5` : "não informada"}</dd></div>
        <div><dt className="text-muted-foreground">Métrica-alvo</dt><dd className="font-semibold">{plan.target_metric ?? "não informada"}</dd></div>
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">Critério de parada: {plan.stop_rule}</p>
      {plan.escalation_justification ? <p className="mt-1 text-xs text-muted-foreground">Justificativa (plano maior após perda): {plan.escalation_justification}</p> : null}
      {left === 0 ? <p className="mt-2 text-xs text-warning">O prazo acabou. Sugestão: encerre o teste e registre o que aprendeu.</p> : null}

      {plan.status === "rascunho" ? (
        <div className="mt-3 rounded-lg border border-border bg-background p-3 text-sm">
          {cooling == null ? (
            <>
              <p className="text-muted-foreground">Antes de começar: 10 minutos de esfriamento. Pior caso: perder <b className="text-foreground">{formatMoney(plan.max_cost_cents, plan.currency)}</b>. Evidência: {plan.evidence_level ? `${plan.evidence_level} de 5` : "não informada"}. Parada: {plan.stop_rule}</p>
              <button type="button" disabled={busy} onClick={() => void update({ cooling_started_at: new Date().toISOString() }, "Esfriamento iniciado. Volte em 10 minutos.")} className={`${btn} mt-2`}><Snowflake size={13} /> Iniciar esfriamento de 10 minutos</button>
            </>
          ) : cooling > 0 ? (
            <p className="text-muted-foreground"><Snowflake size={13} className="mr-1 inline" />Esfriando: faltam <b className="text-foreground">{Math.floor(cooling / 60000)}:{String(Math.floor((cooling % 60000) / 1000)).padStart(2, "0")}</b>. Releia o pior caso acima com calma.</p>
          ) : (
            <button type="button" disabled={busy} onClick={() => void update({ status: "em_andamento" }, "Teste marcado como em andamento. Nenhum gasto foi feito pela plataforma.")} className={btn}>Confirmar: começar o teste</button>
          )}
        </div>
      ) : null}

      {plan.status === "em_andamento" ? (
        closing ? (
          <div className="mt-3 grid gap-2 rounded-lg border border-border bg-background p-3 sm:grid-cols-2">
            <label className="text-xs text-muted-foreground">Resultado<select value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value })} className={field}><option value="">Escolha</option>{Object.entries(OUTCOME_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            <label className="text-xs text-muted-foreground">Quanto gastou de verdade ({plan.currency})<input value={form.spent} onChange={(e) => setForm({ ...form, spent: e.target.value })} inputMode="decimal" placeholder="Ex.: 80,00" className={field} /></label>
            <label className="text-xs text-muted-foreground">Quanto vendeu ({plan.currency})<input value={form.revenue} onChange={(e) => setForm({ ...form, revenue: e.target.value })} inputMode="decimal" placeholder="Ex.: 0" className={field} /></label>
            <label className="text-xs text-muted-foreground">O que aconteceu<input value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })} maxLength={1000} className={field} /></label>
            <label className="text-xs text-muted-foreground sm:col-span-2">Aprendizado em uma frase (obrigatório)<input value={form.learning} onChange={(e) => setForm({ ...form, learning: e.target.value })} maxLength={500} className={field} /></label>
            <div className="flex gap-2 sm:col-span-2"><button type="button" disabled={busy} onClick={() => void close()} className="inline-flex min-h-9 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground">Encerrar teste</button><button type="button" onClick={() => setClosing(false)} className={btn}>Cancelar</button></div>
          </div>
        ) : <button type="button" onClick={() => setClosing(true)} className={`${btn} mt-3`}>Encerrar e registrar aprendizado</button>
      ) : null}

      {plan.status === "encerrado" ? (
        <div className="mt-3 rounded-lg border border-border bg-background p-3 text-xs text-muted-foreground">
          <p><b className="text-foreground">{OUTCOME_LABEL[plan.outcome ?? ""] ?? "—"}</b>{plan.spent_cents != null ? ` · gastou ${formatMoney(plan.spent_cents, plan.currency)}` : ""}{plan.revenue_cents != null ? ` · vendeu ${formatMoney(plan.revenue_cents, plan.currency)}` : ""}</p>
          {plan.result ? <p className="mt-1">{plan.result}</p> : null}
          <p className="mt-1">Aprendizado: <span className="text-foreground">{plan.learning ?? "não registrado"}</span></p>
        </div>
      ) : null}
    </li>
  );
}
