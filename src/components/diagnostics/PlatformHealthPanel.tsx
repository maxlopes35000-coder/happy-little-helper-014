import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, RefreshCw, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRadarGlobeRows, useRadarSources } from "@/lib/radar-data";
import { buildHealthChecks, healthSummary, type HealthIntegration, type HealthStatus } from "@/services/platform-health";

const STATUS_LABEL: Record<HealthStatus, string> = { falha: "Falhando", nao_verificado: "Não verificado", atencao: "Precisa de você", ok: "Funcionando" };
const STATUS_TONE: Record<HealthStatus, string> = {
  falha: "border-red-400/40 text-red-300",
  nao_verificado: "border-orange-400/40 text-orange-300",
  atencao: "border-amber-400/30 text-amber-200",
  ok: "border-emerald-400/30 text-emerald-300",
};
const STATUS_ICON: Record<HealthStatus, typeof XCircle> = { falha: XCircle, nao_verificado: HelpCircle, atencao: AlertTriangle, ok: CheckCircle2 };

/** Splits "/radar?aba=fontes" into a typed-router target. */
export function linkParts(href: string): { to: never; search?: never } {
  const [path, query] = href.split("?");
  if (!query) return { to: path as never };
  return { to: path as never, search: Object.fromEntries(new URLSearchParams(query)) as never };
}

function useIntegrationReadiness(projectId?: string) {
  return useQuery({
    queryKey: ["platform-health", "integrations", projectId],
    enabled: Boolean(projectId),
    staleTime: 60_000,
    queryFn: async (): Promise<HealthIntegration[]> => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("sem sessão");
      const res = await fetch(`/api/integrations/readiness?projectId=${encodeURIComponent(projectId!)}`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { integrations?: HealthIntegration[] };
      return body.integrations ?? [];
    },
  });
}

export function PlatformHealthPanel({ projectId, hasProject, screensNotVerified }: {
  projectId?: string | undefined;
  hasProject: boolean | null;
  screensNotVerified: { label: string; href: string | null }[] | null;
}) {
  const globe = useRadarGlobeRows();
  const sources = useRadarSources();
  const integrations = useIntegrationReadiness(projectId);
  const [showOk, setShowOk] = useState(false);

  const checks = useMemo(() => buildHealthChecks({
    hasProject,
    globePoints: globe.error ? null : globe.data ? globe.data.length : null,
    sources: sources.error ? null : sources.data ?? null,
    integrations: integrations.error ? null : integrations.data ?? null,
    screensNotVerified,
    now: new Date(),
  }), [hasProject, globe.data, globe.error, sources.data, sources.error, integrations.data, integrations.error, screensNotVerified]);
  const summary = healthSummary(checks);
  const loading = globe.isLoading || sources.isLoading || integrations.isLoading;
  const visible = showOk ? checks : checks.filter((c) => c.status !== "ok");

  const refresh = () => { void globe.refetch(); void sources.refetch(); void integrations.refetch(); };

  return (
    <section className="rounded-2xl border border-red-400/20 bg-black/30" aria-label="Saúde da plataforma">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/6 px-5 py-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[.2em] text-red-300">SAÚDE DA PLATAFORMA · AGORA</p>
          <h2 className="mt-1 text-lg font-semibold text-white">O que está falhando e como ajustar</h2>
          <p className="mt-1 text-xs text-slate-400">Cada item foi lido agora com a sua conta. Leitura que falhou aparece como "não verificado", nunca como funcionando.</p>
        </div>
        <button type="button" onClick={refresh} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-200 disabled:opacity-50">
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />{loading ? "Verificando…" : "Verificar de novo"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 px-5 pt-4 md:grid-cols-4">
        {(["falha", "nao_verificado", "atencao", "ok"] as const).map((s) => {
          const Icon = STATUS_ICON[s];
          return (
            <div key={s} className={`rounded-xl border bg-black/25 p-3 ${STATUS_TONE[s]}`}>
              <p className="inline-flex items-center gap-1.5 text-[11px]"><Icon size={13} />{STATUS_LABEL[s]}</p>
              <p className="mt-1 font-mono text-xl text-white">{loading ? "…" : summary[s]}</p>
            </div>
          );
        })}
      </div>

      <ul className="divide-y divide-white/5 px-1 py-2">
        {visible.length === 0 && !loading ? <li className="px-4 py-3 text-sm text-emerald-300">Nada falhando agora. Tudo o que foi verificado está funcionando.</li> : null}
        {visible.map((c) => {
          const Icon = STATUS_ICON[c.status];
          return (
            <li key={c.id} className="grid gap-2 px-4 py-3 md:grid-cols-[140px_1fr_auto] md:items-center">
              <span className={`inline-flex w-fit items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] ${STATUS_TONE[c.status]}`}><Icon size={12} />{STATUS_LABEL[c.status]}</span>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500">{c.area}</p>
                <p className="text-sm text-white">{c.title}</p>
                <p className="text-xs leading-5 text-slate-400">{c.detail}</p>
              </div>
              {c.href ? <Link {...linkParts(c.href)} className="w-fit rounded-lg border border-red-400/30 px-3 py-1.5 text-xs text-red-100 hover:bg-red-500/10">{c.fix ?? "Abrir"}</Link> : c.fix ? <span className="text-xs text-slate-500">{c.fix}</span> : null}
            </li>
          );
        })}
      </ul>
      <div className="border-t border-white/6 px-5 py-3">
        <button type="button" onClick={() => setShowOk((v) => !v)} className="text-xs text-slate-400 hover:text-white">{showOk ? "Esconder o que está funcionando" : `Mostrar também o que está funcionando (${summary.ok})`}</button>
      </div>
    </section>
  );
}
