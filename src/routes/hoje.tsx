import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { HelpCircle } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { supabase } from "../integrations/supabase/client";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { useRadarOffers, useRiskCeiling, useTestPlans } from "../lib/radar-data";
import { PAID_STATUSES } from "../services/ninja-profit";
import { committedCents, daysLeft, salesTodayByCurrency } from "../services/test-lab";

const TITLE = "Hoje — cockpit de decisão — NINJA PROMAX";
const DESCRIPTION = "Em um olhar: oportunidades, alertas, vendas do dia, quanto do Teto de Risco já foi usado e os testes em andamento.";

export const Route = createFileRoute("/hoje")({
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
  component: TodayPage,
});

function Block({ title, seal, source, children }: { title: string; seal: string; source: string; children: ReactNode }) {
  return (
    <section className="flex flex-col rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-semibold">{title}</h2><span className="rounded border border-border px-1.5 text-[10px] font-semibold uppercase text-muted-foreground">{seal}</span></div>
      <div className="mt-3 flex-1 text-sm">{children}</div>
      <p className="mt-3 text-[11px] text-muted-foreground">Fonte: {source}</p>
    </section>
  );
}

const muted = "text-muted-foreground";

function TodayPage() {
  const { data: project, isLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const plans = useTestPlans(projectId);
  const ceiling = useRiskCeiling(projectId);
  const offers = useRadarOffers(projectId);
  const [why, setWhy] = useState(false);

  const alerts = useQuery({
    queryKey: ["hoje-alerts", projectId], enabled: Boolean(projectId),
    queryFn: async () => {
      const { data, error } = await supabase.from("alerts").select("id,title,severity,created_at").eq("project_id", projectId!).eq("resolved", false).order("created_at", { ascending: false }).limit(5);
      if (error) throw error;
      return data ?? [];
    },
  });
  const sales = useQuery({
    queryKey: ["hoje-sales", projectId], enabled: Boolean(projectId),
    queryFn: async () => {
      const since = new Date(); since.setUTCHours(0, 0, 0, 0); since.setUTCDate(since.getUTCDate() - 1);
      const { data, error } = await supabase.from("orders").select("data_kind,status,amount_cents,currency,paid_at,created_at").eq("project_id", projectId!).gte("created_at", since.toISOString()).limit(1000);
      if (error) throw error;
      return salesTodayByCurrency(data ?? [], PAID_STATUSES);
    },
  });

  const running = (plans.data ?? []).filter((p) => p.status === "em_andamento");
  const top = (offers.data ?? []).filter((o) => o.score != null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, 3);
  const c = ceiling.data;
  const usedMonth = committedCents(plans.data ?? [], "month");
  const usedWeek = committedCents(plans.data ?? [], "week");

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        <PageHeader eyebrow="VISÃO GERAL // HOJE" title="Hoje" description="O que pede decisão agora, em um olhar. Cada bloco mostra o selo e a fonte; sem dado, diz o que conectar." />
        <button type="button" onClick={() => setWhy((x) => !x)} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><HelpCircle size={15} /> O que é isso?</button>
        {why ? <p className="rounded-lg border border-border bg-card p-3 text-sm text-muted-foreground">É o seu cockpit do dia. Nada aqui é previsão de ganho: são os seus dados reais (vendas, testes, alertas) e as pistas do Radar, cada um com a origem.</p> : null}

        {isLoading ? <p className={muted}>Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">Entre na sua conta para ver o seu dia. <Link to="/auth" className="underline">Entrar</Link></p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Block title="Melhores oportunidades" seal="ESTIMADO" source="ofertas do seu Radar com nota calculada">
              {offers.isLoading ? <p className={muted}>Carregando…</p> : offers.isError ? <p className="text-destructive">Não foi possível ler o Radar.</p> : top.length === 0 ? (
                <p className={muted}>Nenhuma oferta com nota ainda. Cadastre ofertas no <Link to="/radar" search={{ aba: "ofertas" }} className="underline">Radar</Link>. É uma pista, não uma garantia.</p>
              ) : (
                <ol className="space-y-1">{top.map((o) => <li key={o.id} className="flex justify-between gap-2"><span className="truncate">{o.name}</span><span className="font-semibold">{o.score}</span></li>)}</ol>
              )}
            </Block>

            <Block title="Alertas que pedem ação" seal="OBSERVADO" source="Central de alertas do projeto">
              {alerts.isLoading ? <p className={muted}>Carregando…</p> : alerts.isError ? <p className="text-destructive">Não foi possível ler os alertas.</p> : (alerts.data ?? []).length === 0 ? <p className={muted}>Nenhum alerta aberto.</p> : (
                <ul className="space-y-1">{(alerts.data ?? []).map((a) => <li key={a.id} className="truncate">{a.severity === "critical" ? "● " : "○ "}{a.title}</li>)}</ul>
              )}
              <Link to="/alerts" className="mt-2 inline-block text-xs underline">Abrir alertas</Link>
            </Block>

            <Block title="Vendas e gasto do dia" seal="OBSERVADO" source="pedidos pagos de hoje (desde 00:00 UTC); gasto em anúncios depende da conta conectada">
              {sales.isLoading ? <p className={muted}>Carregando…</p> : sales.isError ? <p className="text-destructive">Não foi possível ler as vendas.</p> : (sales.data ?? []).length === 0 ? <p className={muted}>Nenhuma venda paga registrada hoje.</p> : (
                <ul>{(sales.data ?? []).map((s) => <li key={s.currency}><b>{formatMoney(s.cents, s.currency)}</b> <span className={muted}>em {s.count} venda(s)</span></li>)}</ul>
              )}
              <p className="mt-2 text-xs text-muted-foreground">Gasto em anúncios hoje: AGUARDANDO CONEXÃO (conecte sua conta de anúncios em <Link to="/integrations" className="underline">Integrações</Link>).</p>
            </Block>

            <Block title="Teto de Risco usado" seal="MANUAL" source="seus planos de teste comparados ao teto que você definiu">
              {ceiling.isLoading ? <p className={muted}>Carregando…</p> : !c ? <p className={muted}>Teto não definido. <Link to="/laboratorio" className="underline">Definir agora</Link></p> : (
                <ul className="space-y-1">
                  <li>Semana: <b>{formatMoney(usedWeek, c.currency)}</b>{c.weeklyCapCents ? <span className={muted}> de {formatMoney(c.weeklyCapCents, c.currency)}</span> : <span className={muted}> (sem limite semanal)</span>}</li>
                  <li>Mês: <b>{formatMoney(usedMonth, c.currency)}</b>{c.monthlyCapCents ? <span className={muted}> de {formatMoney(c.monthlyCapCents, c.currency)}</span> : <span className={muted}> (sem limite mensal)</span>}</li>
                  <li className={muted}>Máximo por teste: {formatMoney(c.maxTestCostCents, c.currency)}</li>
                </ul>
              )}
              <p className="mt-2 text-[11px] text-muted-foreground">Soma do custo máximo dos planos criados no período (pior caso), não do gasto real.</p>
            </Block>

            <Block title="Testes em andamento" seal="MANUAL" source="Laboratório de testes">
              {plans.isLoading ? <p className={muted}>Carregando…</p> : running.length === 0 ? <p className={muted}>Nenhum teste em andamento.</p> : (
                <ul className="space-y-1">{running.map((p) => <li key={p.id} className="flex justify-between gap-2"><span className="truncate">{p.hypothesis}</span><span className="shrink-0 text-xs">faltam {daysLeft(p) ?? "?"} dia(s)</span></li>)}</ul>
              )}
              <Link to="/laboratorio" className="mt-2 inline-block text-xs underline">Abrir laboratório</Link>
            </Block>

            <Block title="Qual é o menor teste que responde minha dúvida hoje?" seal="PERGUNTA" source="Ninja AI, com os seus dados">
              <p className={muted}>Pergunte à Ninja AI. Ela respeita o seu Teto de Risco e nunca age sozinha.</p>
              <Link to="/conversa-ia" className="mt-3 inline-flex min-h-9 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground">Perguntar à Ninja AI</Link>
            </Block>
          </div>
        )}
      </main>
    </AppShell>
  );
}
