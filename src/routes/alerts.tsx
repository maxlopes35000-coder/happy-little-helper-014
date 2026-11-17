import { contentHead } from "@/lib/content-head";
import { createFileRoute, Link } from "@tanstack/react-router";
import { isSeverity, SEVERITY_LABEL } from "../services/notifications";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject, useLiveMetrics } from "../lib/ninja-data";
import { useAlerts, useCreateAlert, useResolveAlert } from "../lib/ninja-crud";
import { buildNinjaAlertFingerprint, evaluateNinjaAlertRules } from "../services/ninja-alert-engine";

export const Route = createFileRoute("/alerts")({ head: () => contentHead("Alertas operacionais", "Alertas, fontes e acompanhamento dos problemas do projeto."), component: AlertsPage });

function AlertsPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const alerts = useAlerts(projectId);
  const metrics = useLiveMetrics(projectId, "Hoje");
  const createAlert = useCreateAlert(projectId);
  const resolve = useResolveAlert(projectId);
  const [scanMessage, setScanMessage] = useState("");
  const scan = async () => {
    if (!projectId || !metrics.data) return;
    const rules = evaluateNinjaAlertRules({
      revenueCents: metrics.data.revenueCents,
      spendCents: metrics.data.spendCents,
      roas: metrics.data.roas,
      ctr: null,
      cpmCents: null,
      conversions: metrics.data.trackedConversions,
      trackingEvents: metrics.data.events,
    });
    const windowKey = new Date().toISOString().slice(0, 10);
    for (const rule of rules) {
      await createAlert.mutateAsync({
        title: rule.title,
        detail: rule.detail,
        severity: rule.severity,
        rule_id: rule.id,
        fingerprint: buildNinjaAlertFingerprint({ projectId, ruleId: rule.id, windowKey }),
        source: "ninja_alert_engine",
        window_key: windowKey,
      });
    }
    setScanMessage(rules.length ? `${rules.length} regra(s) detectada(s); duplicatas do dia foram ignoradas.` : "Nenhuma regra disparada nos dados observados de hoje.");
  };
  const rows = alerts.data ?? [];
  return (
    <AppShell>
      <main className="ninja-system-init mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="NINJA ALERTS" title="Central de Alertas Operacionais" description="Alertas persistentes baseados em dados observados. Nenhuma métrica é inventada." />
        <section className="mt-7 grid gap-4 sm:grid-cols-3">
          {(["critical", "warning", "info"] as const).map((severity) => <article key={severity} className="ninja-metric-panel rounded-2xl p-5"><p className="ninja-section-label">{SEVERITY_LABEL[severity]} · abertos</p><p className="mt-3 text-3xl font-semibold text-white">{rows.filter((item) => item.severity === severity && !item.resolved).length}</p></article>)}
        </section>
        <section className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/20 p-5"><div><p className="ninja-section-label">NOTIFICAÇÕES</p><p className="mt-1 text-xs text-slate-500">Escolha quais tipos de alerta aparecem no sino e a partir de qual nível. Todos continuam guardados aqui.</p></div><Link to="/notificacoes" className="rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-100">Ajustar notificações</Link></section>
        <section className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5">
          <p className="ninja-section-label">REGISTRO DE ALERTAS</p>
          <p className="mt-1 text-sm text-slate-500">{alerts.isLoading ? "Carregando…" : rows.length ? "Alertas persistidos no projeto." : "Nenhum alerta persistido."}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button onClick={scan} disabled={!metrics.data || createAlert.isPending} className="rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-100 disabled:opacity-40">
              {createAlert.isPending ? "ANALISANDO…" : "ANALISAR DADOS OBSERVADOS"}
            </button>
            {metrics.isFetching && <span className="text-xs text-slate-600">Atualizando métricas…</span>}
            {scanMessage && <span className="text-xs text-slate-400">{scanMessage}</span>}
          </div>
          <div className="mt-5 space-y-3">{rows.map((item) => <article key={item.id} className="rounded-xl border border-white/10 bg-white/[.02] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><span className="rounded-full border border-white/10 px-2 py-1 text-[10px] uppercase text-slate-400">{isSeverity(item.severity) ? SEVERITY_LABEL[item.severity] : item.severity}</span><h3 className="text-sm font-medium text-white">{item.title}</h3></div>{item.detail && <p className="mt-2 text-sm text-slate-400">{item.detail}</p>}<p className="mt-2 text-xs text-slate-600">{formatDateTimeLocalized(item.created_at)}</p></div>{!item.resolved && <button onClick={() => resolve.mutate(item.id)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Resolver</button>}</div></article>)}</div>
        </section>
      </main>
    </AppShell>
  );
}
