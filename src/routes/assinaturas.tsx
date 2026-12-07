import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { useSubscriptions } from "../lib/ninja-sales-crud";
import { useContacts } from "../lib/crm-data";
import { useOffers } from "../lib/ninja-crud";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import {
  isRecurring,
  monthlyCents,
  subscriptionStatusLabel,
  summarizeSubscriptions,
} from "../services/external-checkout";

const TITLE = "Assinaturas — NINJA PROMAX";
const DESCRIPTION = "Assinaturas ativas, em atraso e canceladas do projeto, com receita recorrente estimada por mês.";

export const Route = createFileRoute("/assinaturas")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SubscriptionsPage,
});

type Filter = "todas" | "ativas" | "atraso" | "canceladas";

function SubscriptionsPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const subscriptions = useSubscriptions(projectId);
  const contacts = useContacts(projectId);
  const offers = useOffers(projectId);
  const [filter, setFilter] = useState<Filter>("todas");

  const rows = useMemo(() => subscriptions.data ?? [], [subscriptions.data]);
  const summary = useMemo(() => summarizeSubscriptions(rows), [rows]);
  const contactName = useMemo(() => new Map((contacts.data ?? []).map((c) => [c.id, c.name || c.email || "Cliente"])), [contacts.data]);
  const offerName = useMemo(() => new Map((offers.data ?? []).map((o) => [o.id, o.name])), [offers.data]);

  const currencies = [...summary.byCurrency.entries()].sort((a, b) => b[1] - a[1]);
  const mainCurrency = currencies[0]?.[0] ?? rows[0]?.currency ?? "BRL";
  const mainMrr = currencies[0]?.[1] ?? 0;

  const visible = rows.filter((row) => {
    if (filter === "todas") return true;
    if (filter === "ativas") return ["active", "trialing"].includes(row.status.toLowerCase());
    if (filter === "atraso") return ["past_due", "unpaid"].includes(row.status.toLowerCase());
    return ["canceled", "cancelled", "expired"].includes(row.status.toLowerCase());
  });

  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="VENDAS // ASSINATURAS"
          title="Assinaturas"
          description="Quem paga todo mês, quem atrasou e quem cancelou. A receita recorrente é uma estimativa: soma o valor de cada assinatura ativa normalizada para o mês, sem converter moeda."
        />

        {!projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
            Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link>
          </p>
        ) : (
          <div className="space-y-5">
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumo das assinaturas">
              <button type="button" onClick={() => setFilter(filter === "ativas" ? "todas" : "ativas")} aria-pressed={filter === "ativas"}
                className={`rounded-xl border p-4 text-left transition ${filter === "ativas" ? "border-red-400/50 bg-red-500/10" : "border-white/8 bg-black/25 hover:border-white/20"}`}>
                <p className="text-[11px] text-slate-400">Ativas</p>
                <p className="mt-2 font-mono text-lg text-white">{summary.active}</p>
              </button>
              <button type="button" onClick={() => setFilter(filter === "atraso" ? "todas" : "atraso")} aria-pressed={filter === "atraso"}
                className={`rounded-xl border p-4 text-left transition ${filter === "atraso" ? "border-red-400/50 bg-red-500/10" : "border-white/8 bg-black/25 hover:border-white/20"}`}>
                <p className="text-[11px] text-slate-400">Em atraso</p>
                <p className={`mt-2 font-mono text-lg ${summary.pastDue ? "text-red-300" : "text-white"}`}>{summary.pastDue}</p>
              </button>
              <button type="button" onClick={() => setFilter(filter === "canceladas" ? "todas" : "canceladas")} aria-pressed={filter === "canceladas"}
                className={`rounded-xl border p-4 text-left transition ${filter === "canceladas" ? "border-red-400/50 bg-red-500/10" : "border-white/8 bg-black/25 hover:border-white/20"}`}>
                <p className="text-[11px] text-slate-400">Canceladas</p>
                <p className="mt-2 font-mono text-lg text-white">{summary.canceled}</p>
              </button>
              <div className="rounded-xl border border-white/8 bg-black/25 p-4">
                <p className="text-[11px] text-slate-400">Receita recorrente / mês</p>
                <p className="mt-2 font-mono text-lg text-white">{formatMoney(mainMrr, mainCurrency)}</p>
                <p className="mt-1 text-[10px] text-slate-600">estimativa, sem conversão de moeda</p>
              </div>
            </section>

            {currencies.length > 1 ? (
              <p className="text-[11px] text-orange-300">
                Há assinaturas em mais de uma moeda. O cartão mostra só {mainCurrency}; as demais aparecem na lista, sem conversão.
              </p>
            ) : null}

            <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Lista de assinaturas">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-white">Assinaturas {filter !== "todas" ? `· ${filterLabel(filter)}` : ""}</h2>
                {filter !== "todas" ? <button type="button" onClick={() => setFilter("todas")} className="text-xs text-slate-400 hover:text-white">Ver todas</button> : null}
              </div>

              {subscriptions.isLoading ? <p className="mt-3 text-xs text-slate-500">Carregando…</p> : null}
              {subscriptions.error ? <p role="alert" className="mt-3 text-xs text-red-300">Não foi possível carregar as assinaturas.</p> : null}
              {!subscriptions.isLoading && !rows.length ? (
                <div className="mt-4 rounded-xl border border-dashed border-white/10 p-6 text-center">
                  <p className="text-sm text-slate-300">Nenhuma assinatura registrada.</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Elas aparecem aqui quando um checkout recorrente é pago ou quando a integração da plataforma envia o evento. Vendendo por Hotmart/Kiwify, conecte o webhook em{" "}
                    <Link to="/integrations" className="text-red-300 underline">Integrações</Link>.
                  </p>
                </div>
              ) : null}

              <ul className="mt-3 divide-y divide-white/5">
                {visible.map((row) => {
                  const monthly = monthlyCents(row.amount_cents, row.interval, row.interval_count);
                  return (
                    <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm text-white">{contactName.get(row.customer_id) ?? "Cliente"}</p>
                        <p className="text-[11px] text-slate-500">
                          {offerName.get(row.offer_id ?? "") ?? "Oferta removida"} · {row.provider}
                          {row.current_period_end ? ` · próxima cobrança ${formatDateTimeLocalized(row.current_period_end)}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="text-right">
                          <p className="font-mono text-sm text-slate-200">{formatMoney(row.amount_cents, row.currency)}</p>
                          <p className="text-[10px] text-slate-600">
                            {cycleLabel(row.interval, row.interval_count)}
                            {monthly !== null ? ` · ${formatMoney(monthly, row.currency)}/mês` : ""}
                          </p>
                        </div>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] ${statusTone(row.status)}`}>
                          {subscriptionStatusLabel(row.status)}
                          {row.cancel_at_period_end && isRecurring(row.status) ? " · cancela no fim" : ""}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <p className="mt-4 text-[10px] text-slate-600">
                A plataforma não cobra nem cancela assinatura por aqui: ela lê o que o provedor de pagamento registrou. Para parar uma cobrança, cancele no painel do provedor.
              </p>
            </section>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function filterLabel(filter: Filter): string {
  if (filter === "ativas") return "ativas";
  if (filter === "atraso") return "em atraso";
  if (filter === "canceladas") return "canceladas";
  return "todas";
}

function cycleLabel(interval: string, count: number): string {
  const n = Number.isFinite(count) && count > 1 ? count : 1;
  const forms: Record<string, [string, string]> = {
    day: ["dia", "dias"],
    week: ["semana", "semanas"],
    month: ["mês", "meses"],
    year: ["ano", "anos"],
  };
  const [one, many] = forms[interval] ?? [interval, interval];
  return n === 1 ? `a cada ${one}` : `a cada ${n} ${many}`;
}

function statusTone(status: string): string {
  const value = (status ?? "").toLowerCase();
  if (["active", "trialing"].includes(value)) return "border-emerald-400/30 bg-emerald-400/10 text-emerald-200";
  if (["past_due", "unpaid"].includes(value)) return "border-red-400/30 bg-red-500/10 text-red-200";
  if (["canceled", "cancelled", "expired"].includes(value)) return "border-white/10 text-slate-400";
  return "border-white/10 text-slate-300";
}
