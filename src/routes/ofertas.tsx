import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays, Clapperboard, ExternalLink, FolderKanban, Loader2, RotateCw, Users } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProject } from "../lib/ninja-data";
import { STATUSES } from "../services/offer-plan";

const TITLE = "Ofertas — NINJA PROMAX";
const DESCRIPTION = "Centro comercial: Sazonalidade, Ninja Produtora, Minhas ofertas e ofertas de equipes parceiras como a Trip Angle.";
const TRIP_ANGLE = "https://swipe-trip-angle.vercel.app/";

type Search = { aba?: "trip-angle" };

export const Route = createFileRoute("/ofertas")({
  validateSearch: (search: Record<string, unknown>): Search => (search["aba"] === "trip-angle" ? { aba: "trip-angle" } : {}),
  head: () => ({ meta: [
    { title: TITLE }, { name: "description", content: DESCRIPTION },
    { property: "og:title", content: TITLE }, { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: OfertasPage,
});

const LABEL: Record<string, string> = Object.fromEntries(STATUSES);

function OfertasPage() {
  const { aba } = Route.useSearch();
  return (
    <AppShell>
      {aba === "trip-angle" ? <TripAngle /> : <Central />}
    </AppShell>
  );
}

function Central() {
  const project = useCurrentProject(); const pid = project.data?.projectId;
  const q = useQuery({ queryKey: ["offers-central", pid], enabled: Boolean(pid), queryFn: async () => {
    const [plans, ideas] = await Promise.all([
      supabase.from("offer_plans").select("id, status").eq("project_id", pid!).limit(1000),
      supabase.from("offer_ideas").select("id", { count: "exact", head: true }).eq("project_id", pid!),
    ]);
    if (plans.error || ideas.error) throw plans.error ?? ideas.error;
    const byStatus = new Map<string, number>();
    for (const p of plans.data ?? []) byStatus.set(p.status, (byStatus.get(p.status) ?? 0) + 1);
    return { plans: plans.data?.length ?? 0, ideas: ideas.count ?? 0, byStatus: [...byStatus.entries()] };
  } });

  const cards = [
    { to: "/sazonalidade" as const, icon: CalendarDays, title: "Sazonalidade", text: "Datas comerciais por país e ideias de oferta para cada data." },
    { to: "/ninja-produtora" as const, icon: Clapperboard, title: "Ninja Produtora", text: "Descobrir oportunidades e montar oferta, entregável, criativos e página em cinco etapas." },
    { to: "/minhas-ofertas" as const, icon: FolderKanban, title: "Minhas ofertas", text: "Ofertas criadas, em produção, em teste e pausadas, com versão." },
  ];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="OFERTAS · CENTRO COMERCIAL" title="Central de ofertas" description="Tudo o que é oferta em um só lugar. Cada atalho abre a tela completa; nada é copiado aqui." />
      <section aria-label="Resumo das ofertas" className="grid gap-3 sm:grid-cols-3">
        {project.isLoading || q.isLoading ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Lendo suas ofertas…</p>
        ) : !pid ? (
          <p className="text-sm text-muted-foreground">Escolha um projeto para ver suas ofertas.</p>
        ) : q.error ? (
          <p role="alert" className="text-sm text-destructive">Não foi possível ler suas ofertas. <button type="button" className="underline" onClick={() => void q.refetch()}>Tentar de novo</button></p>
        ) : (
          <>
            <Stat label="Ideias salvas" value={q.data?.ideas ?? 0} />
            <Stat label="Ofertas montadas" value={q.data?.plans ?? 0} />
            <div className="rounded-lg border border-border bg-card p-4">
              <p className="text-xs text-muted-foreground">Por situação <span className="ml-1 rounded border border-border px-1.5 text-[10px]">OBSERVADO</span></p>
              {q.data?.byStatus.length ? (
                <ul className="mt-2 space-y-1 text-sm">{q.data.byStatus.map(([s, n]) => <li key={s} className="flex justify-between gap-2"><span>{LABEL[s] ?? s}</span><span className="font-semibold">{n}</span></li>)}</ul>
              ) : <p className="mt-2 text-sm text-muted-foreground">Nenhuma oferta ainda.</p>}
            </div>
          </>
        )}
      </section>
      <section aria-label="Áreas de ofertas" className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.to} to={c.to} className="group flex min-h-32 flex-col rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/60">
            <c.icon className="size-5 text-primary" />
            <h2 className="mt-3 font-semibold text-foreground">{c.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{c.text}</p>
          </Link>
        ))}
        <Link to="/ofertas" search={{ aba: "trip-angle" }} className="group flex min-h-32 flex-col rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/60">
          <Users className="size-5 text-primary" />
          <h2 className="mt-3 font-semibold text-foreground">Trip Angle</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ofertas já pesquisadas pela equipe parceira (fonte externa, não conferida).</p>
        </Link>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label} <span className="ml-1 rounded border border-border px-1.5 text-[10px]">OBSERVADO</span></p>
      <p className="mt-2 text-2xl font-semibold text-foreground">{value}</p>
    </div>
  );
}

function TripAngle() {
  const [recarga, setRecarga] = useState(0);
  return (
    <>
      <PageHeader eyebrow="OFERTAS · TRIP ANGLE" title="Trip Angle" description="Ofertas já pesquisadas por equipes parceiras." />
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Ofertas da Trip Angle</h2>
            <span className="text-xs rounded border border-border px-2 py-0.5 text-muted-foreground">Fonte externa · equipe Trip Angle</span>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setRecarga((n) => n + 1)} className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted">
              <RotateCw className="h-4 w-4" /> Recarregar
            </button>
            <a href={TRIP_ANGLE} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded border border-border px-3 py-1.5 text-sm hover:bg-muted">
              <ExternalLink className="h-4 w-4" /> Abrir em nova aba
            </a>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Conteúdo e números são da Trip Angle, não conferidos pela plataforma.</p>
        <iframe key={recarga} src={TRIP_ANGLE} title="Ofertas da Trip Angle" className="h-[80vh] w-full rounded border border-border bg-background" loading="lazy" referrerPolicy="no-referrer" />
      </section>
    </>
  );
}
