import { createFileRoute } from "@tanstack/react-router";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { useEffect, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject, useLiveMetrics } from "../lib/ninja-data";
import { useAlerts, useCreateAlert, useResolveAlert } from "../lib/ninja-crud";
import { buildNinjaAlertFingerprint, evaluateNinjaAlertRules } from "../services/ninja-alert-engine";
import { supabase } from "../integrations/supabase/client";

export const Route = createFileRoute("/alerts")({ component: AlertsPage });

function AlertsPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const alerts = useAlerts(projectId);
  const metrics = useLiveMetrics(projectId, "Hoje");
  const createAlert = useCreateAlert(projectId);
  const resolve = useResolveAlert(projectId);
  const [scanMessage, setScanMessage] = useState("");
  const [prefs, setPrefs] = useState<Record<string,{in_app:boolean;email:boolean;push:boolean}>>({});
  const alertTypes = ["crítico","atenção","informação"];
  useEffect(() => { void (async () => { if (!projectId) return; const { data: user } = await supabase.auth.getUser(); if (!user.user) return; const { data } = await supabase.from("notification_preferences" as never).select("alert_type,in_app,email,push" as never).eq("project_id", projectId).eq("user_id", user.user.id); const next: Record<string,{in_app:boolean;email:boolean;push:boolean}> = {}; for (const row of (data ?? []) as Array<{alert_type:string;in_app:boolean;email:boolean;push:boolean}>) next[row.alert_type] = {in_app:row.in_app,email:row.email,push:row.push}; setPrefs(next); })(); }, [projectId]);
  const savePref = async (type:string, channel:"in_app"|"email"|"push") => { if (!projectId) return; const { data: user } = await supabase.auth.getUser(); if (!user.user) return; const next = { ...(prefs[type] ?? {in_app:true,email:false,push:false}), [channel]: !(prefs[type]?.[channel] ?? false) }; setPrefs({ ...prefs, [type]: next }); await supabase.from("notification_preferences" as never).upsert({project_id:projectId,user_id:user.user.id,alert_type:type,...next} as never,{onConflict:"project_id,user_id,alert_type"}); };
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
          {["crítico", "atenção", "informação"].map((severity) => <article key={severity} className="ninja-metric-panel rounded-2xl p-5"><p className="ninja-section-label">{severity}</p><p className="mt-3 text-3xl font-semibold text-white">{rows.filter((item) => item.severity === severity && !item.resolved).length}</p></article>)}
        </section>
        <section className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5"><p className="ninja-section-label">PREFERÊNCIAS DE NOTIFICAÇÃO</p><p className="mt-1 text-xs text-slate-500">Escolha o canal por tipo de alerta. A preferência é salva por projeto e usuário.</p><div className="mt-4 grid gap-2 md:grid-cols-3">{alertTypes.map(type=><div key={type} className="rounded-xl border border-white/10 p-3"><p className="text-xs text-white">{type}</p><div className="mt-2 flex gap-2">{(["in_app","email","push"] as const).map(ch=><button key={ch} onClick={()=>savePref(type,ch)} className={"rounded-md border px-2 py-1 text-[10px] "+(prefs[type]?.[ch]?"border-red-400/40 bg-red-500/10 text-red-200":"border-white/10 text-slate-500")}>{ch==="in_app"?"App":ch==="email"?"E-mail":"Push"}</button>)}</div></div>)}</div></section>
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
          <div className="mt-5 space-y-3">{rows.map((item) => <article key={item.id} className="rounded-xl border border-white/10 bg-white/[.02] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><span className="rounded-full border border-white/10 px-2 py-1 text-[10px] uppercase text-slate-400">{item.severity}</span><h3 className="text-sm font-medium text-white">{item.title}</h3></div>{item.detail && <p className="mt-2 text-sm text-slate-400">{item.detail}</p>}<p className="mt-2 text-xs text-slate-600">{formatDateTimeLocalized(item.created_at)}</p></div>{!item.resolved && <button onClick={() => resolve.mutate(item.id)} className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">Resolver</button>}</div></article>)}</div>
        </section>
      </main>
    </AppShell>
  );
}
