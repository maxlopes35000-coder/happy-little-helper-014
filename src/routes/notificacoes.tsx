import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellOff, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "../integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";
import {
  CATEGORIES, CATEGORY_ORDER, categorize, panelCount, parsePreferences, preferenceFor, SEVERITY_LABEL,
  type AlertCategory, type Preference, type Preferences, type Severity,
} from "../services/notifications";

const TITLE = "Notificações — NINJA PROMAX";
const DESCRIPTION = "Escolha quais alertas aparecem no sino do painel e a partir de qual nível, para cada tipo de alerta do seu projeto.";

export const Route = createFileRoute("/notificacoes")({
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
  component: NotificationsPage,
});

export const notificationPrefsKey = (projectId?: string) => ["notification-preferences", projectId] as const;

const LEVELS: Array<{ id: Severity; label: string }> = [
  { id: "info", label: "Todos" },
  { id: "warning", label: "Atenção e crítico" },
  { id: "critical", label: "Só crítico" },
];

function NotificationsPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const qc = useQueryClient();

  const prefs = useQuery({
    enabled: Boolean(projectId),
    queryKey: notificationPrefsKey(projectId),
    queryFn: async (): Promise<Preferences> => {
      const { data, error } = await supabase.from("notification_preferences").select("category, panel, min_severity").eq("project_id", projectId!);
      if (error) throw error;
      return parsePreferences(data ?? []);
    },
  });
  const open = useQuery({
    enabled: Boolean(projectId),
    queryKey: ["notification-open-alerts", projectId],
    queryFn: async () => {
      const { data, error } = await supabase.from("alerts").select("severity, rule_id, source").eq("project_id", projectId!).eq("resolved", false).limit(1000);
      if (error) throw error;
      return data ?? [];
    },
  });

  const save = async (category: AlertCategory, next: Preference) => {
    if (!projectId) return;
    const before = prefs.data ?? {};
    qc.setQueryData(notificationPrefsKey(projectId), { ...before, [category]: next });
    const { error } = await supabase.from("notification_preferences").upsert({ project_id: projectId, category, panel: next.panel, min_severity: next.min_severity }, { onConflict: "project_id,user_id,category" });
    if (error) {
      qc.setQueryData(notificationPrefsKey(projectId), before);
      toast.error("Não foi possível salvar. Nada mudou.");
      return;
    }
    toast.success("Preferência salva.");
    void qc.invalidateQueries({ queryKey: ["topbar-open-alerts"] });
  };

  const current = prefs.data ?? {};
  const alerts = open.data ?? [];
  const totals = panelCount(alerts, current);
  const byCategory = (c: AlertCategory) => alerts.filter((a) => categorize(a) === c).length;

  return (
    <AppShell>
      <main className="mx-auto max-w-[1100px] space-y-5 p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="VISÃO GERAL" title="Notificações" description="Escolha o que aparece no sino do painel para cada tipo de alerta. Os alertas continuam todos guardados na Central de alertas; aqui você só decide o que chama a sua atenção." />

        <section className="grid gap-3 sm:grid-cols-3" aria-label="Resumo">
          <div className="rounded-xl border border-white/10 bg-black/30 p-4"><p className="text-[11px] text-slate-400">Alertas abertos</p><p className="mt-1 text-2xl font-semibold text-white">{open.isLoading ? "…" : open.isError ? "—" : alerts.length}</p></div>
          <div className="rounded-xl border border-white/10 bg-black/30 p-4"><p className="flex items-center gap-1 text-[11px] text-slate-400"><Bell size={12} />No sino agora</p><p className="mt-1 text-2xl font-semibold text-white">{open.isLoading || prefs.isLoading ? "…" : open.isError ? "—" : totals.shown}</p></div>
          <div className="rounded-xl border border-white/10 bg-black/30 p-4"><p className="flex items-center gap-1 text-[11px] text-slate-400"><BellOff size={12} />Silenciados por você</p><p className="mt-1 text-2xl font-semibold text-white">{open.isLoading || prefs.isLoading ? "…" : open.isError ? "—" : totals.muted}</p></div>
        </section>
        {open.isError ? <p className="text-xs text-amber-200">Não verificado: não foi possível ler os alertas abertos.</p> : null}

        {!projectId ? <p className="text-sm text-slate-400">Entre na sua conta e escolha um projeto.</p>
          : prefs.isLoading ? <div className="grid place-items-center rounded-2xl border border-white/10 p-10 text-slate-400"><Loader2 className="animate-spin" /></div>
          : prefs.isError ? <p className="rounded-2xl border border-amber-500/40 p-6 text-sm text-amber-200">Não foi possível ler suas preferências agora. Tente recarregar.</p>
          : (
            <ul className="space-y-3" aria-label="Tipos de alerta">
              {CATEGORY_ORDER.map((c) => {
                const p = preferenceFor(current, c);
                return (
                  <li key={c} className="rounded-2xl border border-white/10 bg-black/30 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-white">{CATEGORIES[c].label}</p>
                        <p className="mt-0.5 text-xs text-slate-400">{CATEGORIES[c].hint}</p>
                        <p className="mt-1 text-[11px] text-slate-500">{byCategory(c)} aberto(s) agora</p>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-slate-200">
                        <input type="checkbox" role="switch" aria-label={`Mostrar ${CATEGORIES[c].label} no sino`} checked={p.panel} onChange={(e) => void save(c, { ...p, panel: e.target.checked })} className="h-4 w-4 accent-red-500" />
                        Mostrar no sino
                      </label>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-slate-400">A partir de:</span>
                      {LEVELS.map((l) => (
                        <button key={l.id} type="button" disabled={!p.panel} aria-pressed={p.min_severity === l.id} onClick={() => void save(c, { ...p, min_severity: l.id })}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] disabled:opacity-40 ${p.min_severity === l.id ? "border-red-500/50 bg-red-500/15 text-red-100" : "border-white/10 text-slate-300"}`}>{l.label}</button>
                      ))}
                      <span className="ml-auto inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-slate-500" title="O envio de e-mails ainda não foi configurado.">
                        <Mail size={12} />E-mail: em breve
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

        <section className="rounded-2xl border border-white/10 p-4 text-xs text-slate-400">
          <p><strong className="text-slate-200">Níveis:</strong> {SEVERITY_LABEL.critical} &gt; {SEVERITY_LABEL.warning} &gt; {SEVERITY_LABEL.info}. Um alerta com nível desconhecido conta como crítico, para nada grave ficar escondido.</p>
          <p className="mt-2"><strong className="text-slate-200">E-mail:</strong> o envio de e-mails ainda não está configurado no app (precisa de um domínio de e-mail, passo que fica para o fim). Até lá, nenhum alerta é enviado por e-mail.</p>
          <p className="mt-2">Suas escolhas valem só para você e só neste projeto. <Link to="/alerts" className="text-red-200 underline">Abrir a Central de alertas</Link></p>
        </section>
      </main>
    </AppShell>
  );
}
