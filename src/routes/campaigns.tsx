import { contentHead } from "@/lib/content-head";
import { formatMoneyLocalized } from "@/i18n/runtime";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { supabase } from "../integrations/supabase/client";
import { CircleDollarSign, MousePointerClick, RefreshCw, Target, TrendingUp, Wallet } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { DenseCampaignOperations } from "../components/modules/DenseCampaignOperations";
import { LiveOperationMapPanel } from "../components/modules/DenseStructureDepth";
import { useCurrentProject, useLiveMetrics } from "../lib/ninja-data";
import { useCampaigns, useCreateCampaign, useDeleteCampaign } from "../lib/ninja-crud";
import { runCampaignPrequal } from "../lib/campaign-prequal.functions";
import type { PrequalResult } from "../services/campaign-prequalification";
import { Plus, Trash2 } from "lucide-react";
import { OrganicPublicationPanel } from "../components/modules/OrganicPublicationPanel";
import { CrossChannelAdsPanel } from "../components/campaigns/CrossChannelAdsPanel";

export const Route = createFileRoute("/campaigns")({ head: () => contentHead("Campanhas e operação", "Acompanhe campanhas, orçamento e dados observados por período."), component: CampaignsPage });

function CampaignsPage() {
  const [period, setPeriod] = useState("Hoje");
  const project = useCurrentProject();
  const liveMetrics = useLiveMetrics(project.data?.projectId, period);
  const campaigns = useCampaigns(project.data?.projectId);
  const createCampaign = useCreateCampaign(project.data?.projectId);
  const deleteCampaign = useDeleteCampaign(project.data?.projectId);
  const [form, setForm] = useState({ name: "", channel: "Meta Ads", budget: "", audience: "", creativeText: "", landingPageUrl: "", keywords: "", headlines: "", descriptions: "" });
  const [feedback, setFeedback] = useState<string | null>(null);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const [unifiedAdsMetrics, setUnifiedAdsMetrics] = useState<{
    campaigns: number;
    impressions: number;
    clicks: number;
    conversions: number;
    spendCents: number;
    revenueCents: number;
    cpcCents: number | null;
    cpaCents: number | null;
    roas: number | null;
    providers: string[];
    observedFrom: string | null;
    observedUntil: string | null;
  } | null>(null);
  const [guardrailCampaignId, setGuardrailCampaignId] = useState("");
  const [guardrailDailyLimit, setGuardrailDailyLimit] = useState("");
  const [guardrailMinRoas, setGuardrailMinRoas] = useState("");
  const [guardrailScale, setGuardrailScale] = useState(false);
  const [prequalPreview, setPrequalPreview] = useState<PrequalResult | null>(null);
  const [prequalLoading, setPrequalLoading] = useState(false);
  const [prequalCheckedKey, setPrequalCheckedKey] = useState<string | null>(null);
  const syncAds = async () => {
    if (!project.data?.projectId) return;
    setSyncFeedback("Sincronizando fontes conectadas...");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("authentication_required");
      const response = await fetch("/api/ads/sync", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ projectId: project.data.projectId }) });
      const payload = await response.json() as {
        persisted?: number;
        syncedSnapshots?: number;
        failures?: Array<{ channel: string; error: string }>;
        error?: string;
        unifiedMetrics?: typeof unifiedAdsMetrics;
      };
      if (!response.ok) throw new Error(payload.error ?? "ads_sync_failed");
      setUnifiedAdsMetrics(payload.unifiedMetrics ?? null);
      setSyncFeedback("Sincronização concluída: " + (payload.syncedSnapshots ?? 0) + " observações, " + (payload.persisted ?? 0) + " persistidas.");
    } catch (error) { setSyncFeedback(error instanceof Error ? error.message : "ads_sync_failed"); }
  };
  const runCampaignControl = async (campaignId: string) => {
    if (!project.data?.projectId) return;
    if (!window.confirm("Confirmar execução do controle desta campanha? A ação pode pausar ou alterar o orçamento no provedor conectado.")) {
      setFeedback("Controle cancelado pelo operador.");
      return;
    }
    setFeedback("Executando controle operacional...");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("authentication_required");
      const response = await fetch("/api/ads/command", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ action: "control", projectId: project.data.projectId, campaignId, confirm: true }),
      });
      const payload = await response.json() as { error?: string; decision?: { action?: string; reason?: string } };
      if (!response.ok) throw new Error(payload.error ?? "campaign_control_failed");
      const action = payload.decision?.action ?? "none";
      setFeedback(action === "none" ? "CONTROLE OBSERVADO: nenhuma ação necessária neste momento." : "CONTROLE EXECUTADO: " + action + " · " + (payload.decision?.reason ?? "regra aplicada."));
      await campaigns.refetch();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "campaign_control_failed");
    }
  };

  const saveGuardrail = async () => {
    if (!project.data?.projectId || !guardrailCampaignId) return;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("authentication_required");
      const response = await fetch("/api/ads/command", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ action: "set_guardrail", projectId: project.data.projectId, campaignId: guardrailCampaignId, maxDailySpendCents: guardrailDailyLimit ? Math.round(Number(guardrailDailyLimit.replace(",", ".")) * 100) : null, autoPauseOnLimit: true, autoScaleEnabled: guardrailScale, scaleMinRoas: guardrailMinRoas ? Number(guardrailMinRoas.replace(",", ".")) : null, scaleStepPercent: 20 }) });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "guardrail_save_failed");
      setFeedback("Guardrail salvo: teto diário e escala automática configurados.");
    } catch (error) { setFeedback(error instanceof Error ? error.message : "guardrail_save_failed"); }
  };

  const runPrequalification = async () => {
    if (!project.data?.projectId || !["Meta Ads", "Google Ads", "TikTok Ads"].includes(form.channel)) return;
    setPrequalLoading(true);
    setFeedback("Executando pré-qualificação interna...");
    try {
      const result = await runCampaignPrequal({
        data: {
          projectId: project.data.projectId,
          channel: form.channel.toLowerCase().replace(" ads", "") as "google" | "meta" | "tiktok",
          objective: form.audience.trim(),
          landingPageUrl: form.landingPageUrl.trim() || undefined,
          keywords: form.keywords.split("\n").map((value) => value.trim()).filter(Boolean),
          headlines: [...form.headlines.split("\n").map((value) => value.trim()).filter(Boolean), form.creativeText.trim()].filter(Boolean),
          descriptions: form.descriptions.split("\n").map((value) => value.trim()).filter(Boolean),
        },
      });
      setPrequalPreview(result);
      setPrequalCheckedKey(JSON.stringify(form));
      setFeedback("Pré-qualificação concluída. Revise a previsão antes de publicar.");
    } catch (error) {
      setPrequalPreview(null);
      setPrequalCheckedKey(null);
      setFeedback(error instanceof Error ? error.message : "prequalificacao_falhou");
    } finally { setPrequalLoading(false); }
  };

  const submitCampaign = async () => {
    if (!project.data?.projectId || !form.name.trim()) return;
    if (prequalCheckedKey !== JSON.stringify(form)) { setFeedback("Execute a pré-qualificação antes de publicar."); return; }
    try {
      const dailyBudgetCents = Math.round(Number(form.budget.replace(",", ".")) * 100) || 0;
      const providerChannel = form.channel.toLowerCase().replace(" ads", "");
      if (["meta", "google", "tiktok"].includes(providerChannel)) {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData.session?.access_token;
        if (!accessToken) throw new Error("authentication_required");
        const response = await fetch("/api/ads/command", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken }, body: JSON.stringify({
          action: "create",
          projectId: project.data?.projectId,
          name: form.name.trim(),
          channel: providerChannel,
          dailyBudgetCents,
          ...(providerChannel === "google" ? {
            landingPageUrl: form.landingPageUrl.trim(),
            keywords: form.keywords.split("\n").map((value) => value.trim()).filter(Boolean),
            headlines: form.headlines.split("\n").map((value) => value.trim()).filter(Boolean),
            descriptions: form.descriptions.split("\n").map((value) => value.trim()).filter(Boolean),
          } : {}),
        }) });
        const payload = await response.json() as { error?: string; providerCampaignId?: string };
        if (!response.ok) throw new Error(payload.error ?? "campaign_create_failed");
        setFeedback("Campanha criada no " + form.channel + ". ID externo: " + (payload.providerCampaignId ?? "n/a"));
      } else {
        await createCampaign.mutateAsync({ name: form.name.trim(), channel: form.channel, daily_budget_cents: dailyBudgetCents });
      }
      setForm({ name: "", channel: "Meta Ads", budget: "", audience: "", creativeText: "", landingPageUrl: "", keywords: "", headlines: "", descriptions: "" });
      setFeedback("Campanha criada como dado observado.");
    } catch { setFeedback("Não foi possível criar a campanha. Verifique suas permissões."); }
  };

  const totals = useMemo(() => {
    const m = liveMetrics.data;
    return m ? { spend: m.spendCents / 100, revenue: m.netRevenueCents / 100, impressions: m.impressions, clicks: m.clicks, conversions: m.conversions } : null;
  }, [liveMetrics.data]);

  const roas = totals && totals.spend > 0 ? totals.revenue / totals.spend : 0;
  const ctr = totals && totals.impressions > 0 ? (totals.clicks / totals.impressions) * 100 : 0;
  const cpa = totals && totals.conversions > 0 ? totals.spend / totals.conversions : 0;
  const cpc = totals && totals.clicks > 0 ? totals.spend / totals.clicks : 0;
  const conversionRate = totals && totals.clicks > 0 ? (totals.conversions / totals.clicks) * 100 : 0;

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <div className="mb-3"><span className="ninja-live">CAMPAIGN SIGNAL</span></div>
        <PageHeader eyebrow="NINJA CAMPAIGNS" title="Central de métricas da campanha" description="Acompanhe investimento, receita, ROAS, CTR e conversões com o período selecionado." />
        <DenseCampaignOperations metrics={liveMetrics.data} campaigns={campaigns.data ?? []} />
      <div className="mt-3"><LiveOperationMapPanel campaigns={campaigns.data ?? []} /></div>
      <CrossChannelAdsPanel projectId={project.data?.projectId} campaigns={campaigns.data ?? []} onSync={syncAds} syncFeedback={syncFeedback} />

        <>
            <section className="ninja-panel mt-6 rounded-2xl border-red-400/20 bg-gradient-to-br from-red-500/[.08] via-black/35 to-black/25 p-6">
              <p className="text-xs tracking-[.2em] text-red-300">DADOS REAIS E ATRIBUIÇÃO</p>
              <h2 className="mt-3 text-2xl font-semibold text-white">Dados observados do projeto</h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">As métricas abaixo vêm das tabelas observadas do projeto. Meta Ads e Google Ads enriquecem investimento e atribuição somente quando suas fontes reais forem conectadas.</p>
              <div className="mt-6 grid gap-3 md:grid-cols-3">
                <SetupCard title="1. Fonte de anúncios" detail="Não conectado: nenhuma conta externa está sendo simulada." />
                <SetupCard title="2. Tracking" detail="Eventos reais do projeto entram no período selecionado." />
                <SetupCard title="3. Command Center" detail="Métricas observadas são atualizadas automaticamente." />
              </div>
            </section>
            {unifiedAdsMetrics && (
              <section className="ninja-panel mt-6 rounded-2xl border-red-400/20 bg-black/30 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs tracking-[.16em] text-red-300">OBSERVADO · MÍDIA UNIFICADA</p>
                    <h2 className="mt-1 text-lg font-semibold text-white">Meta + Google + TikTok</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {unifiedAdsMetrics.campaigns} campanhas · {unifiedAdsMetrics.providers.join(", ") || "nenhuma fonte"} · sem dados fabricados
                    </p>
                  </div>
                  <span className="rounded-full border border-red-400/20 bg-red-500/10 px-3 py-1 text-xs text-red-200">DADOS OBSERVADOS</span>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  <Metric icon={<Wallet size={18} />} label="Investimento Ads" value={formatCurrency(unifiedAdsMetrics.spendCents / 100)} />
                  <Metric icon={<CircleDollarSign size={18} />} label="Receita Ads" value={formatCurrency(unifiedAdsMetrics.revenueCents / 100)} />
                  <Metric icon={<TrendingUp size={18} />} label="ROAS Ads" value={unifiedAdsMetrics.roas === null ? "—" : unifiedAdsMetrics.roas.toFixed(2) + "x"} />
                  <Metric icon={<MousePointerClick size={18} />} label="CPC Ads" value={unifiedAdsMetrics.cpcCents === null ? "—" : formatCurrency(unifiedAdsMetrics.cpcCents / 100)} />
                  <Metric icon={<Target size={18} />} label="CPA Ads" value={unifiedAdsMetrics.cpaCents === null ? "—" : formatCurrency(unifiedAdsMetrics.cpaCents / 100)} />
                </div>
              </section>
            )}

            <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <Metric icon={<Wallet size={18} />} label="Investimento" value={formatCurrency(totals?.spend ?? 0)} />
              <Metric icon={<CircleDollarSign size={18} />} label="Receita líquida" value={formatCurrency(totals?.revenue ?? 0)} />
              <Metric icon={<TrendingUp size={18} />} label="ROAS" value={roas.toFixed(2) + "x"} />
              <Metric icon={<MousePointerClick size={18} />} label="CTR" value={ctr.toFixed(2) + "%"} />
              <Metric icon={<Target size={18} />} label="Conversões" value={String(totals?.conversions ?? 0)} />
            </section>
            <section className="ninja-panel mt-6 rounded-2xl p-5">
              <div className="flex items-center gap-3"><Target className="text-red-300" size={20} /><div><p className="text-xs tracking-[.16em] text-slate-500">DADOS OBSERVADOS</p><h2 className="text-lg font-semibold text-white">Campanhas do projeto</h2></div></div>
              <div className="mt-5 grid gap-2 sm:grid-cols-4">
                <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nome da campanha" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600 sm:col-span-2" />
                <select value={form.channel} onChange={(e) => setForm((f) => ({ ...f, channel: e.target.value }))} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"><option>Meta Ads</option><option>Google Ads</option><option>TikTok Ads</option><option>Orgânico</option></select>
                <input value={form.budget} onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))} placeholder="Orçamento diário (R$)" inputMode="decimal" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
              </div>
              <div className="mt-4 rounded-xl border border-red-400/20 bg-red-500/[.045] p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[.18em] text-red-300">PRÉ-QUALIFICAÇÃO · ANTES DA PUBLICAÇÃO</p>
                    <h3 className="mt-1 text-sm font-semibold text-white">Previsão interna de qualidade</h3>
                    <p className="mt-2 max-w-3xl text-xs leading-6 text-slate-400">Modelo interno da NINJA PROMAX: CTR 50% + relevância 25% + experiência da página 25%. Não é nota do Google/Meta/TikTok e não simula o leilão real.</p>
                  </div>
                  <span className="rounded-full border border-amber-400/20 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-amber-200">PREVISÃO INTERNA</span>
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <input value={form.audience} onChange={(e) => { setForm((f) => ({ ...f, audience: e.target.value })); setPrequalCheckedKey(null); }} placeholder="Objetivo / público escolhido" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
                  <input value={form.creativeText} onChange={(e) => { setForm((f) => ({ ...f, creativeText: e.target.value })); setPrequalCheckedKey(null); }} placeholder="Mensagem principal do anúncio/criativo" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
                  <input value={form.landingPageUrl} onChange={(e) => { setForm((f) => ({ ...f, landingPageUrl: e.target.value })); setPrequalCheckedKey(null); }} placeholder="URL pública da página de destino" type="url" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600 md:col-span-2" />
                </div>
                <button type="button" onClick={runPrequalification} disabled={prequalLoading || !["Meta Ads", "Google Ads", "TikTok Ads"].includes(form.channel)} className="mt-3 rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-100 disabled:opacity-50">{prequalLoading ? "Analisando..." : "Analisar pré-qualificação"}</button>
                {prequalPreview && <div className="mt-4 grid gap-3 lg:grid-cols-4">
                  <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[9px] tracking-wider text-slate-500">NOTA PREVISTA</p><p className="mt-1 text-2xl font-semibold text-white">{prequalPreview.score == null ? "Não calculável" : prequalPreview.score + "/100"}</p><p className="mt-1 text-[9px] text-slate-500">Confiança: {prequalPreview.confidence}</p></div>
                  {([["CTR", prequalPreview.ctr], ["RELEVÂNCIA", prequalPreview.relevance], ["PÁGINA", prequalPreview.landing]] as const).map(([label, item]) => <div key={label} className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[9px] tracking-wider text-slate-500">{label}</p><p className="mt-1 text-lg font-semibold text-white">{item.value == null ? "Sem dados" : item.value + (label === "CTR" && item.ctr != null ? " (" + (item.ctr * 100).toFixed(2) + "%)" : "")}</p><p className="mt-1 text-[9px] text-slate-500">{item.origin}</p><p className="mt-1 text-[9px] leading-4 text-slate-600">{item.detail}</p></div>)}
                </div>}
                {prequalPreview && <div className="mt-3 rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[9px] tracking-wider text-red-300">SUGESTÕES</p>{prequalPreview.suggestions.map((suggestion, index) => <p key={index} className="mt-1 text-xs leading-5 text-slate-400">• {suggestion}</p>)}<p className="mt-3 text-[9px] leading-4 text-slate-600">{prequalPreview.disclaimer}</p></div>}
              </div>

              {form.channel === "Google Ads" && (
                <div className="mt-4 space-y-4">
                  <div className="rounded-xl border border-red-400/20 bg-red-500/[.045] p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-semibold tracking-[.18em] text-red-300">GOOGLE DEMAND LAB · SEARCH</p>
                        <h3 className="mt-1 text-sm font-semibold text-white">Estrutura para capturar intenção real</h3>
                        <p className="mt-2 max-w-3xl text-xs leading-6 text-slate-400">Use termos que alguém pesquisaria para comprar, contratar ou resolver um problema agora. A plataforma não inventa volume: demanda, elegibilidade e créditos promocionais precisam ser confirmados na conta Google Ads.</p>
                      </div>
                      <span className="rounded-full border border-amber-400/20 bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-amber-200">SEM PROMESSA DE CRÉDITO</span>
                    </div>
                    <div className="mt-4 grid gap-2 sm:grid-cols-3">
                      <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[10px] tracking-wider text-red-300">01 · INTENÇÃO</p><p className="mt-1 text-xs leading-5 text-slate-400">Priorize “comprar”, “preço”, “orçamento”, “perto de mim” e termos específicos do problema.</p></div>
                      <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[10px] tracking-wider text-red-300">02 · COBERTURA</p><p className="mt-1 text-xs leading-5 text-slate-400">Combine termos de categoria, solução, marca e comparação sem misturar públicos incompatíveis.</p></div>
                      <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[10px] tracking-wider text-red-300">03 · CONTROLE</p><p className="mt-1 text-xs leading-5 text-slate-400">Revise termos de pesquisa, adicione negativas e só aumente orçamento com ROAS observado.</p></div>
                    </div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <input value={form.landingPageUrl} onChange={(e) => setForm((f) => ({ ...f, landingPageUrl: e.target.value }))} placeholder="URL final da página de conversão" type="url" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600 md:col-span-2" />
                    <textarea value={form.keywords} onChange={(e) => setForm((f) => ({ ...f, keywords: e.target.value }))} placeholder="Palavras-chave de intenção — uma por linha\nEx.: consultoria de tráfego pago\nEx.: contratar gestor de anúncios" rows={5} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
                    <textarea value={form.headlines} onChange={(e) => setForm((f) => ({ ...f, headlines: e.target.value }))} placeholder="Títulos RSA — idealmente 10 a 15, um por linha\nMáximo de 30 caracteres por título" rows={5} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
                    <textarea value={form.descriptions} onChange={(e) => setForm((f) => ({ ...f, descriptions: e.target.value }))} placeholder="Descrições RSA — idealmente 4, uma por linha\nMáximo de 90 caracteres por descrição" rows={5} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600 md:col-span-2" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[10px] tracking-wider text-slate-500">FONTE PRIORITÁRIA</p><p className="mt-1 text-xs text-slate-300">Planejador de palavras-chave do Google</p></div>
                    <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[10px] tracking-wider text-slate-500">LANCE INICIAL</p><p className="mt-1 text-xs text-slate-300">Conservador, com teto diário definido</p></div>
                    <div className="rounded-lg border border-white/10 bg-black/20 p-3"><p className="text-[10px] tracking-wider text-slate-500">VALIDAÇÃO</p><p className="mt-1 text-xs text-slate-300">Observado após sincronização real</p></div>
                  </div>
                </div>
              )}
              <button type="button" onClick={syncAds} className="ml-2 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-4 py-2 text-sm text-slate-300"><RefreshCw size={15} />Sincronizar Ads</button>
              <button type="button" onClick={submitCampaign} disabled={createCampaign.isPending || !form.name.trim() || (["Meta Ads", "Google Ads", "TikTok Ads"].includes(form.channel) && prequalCheckedKey !== JSON.stringify(form))} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-400 disabled:opacity-50"><Plus size={15} />{createCampaign.isPending ? "Publicando..." : "Publicar campanha"}</button>
              <div className="mt-5 space-y-2">
                {(campaigns.data ?? []).length === 0 ? <p className="rounded-xl border border-dashed border-white/15 px-4 py-6 text-center text-xs text-slate-500">Nenhuma campanha registrada. Crie a primeira acima.</p> : (campaigns.data ?? []).map((campaign) => (
                  <div key={campaign.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-4 py-3">
                    <div><p className="text-sm font-medium text-white">{campaign.name}</p><p className="mt-0.5 text-[11px] text-slate-500">{campaign.channel} • investido {formatCurrency(campaign.spend_cents / 100)} • {campaign.clicks} cliques • {campaign.conversions} conversões</p></div>
                    <button type="button" onClick={() => deleteCampaign.mutate(campaign.id)} aria-label={`Remover ${campaign.name}`} className="text-slate-500 transition hover:text-red-300"><Trash2 size={15} /></button>
                  </div>
                ))}
              </div>
              <section className="mt-6 rounded-xl border border-red-400/15 bg-red-500/[.03] p-4">
                <div className="flex items-center gap-2"><TrendingUp size={16} className="text-red-300" /><p className="text-sm font-medium text-white">Controle automático por campanha</p></div>
                <div className="mt-3 grid gap-2 sm:grid-cols-4">
                  <select value={guardrailCampaignId} onChange={(e) => setGuardrailCampaignId(e.target.value)} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white sm:col-span-2"><option value="">Selecione uma campanha</option>{(campaigns.data ?? []).map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}</select>
                  <input value={guardrailDailyLimit} onChange={(e) => setGuardrailDailyLimit(e.target.value)} placeholder="Teto diário (R$)" inputMode="decimal" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
                  <input value={guardrailMinRoas} onChange={(e) => setGuardrailMinRoas(e.target.value)} placeholder="ROAS mínimo" inputMode="decimal" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3"><label className="inline-flex items-center gap-2 text-xs text-slate-400"><input type="checkbox" checked={guardrailScale} onChange={(e) => setGuardrailScale(e.target.checked)} /> Escalar automaticamente quando o ROAS atingir o mínimo</label><button type="button" onClick={saveGuardrail} disabled={!guardrailCampaignId} className="rounded-lg bg-red-500 px-4 py-2 text-xs font-medium text-white disabled:opacity-50">Salvar controle</button></div>
              </section>
              <section className="mt-6 rounded-xl border border-red-400/15 bg-red-500/[.025] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[.18em] text-red-300">COMMAND CENTER · CONTROLE REAL</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Avalia teto diário/total, ROAS observado e regras de escala. Se uma regra disparar e a identidade externa estiver conectada, a ação é registrada e aplicada pelo provider.</p>
                  </div>
                  <span className="rounded-full border border-red-400/20 bg-red-500/10 px-2.5 py-1 text-[10px] text-red-200">OBSERVADO</span>
                </div>
                <div className="mt-3 grid gap-2">
                  {(campaigns.data ?? []).map((campaign) => (
                    <div key={"control-"+campaign.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-black/20 px-3 py-2">
                      <div><p className="text-xs font-medium text-white">{campaign.name}</p><p className="text-[10px] text-slate-600">{campaign.channel} · status local: {campaign.status}</p></div>
                      <button type="button" onClick={() => void runCampaignControl(campaign.id)} className="rounded-lg border border-red-400/25 px-3 py-2 text-[10px] text-red-100 hover:bg-red-500/10">Executar controle agora</button>
                    </div>
                  ))}
                  {(campaigns.data ?? []).length === 0 && <p className="text-xs text-slate-600">Nenhuma campanha disponível para avaliação.</p>}
                </div>
              </section>
              {syncFeedback && <p className="mt-3 text-xs text-slate-500">{syncFeedback}</p>}
              {feedback && <p className="mt-4 text-xs text-slate-400">{feedback}</p>}
            </section>
        </>

        <OrganicPublicationPanel {...(project.data?.projectId ? { projectId: project.data.projectId } : {})} />

        <p className="mt-6 text-center text-xs text-slate-600">Período selecionado: {period} • estado: dados observados ou aguardando fonte</p>
      </main>
    </AppShell>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return <article className="rounded-2xl border border-white/10 bg-black/30 p-5"><div className="text-red-300">{icon}</div><p className="mt-4 text-xs uppercase tracking-[.14em] text-slate-500">{label}</p><p className="ninja-metric-value mt-2 text-2xl font-semibold text-white">{value}</p></article>;
}

function SetupCard({ title, detail }: { title: string; detail: string }) {
  return <div className="ninja-panel rounded-xl p-4"><p className="font-medium text-white">{title}</p><p className="mt-2 text-sm leading-6 text-slate-400">{detail}</p></div>;
}

function formatCurrency(value: number) {
  return formatMoneyLocalized(value * 100);
}
