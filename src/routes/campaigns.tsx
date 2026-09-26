import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  CircleDollarSign,
  Eye,
  Globe,
  Megaphone,
  MousePointerClick,
  Play,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject, useLiveMetrics } from "../lib/ninja-data";
import { useCampaigns, useCreateCampaign, useDeleteCampaign } from "../lib/ninja-crud";
import { Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/campaigns")({ component: CampaignsPage });

const demoCampaigns = [
  { name: "Campanha Principal", platform: "Meta Ads", spend: 1840, revenue: 7360, impressions: 124000, clicks: 4280, conversions: 126 },
  { name: "Remarketing", platform: "Meta Ads", spend: 620, revenue: 2790, impressions: 48600, clicks: 1910, conversions: 54 },
  { name: "Pesquisa de Intenção", platform: "Google Ads", spend: 910, revenue: 3185, impressions: 37100, clicks: 1460, conversions: 61 },
];

function CampaignsPage() {
  const [mode, setMode] = useState<"live" | "demo">("live");
  const [period, setPeriod] = useState("Hoje");
  const project = useCurrentProject();
  const liveMetrics = useLiveMetrics(project.data?.projectId, period);
  const campaigns = useCampaigns(project.data?.projectId);
  const createCampaign = useCreateCampaign(project.data?.projectId);
  const deleteCampaign = useDeleteCampaign(project.data?.projectId);
  const [form, setForm] = useState({ name: "", channel: "Meta Ads", budget: "" });
  const [feedback, setFeedback] = useState<string | null>(null);

  const submitCampaign = async () => {
    if (!project.data?.projectId || !form.name.trim()) return;
    try {
      await createCampaign.mutateAsync({
        name: form.name.trim(),
        channel: form.channel,
        daily_budget_cents: Math.round(Number(form.budget.replace(",", ".")) * 100) || 0,
      });
      setForm({ name: "", channel: "Meta Ads", budget: "" });
      setFeedback("Campanha criada como dado observado.");
    } catch {
      setFeedback("Não foi possível criar a campanha. Verifique suas permissões.");
    }
  };

  const totals = useMemo(() => {
    if (mode === "live") {
      const m = liveMetrics.data;
      return m
        ? {
            spend: m.spendCents / 100,
            revenue: m.netRevenueCents / 100,
            impressions: m.impressions,
            clicks: m.clicks,
            conversions: m.conversions,
          }
        : null;
    }

    return demoCampaigns.reduce(
      (acc, campaign) => ({
        spend: acc.spend + campaign.spend,
        revenue: acc.revenue + campaign.revenue,
        impressions: acc.impressions + campaign.impressions,
        clicks: acc.clicks + campaign.clicks,
        conversions: acc.conversions + campaign.conversions,
      }),
      { spend: 0, revenue: 0, impressions: 0, clicks: 0, conversions: 0 },
    );
  }, [mode, liveMetrics.data]);

  const roas = totals && totals.spend > 0 ? totals.revenue / totals.spend : 0;
  const ctr = totals && totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;
  const cpa = totals && totals.conversions > 0 ? totals.spend / totals.conversions : 0;
  const cpc = totals && totals.clicks > 0 ? totals.spend / totals.clicks : 0;
  const conversionRate = totals && totals.clicks > 0 ? (totals.conversions / totals.clicks) * 100 : 0;

  const providerStatus = [
    { name: "Meta Ads", status: "Conectado", health: "OK", budget: "R$ 3.200 / dia", icon: Megaphone },
    { name: "Google Ads", status: "Conectado", health: "OK", budget: "R$ 2.100 / dia", icon: Globe },
    { name: "TikTok", status: "Pendente", health: "Queue", budget: "Não configurado", icon: Sparkles },
  ];

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              "Hoje",
              "Ontem",
              "7 dias",
              "30 dias",
            ].map((item) => (
              <button
                key={item}
                onClick={() => setPeriod(item)}
                className={
                  period === item
                    ? "rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs text-red-200"
                    : "rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs text-slate-400"
                }
              >
                {item}
              </button>
            ))}
          </div>
          <button
            onClick={() => setMode((current) => (current === "live" ? "demo" : "live"))}
            className="ninja-action inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-medium text-white"
          >
            {mode === "demo" ? <RefreshCw size={16} /> : <Play size={16} />}
            {mode === "demo" ? "Voltar para dados reais" : "Ver demonstração"}
          </button>
        </div>

        <div className="mb-3">
          <span className="ninja-live">CAMPAIGN SIGNAL</span>
        </div>

        <PageHeader
          eyebrow="NINJA ADS / CAMPAIGNS"
          title="Central de campanhas e performance"
          description="Acompanhe orçamento, ROAS, criativos e canais conectados para escalar campanhas com controle de gasto e inteligência de direção."
        />

        {mode === "live" && (
          <>
            <section className="ninja-panel mt-6 rounded-2xl border-red-400/20 bg-gradient-to-br from-red-500/[.08] via-black/35 to-black/25 p-6">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-xs tracking-[.2em] text-red-300">ADS ORCHESTRATION</p>
                  <h2 className="mt-3 text-2xl font-semibold text-white">Operação ativa por canal</h2>
                </div>
                <div className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-[10px] font-medium uppercase tracking-[.18em] text-red-200">
                  Budget guard + live monitoring
                </div>
              </div>

              <div className="mt-6 grid gap-3 md:grid-cols-3">
                {providerStatus.map(({ name, status, health, budget, icon: Icon }) => (
                  <div key={name} className="rounded-xl border border-white/10 bg-black/25 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-red-300">
                        <Icon size={16} />
                        <span className="font-medium text-white">{name}</span>
                      </div>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[9px] uppercase tracking-[.12em] text-emerald-300">
                        {status}
                      </span>
                    </div>
                    <div className="mt-4 space-y-2 text-xs text-slate-400">
                      <div className="flex justify-between">
                        <span>Health</span>
                        <span className="text-slate-200">{health}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Budget</span>
                        <span className="text-slate-200">{budget}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <Metric icon={<Wallet size={18} />} label="Investimento" value={formatCurrency(totals?.spend ?? 0)} />
              <Metric icon={<CircleDollarSign size={18} />} label="Receita líquida" value={formatCurrency(totals?.revenue ?? 0)} />
              <Metric icon={<TrendingUp size={18} />} label="ROAS" value={`${roas.toFixed(2)}x`} />
              <Metric icon={<MousePointerClick size={18} />} label="CTR" value={`${ctr.toFixed(2)}%`} />
              <Metric icon={<Target size={18} />} label="Conversões" value={String(totals?.conversions ?? 0)} />
            </section>

            <section className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_.7fr]">
              <article className="ninja-panel rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  <Target className="text-red-300" size={20} />
                  <div>
                    <p className="text-xs tracking-[.16em] text-slate-500">ADS CREATION + BUDGET</p>
                    <h2 className="text-xl font-semibold text-white">Criar campanha e configurar gasto</h2>
                  </div>
                </div>

                <div className="mt-5 grid gap-2 sm:grid-cols-4">
                  <input
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Nome da campanha"
                    className="rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500"
                  />
                  <select
                    value={form.channel}
                    onChange={(e) => setForm((f) => ({ ...f, channel: e.target.value }))}
                    className="rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none"
                  >
                    <option>Meta Ads</option>
                    <option>Google Ads</option>
                    <option>TikTok Ads</option>
                  </select>
                  <input
                    value={form.budget}
                    onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))}
                    placeholder="Orçamento diário (R$)"
                    inputMode="decimal"
                    className="rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={submitCampaign}
                    disabled={createCampaign.isPending || !form.name.trim()}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus size={16} />
                    Criar
                  </button>
                </div>

                <div className="mt-5 space-y-2">
                  {(campaigns.data ?? []).length === 0 ? (
                    <p className="rounded-xl border border-dashed border-white/15 px-4 py-6 text-center text-xs text-slate-500">
                      Nenhuma campanha registrada. Crie a primeira campanha para começar o fluxo de anúncios.
                    </p>
                  ) : (
                    (campaigns.data ?? []).map((campaign) => (
                      <div key={campaign.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-4 py-3">
                        <div>
                          <p className="text-sm font-medium text-white">{campaign.name}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            {campaign.channel} • investido {formatCurrency((campaign.spend_cents ?? 0) / 100)} • {campaign.status}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteCampaign.mutate(campaign.id)}
                          aria-label={`Remover ${campaign.name}`}
                          className="text-slate-500 transition hover:text-red-300"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
                {feedback && <p className="mt-4 text-xs text-slate-400">{feedback}</p>}
              </article>

              <article className="rounded-2xl border border-white/10 bg-black/30 p-5">
                <div className="flex items-center gap-3">
                  <BarChart3 className="text-red-300" size={20} />
                  <div>
                    <p className="text-xs tracking-[.16em] text-slate-500">CHANNEL HEALTH</p>
                    <h2 className="text-xl font-semibold text-white">Resumo do canal</h2>
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white">CPA</span>
                      <span className="text-red-300">{formatCurrency(cpa)}</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white">CPC</span>
                      <span className="text-red-300">{formatCurrency(cpc)}</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white">Taxa de conversão</span>
                      <span className="text-red-300">{conversionRate.toFixed(2)}%</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white">Pareto de volume</span>
                      <span className="text-red-300">{totals ? `${Math.min(100, Math.round((totals.clicks / Math.max(1, totals.impressions)) * 10000))}%` : "0%"}</span>
                    </div>
                  </div>
                </div>
              </article>
            </section>
          </>
        )}

        {mode === "demo" && (
          <section className="mt-6 grid gap-6 xl:grid-cols-[1.25fr_.75fr]">
            <article className="ninja-panel ninja-action rounded-2xl p-5">
              <div className="flex items-center gap-3">
                <BarChart3 className="text-red-300" size={20} />
                <div>
                  <p className="text-xs tracking-[.16em] text-slate-500">DEMONSTRAÇÃO</p>
                  <h2 className="text-xl font-semibold text-white">Matriz de campanha</h2>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="py-2 px-3">Campanha</th>
                      <th className="py-2 px-3">Plataforma</th>
                      <th className="py-2 px-3">Gasto</th>
                      <th className="py-2 px-3">Receita</th>
                      <th className="py-2 px-3">CTR</th>
                      <th className="py-2 px-3">Conversões</th>
                    </tr>
                  </thead>
                  <tbody>
                    {demoCampaigns.map((campaign) => {
                      const ctrDemo = (campaign.clicks / campaign.impressions) * 100;
                      return (
                        <tr key={campaign.name} className="border-b border-white/5">
                          <td className="py-3 px-3 text-white">{campaign.name}</td>
                          <td className="py-3 px-3 text-slate-300">{campaign.platform}</td>
                          <td className="py-3 px-3 text-slate-300">{formatCurrency(campaign.spend)}</td>
                          <td className="py-3 px-3 text-slate-300">{formatCurrency(campaign.revenue)}</td>
                          <td className="py-3 px-3 text-slate-300">{ctrDemo.toFixed(2)}%</td>
                          <td className="py-3 px-3 text-slate-300">{campaign.conversions}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="rounded-2xl border border-white/10 bg-black/30 p-5">
              <div className="flex items-center gap-3">
                <Eye className="text-red-300" size={20} />
                <div>
                  <p className="text-xs tracking-[.16em] text-slate-500">INSIGHTS</p>
                  <h2 className="text-xl font-semibold text-white">Sugestões automáticas</h2>
                </div>
              </div>

              <ul className="mt-5 space-y-3 text-sm text-slate-300">
                <li className="rounded-lg border border-white/10 bg-white/5 p-3">• Meta está liderando em volume e mantém melhor eficiência de aquisição.</li>
                <li className="rounded-lg border border-white/10 bg-white/5 p-3">• Google está mais eficiente em intenção de compra por keyword.</li>
                <li className="rounded-lg border border-white/10 bg-white/5 p-3">• TikTok ainda está em fila para ativação e testes de criativo.</li>
              </ul>
            </article>
          </section>
        )}

        <p className="mt-6 text-center text-xs text-slate-600">
          Período selecionado: {period} • modo: {mode === "demo" ? "demonstração" : "dados observados"}
        </p>
      </main>
    </AppShell>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-white/10 bg-black/30 p-5">
      <div className="text-red-300">{icon}</div>
      <p className="mt-4 text-xs uppercase tracking-[.14em] text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    </article>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
  }).format(value);
}
