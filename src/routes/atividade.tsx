import { loadActivity, ACTIVITY_LIMIT as LIMIT } from "../lib/activity-load";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, AlertTriangle, Bot, Clapperboard, Handshake, Loader2, Megaphone, Plug, Send, ShoppingCart, Users } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { ACTIVITY_CATEGORIES, buildActivity, groupByDay, type ActivityCategory, type ActivityInput } from "../services/activity-feed";

const TITLE = "Atividade recente — NINJA PROMAX";
const DESCRIPTION = "Linha do tempo do que aconteceu na sua conta: vendas confirmadas, campanhas, alertas, ações da Ninja AI, criativos e publicações — cada item com a sua fonte.";

export const Route = createFileRoute("/atividade")({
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
  component: ActivityPage,
});

const ICONS: Record<ActivityCategory, typeof Activity> = {
  vendas: ShoppingCart, clientes: Users, campanhas: Megaphone, alertas: AlertTriangle, ia: Bot,
  criativos: Clapperboard, publicacao: Send, afiliados: Handshake, integracoes: Plug,
};
const PERIODS = [{ days: 7, label: "7 dias" }, { days: 30, label: "30 dias" }, { days: 90, label: "90 dias" }] as const;

type SourceKey = keyof ActivityInput;
const SOURCE_LABEL: Record<SourceKey, string> = {
  orders: "Pedidos", customers: "Clientes", campaigns: "Campanhas", alerts: "Alertas", aiAudit: "Auditoria da Ninja AI",
  creatorProjects: "Projetos do editor", organic: "Fila de publicação", affiliate: "Comissões de afiliados",
  integrations: "Registro de integrações", seoPages: "Páginas de SEO",
};

function ActivityPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const [days, setDays] = useState<number>(30);
  const [category, setCategory] = useState<"all" | ActivityCategory>("all");
  const since = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - days + 1); return d.toISOString(); }, [days]);
  const feed = useQuery({ enabled: Boolean(projectId), queryKey: ["activity-feed", projectId, since], staleTime: 60_000, queryFn: () => loadActivity(projectId!, since) });

  const events = useMemo(() => feed.data?.events ?? [], [feed.data]);
  const counts = useMemo(() => { const c: Partial<Record<ActivityCategory, number>> = {}; for (const e of events) c[e.category] = (c[e.category] ?? 0) + 1; return c; }, [events]);
  const shown = category === "all" ? events : events.filter((e) => e.category === category);
  const groups = groupByDay(shown);
  const failed = (feed.data?.status ?? []).filter((s) => !s.ok);
  const capped = (feed.data?.status ?? []).filter((s) => s.capped);
  const chip = (active: boolean) => `rounded-lg border px-3 py-1.5 text-xs ${active ? "border-red-500/50 bg-red-500/15 text-red-100" : "border-white/10 text-slate-300 hover:border-white/25"}`;

  return (
    <AppShell>
      <main className="mx-auto max-w-[1200px] space-y-5 p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="VISÃO GERAL" title="Atividade recente" description="O que aconteceu na sua conta, do mais novo para o mais antigo. Cada item mostra de onde veio; dados de demonstração não entram." />

        <section className="flex flex-wrap items-center gap-2" aria-label="Período">
          {PERIODS.map((p) => <button key={p.days} type="button" aria-pressed={days === p.days} onClick={() => setDays(p.days)} className={chip(days === p.days)}>{p.label}</button>)}
          <span className="mx-1 h-5 w-px bg-white/10" aria-hidden />
          <select aria-label="Tipo de atividade" value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="h-8 rounded-lg border border-white/10 bg-black/40 px-2 text-xs text-white">
            <option value="all">Tudo ({events.length})</option>
            {(Object.keys(ACTIVITY_CATEGORIES) as ActivityCategory[]).map((c) => <option key={c} value={c}>{ACTIVITY_CATEGORIES[c]} ({counts[c] ?? 0})</option>)}
          </select>
        </section>

        {failed.length ? (
          <p role="status" className="rounded-xl border border-amber-500/40 p-3 text-xs text-amber-200">
            Não verificado: não foi possível ler {failed.map((f) => SOURCE_LABEL[f.key]).join(", ")}. O que veio dessas fontes pode estar faltando.
          </p>
        ) : null}
        {capped.length ? <p className="text-[11px] text-slate-500">Mostrando até {LIMIT} itens mais recentes de: {capped.map((c) => SOURCE_LABEL[c.key]).join(", ")}. Escolha um período menor para ver tudo.</p> : null}

        {!projectId ? <p className="text-sm text-slate-400">Entre na sua conta e escolha um projeto.</p>
          : feed.isLoading ? <div className="grid place-items-center rounded-2xl border border-white/10 p-10 text-slate-400"><Loader2 className="animate-spin" /></div>
          : feed.isError ? <p className="rounded-2xl border border-amber-500/40 p-6 text-sm text-amber-200">Não foi possível montar a linha do tempo agora. Tente recarregar.</p>
          : !shown.length ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center text-sm text-slate-400">
              <Activity className="mx-auto mb-2" />Nada registrado {category === "all" ? "" : `em ${ACTIVITY_CATEGORIES[category]} `}nos últimos {days} dias.
            </div>
          ) : (
            <div className="space-y-6">
              {groups.map((g) => (
                <section key={g.day} aria-label={g.day}>
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-slate-400">{g.day}</h2>
                  <ol className="relative space-y-2 border-l border-white/10 pl-5">
                    {g.events.map((e) => {
                      const Icon = ICONS[e.category];
                      return (
                        <li key={e.id} className="relative">
                          <span className="absolute -left-[29px] top-3 grid h-4 w-4 place-items-center rounded-full border border-red-500/40 bg-black"><span className="h-1.5 w-1.5 rounded-full bg-red-500" /></span>
                          <Link to={e.href} className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/30 p-3 hover:border-white/25">
                            <Icon size={16} className="mt-0.5 shrink-0 text-red-300" />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm text-white">{e.title}</p>
                              {e.detail ? <p className="mt-0.5 text-xs text-slate-400">{e.detail}</p> : null}
                              <p className="mt-1 text-[10px] text-slate-500">{new Date(e.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · fonte: {e.source}</p>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              ))}
            </div>
          )}
      </main>
    </AppShell>
  );
}
