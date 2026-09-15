import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  CircleDollarSign,
  Eye,
  MousePointerClick,
  Play,
  RefreshCw,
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
  const liveMetrics = useLiveMetrics(project.data?.projectId);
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
    } catch { setFeedback("Não foi possível criar a campanha. Verifique suas permissões."); }
  };

  const totals = useMemo(() => {
    if (mode === "live") {
      const m = liveMetrics.data;
      return m ? { spend: m.spendCents / 100, revenue: m.netRevenueCents / 100, impressions: m.impressions, clicks: m.clicks, conversions: m.conversions + m.trackedConversions } : null;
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

  const roas = totals ? totals.revenue / totals.spend : 0;
  const ctr = totals ? (totals.clicks / totals.impressions) * 100 : 0;
  const cpa = totals && totals.conversions > 0 ? totals.spend / totals.conversions : 0;
  const cpc = totals && totals.clicks > 0 ? totals.spend / totals.clicks : 0;
  const conversionRate = totals && totals.clicks > 0 ? (totals.conversions / totals.clicks) * 100 : 0;
  const diagnosis = totals ? (totals.spend <= 0 ? "Sem investimento suficiente para diagnosticar." : totals.conversions === 0 ? "Há investimento, mas nenhuma conversão registrada: revise tracking, oferta e página." : roas < 1 ? "A campanha está retornando menos receita do que o investimento atribuído." : conversionRate < 1 ? "Há tráfego, mas a conversão está baixa: priorize testes de oferta e página." : "Os indicadores atuais mostram eficiência positiva; procure escalar com testes controlados.") : "Aguardando dados reais.";

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {["Hoje", "Ontem", "7 dias", "30 dias"].map((item) => (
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

        <div className="mb-3"><span className="ninja-live">CAMPAIGN SIGNAL</span></div>
        <PageHeader
          eyebrow="NINJA CAMPAIGNS"
          title="Central de métricas da campanha"
          description="Acompanhe investimento, receita, ROAS, CTR e conversões. Dados reais só aparecem depois que uma fonte de anúncios for conectada."
        />

        {mode === "live" ? (
          <section className="ninja-panel mt-6 rounded-2xl border-red-400/20 bg-gradient-to-br from-red-500/[.08] via-black/35 to-black/25 p-6">
            <p className="text-xs tracking-[.2em] text-red-300">DADOS REAIS E ATRIBUIÇÃO</p>
            <h2 className="mt-3 text-2xl font-semibold text-white">Conecte sua campanha para começar a acompanhar</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">
              A plataforma usa os dados reais disponíveis no projeto para começar a relacionar investimento, eventos e conversões. Integrações de Meta Ads e Google Ads poderão enriquecer essa atribuição quando conectadas.
            </p>
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              <SetupCard title="1. Fonte de anúncios" detail="Conectar a conta autorizada da campanha." />
              <SetupCard title="2. Dados de conversão" detail="Ativar tracking ou importar eventos válidos." />
              <SetupCard title="3. Dashboard ao vivo" detail="Atualizar as métricas observadas no Command Center." />
            </div>
          </section>
        ) : null}

        {mode === "live" && (
          <section className="ninja-panel mt-6 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <Target className="text-red-300" size={20} />
              <div>
                <p className="text-xs tracking-[.16em] text-slate-500">DADOS OBSERVADOS</p>
                <h2 className="text-lg font-semibold text-white">Campanhas do projeto</h2>
              </div>
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-4">
              <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nome da campanha" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600 sm:col-span-2" />
              <select value={form.channel} onChange={(e) => setForm((f) => ({ ...f, channel: e.target.value }))} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">
                <option>Meta Ads</option>
                <option>Google Ads</option>
                <option>TikTok Ads</option>
                <option>Orgânico</option>
              </select>
              <input value={form.budget} onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))} placeholder="Orçamento diário (R$)" inputMode="decimal" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
            </div>
            <button type="button" onClick={submitCampaign} disabled={createCampaign.isPending || !form.name.trim()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-400 disabled:opacity-50">
              <Plus size={15} />{createCampaign.isPending ? "Criando..." : "Criar campanha"}
            </button>

            <div className="mt-5 space-y-2">
              {(campaigns.data ?? []).length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/15 px-4 py-6 text-center text-xs text-slate-500">Nenhuma campanha registrada. Crie a primeira acima.</p>
              ) : (campaigns.data ?? []).map((campaign) => (
                <div key={campaign.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-white">{campaign.name}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{campaign.channel} • investido {formatCurrency(campaign.spend_cents / 100)} • {campaign.clicks} cliques • {campaign.conversions} conversões</p>
                  </div>
                  <button type="button" onClick={() => deleteCampaign.mutate(campaign.id)} aria-label={`Remover ${campaign.name}`} className="text-slate-500 transition hover:text-red-300">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
            {feedback && <p className="mt-4 text-xs text-slate-400">{feedback}</p>}
          </section>
        )}

        {mode === "demo" && (
          <>
            <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <Metric icon={<Wallet size={18} />} label="Investimento" value={formatCurrency(totals?.spend ?? 0)} />
              <Metric icon={<CircleDollarSign size={18} />} label="Receita atribuída" value={formatCurrency(totals?.revenue ?? 0)} />
              <Metric icon={<TrendingUp size={18} />} label="ROAS" value={roas.toFixed(2) + "x"} />
              <Metric icon={<MousePointerClick size={18} />} label="CTR" value={ctr.toFixed(2) + "%"} />
              <Metric icon={<Target size={18} />} label="Conversões" value={String(totals?.conversions ?? 0)} />
              <Metric icon={<MousePointerClick size={18} />} label="CPC" value={formatCurrency(cpc)} />
              <Metric icon={<TrendingUp size={18} />} label="Taxa de conversão" value={conversionRate.toFixed(2) + "%"} />
            </section>

            <section className="mt-6 grid gap-6 xl:grid-cols-[1.25fr_.75fr]">
              <article className="ninja-panel ninja-action rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  <BarChart3 className="text-red-300" size={20} />
                  <div>
                    <p className="text-xs tracking-[.16em] text-slate-500">DEMONSTRAÇÃO</p>
                    <h2 className="text-lg font-semibold text-white">Campanhas monitoradas</h2>
                  </div>
                </div>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-slate-500">
                      <tr>
                        <th className="pb-3 font-medium">Campanha</th>
                        <th className="pb-3 font-medium">Investimento</th>
                        <th className="pb-3 font-medium">Receita</th>
                        <th className="pb-3 font-medium">ROAS</th>
                        <th className="pb-3 font-medium">Conversões</th>
                      </tr>
                    </thead>
                    <tbody>
                      {demoCampaigns.map((campaign) => (
                        <tr key={campaign.name} className="border-b border-white/[.06]">
                          <td className="py-4">
                            <p className="font-medium text-white">{campaign.name}</p>
                            <p className="mt-1 text-xs text-slate-500">{campaign.platform}</p>
                          </td>
                          <td className="py-4 text-slate-300">{formatCurrency(campaign.spend)}</td>
                          <td className="py-4 text-slate-300">{formatCurrency(campaign.revenue)}</td>
                          <td className="py-4 text-red-200">{(campaign.revenue / campaign.spend).toFixed(2)}x</td>
                          <td className="py-4 text-slate-300">{campaign.conversions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>

              <article className="rounded-2xl border border-white/10 bg-black/30 p-5">
                <div className="flex items-center gap-3">
                  <Eye className="text-red-300" size={20} />
                  <div>
                    <p className="text-xs tracking-[.16em] text-slate-500">NINJA AI STRATEGIST</p>
                    <h2 className="text-lg font-semibold text-white">Leitura inicial</h2>
                  </div>
                </div>
                <div className="mt-5 space-y-3 text-sm leading-6 text-slate-400">
                  <p><span className="font-medium text-white">ROAS:</span> demonstração consolidada em {roas.toFixed(2)}x.</p>
                  <p><span className="font-medium text-white">CTR:</span> {ctr.toFixed(2)}% nas fontes simuladas.</p>
                  <p><span className="font-medium text-white">CPA:</span> {formatCurrency(cpa)} por conversão.</p>
                  <p><span className="font-medium text-white">CPC:</span> {formatCurrency(cpc)} por clique.</p>
                  <p><span className="font-medium text-white">Conversão:</span> {conversionRate.toFixed(2)}% dos cliques viraram conversões.</p>
                  <p className="rounded-xl border border-red-400/20 bg-red-500/[.06] p-4 text-red-100">
                    Esses números são apenas demonstração. O diagnóstico real será gerado com os dados da sua própria campanha.
                  </p>
                </div>
              </article>
            </section>
          </>
        ) : null}

        <p className="mt-6 text-center text-xs text-slate-600">
          Período selecionado: {period} • modo atual: {mode === "demo" ? "demonstração" : "dados reais aguardando conexão"}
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
      <p className="ninja-metric-value mt-2 text-2xl font-semibold text-white">{value}</p>
    </article>
  );
}

function SetupCard({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="ninja-panel rounded-xl p-4">
      <p className="font-medium text-white">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-400">{detail}</p>
    </div>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
  }).format(value);
}
