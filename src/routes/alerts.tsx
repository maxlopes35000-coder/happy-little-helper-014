import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { useAlerts, useResolveAlert } from "../lib/ninja-crud";

export const Route = createFileRoute("/alerts")({ component: AlertsPage });

function AlertsPage() {
  const { data: project } = useCurrentProject();
  const alerts = useAlerts(project?.projectId);
  const resolve = useResolveAlert(project?.projectId);
  const rows = alerts.data ?? [];
  return (
    <AppShell>
      <main className="ninja-system-init mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="NINJA ALERTS" title="Operational Alert Center" description="Alertas persistentes baseados em dados observados. Nenhuma métrica é inventada." />
        <section className="mt-7 grid gap-4 sm:grid-cols-3">
          {["critical", "warning", "info"].map((severity) => <article key={severity} className="ninja-metric-panel rounded-2xl p-5"><p className="ninja-section-label">{severity}</p><p className="mt-3 text-3xl font-semibold text-white">{rows.filter((item) => item.severity === severity && !item.resolved).length}</p></article>)}
        </section>
        <section className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5">
          <p className="ninja-section-label">LIVE ALERT LOG</p>
          <p className="mt-1 text-sm text-slate-500">{alerts.isLoading ? "Carregando…" : rows.length ? "Alertas persistidos no projeto." : "Nenhum alerta persistido."}</p>
          <div className="mt-5 space-y-3">{rows.map((item) => <article key={item.id} className="rounded-xl border border-white/10 bg-white/[.02] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><span className="rounded-full border border-white/10 px-2 py-1 text-[10px] uppercase text-slate-400">{item.severity}</span><h3 className="text-sm font-medium text-white">{item.title}</h3></div>{item.detail && <p className="mt-2 text-sm text-slate-400">{item.detail}</p>}<p className="mt-2 text-xs text-slate-600">{new Date(item.created_at).toLocaleString("pt-BR")}</p></div>{!item.resolved && <button onClick={() => resolve.mutate(item.id)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Resolver</button>}</div></article>)}</div>
        </section>
      </main>
    </AppShell>
  );
}
