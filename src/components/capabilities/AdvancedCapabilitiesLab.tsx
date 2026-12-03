import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, Calculator, FlaskConical, RefreshCw, ShieldAlert, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatMoneyLocalized } from "@/i18n/runtime";
import { useCurrentProject } from "@/lib/ninja-data";
import { useTestPlans } from "@/lib/radar-data";
import {
  analyzeCreativeIntelligence,
  evaluateCampaignGuard,
  evaluateOfferLab,
  simulateProfitScenario,
  summarizeLearningLoop,
  summarizeSourceHealth,
  type SourceHealthItem,
} from "@/services/advanced-capabilities";

type TabId = "offer-lab" | "creative" | "profit" | "guard" | "health" | "learning";

const TABS: Array<{ id: TabId; label: string; icon: typeof FlaskConical }> = [
  { id: "offer-lab", label: "Offer Lab", icon: FlaskConical },
  { id: "creative", label: "Creative Intelligence", icon: Sparkles },
  { id: "profit", label: "Profit Simulator", icon: Calculator },
  { id: "guard", label: "Campaign Guard", icon: ShieldAlert },
  { id: "health", label: "Source Health", icon: Activity },
  { id: "learning", label: "Learning Loop", icon: RefreshCw },
];

const inputCls = "min-h-10 w-full rounded-lg border border-border bg-background/60 px-3 text-sm text-foreground";

export function AdvancedCapabilitiesLab() {
  const [tab, setTab] = useState<TabId>("offer-lab");
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const plans = useTestPlans(projectId);

  // Offer Lab state
  const [offerName, setOfferName] = useState("Guia Prático Low Ticket");
  const [offerPrice, setOfferPrice] = useState("47");
  const [guaranteeDays, setGuaranteeDays] = useState("7");
  const [offerFlags, setOfferFlags] = useState({ clearPromise: true, uniqueMechanism: true, deliverableDefined: true, realProofAvailable: false });
  const offerResult = useMemo(() => evaluateOfferLab({
    productName: offerName,
    priceCents: Math.round((Number(offerPrice) || 0) * 100),
    guaranteeDays: Number(guaranteeDays) || 0,
    ...offerFlags,
  }), [offerName, offerPrice, guaranteeDays, offerFlags]);

  // Creative Intelligence state
  const [ctr, setCtr] = useState("1.4");
  const [freq, setFreq] = useState("2.2");
  const [days, setDays] = useState("7");
  const [convs, setConvs] = useState("2");
  const creativeResult = useMemo(() => analyzeCreativeIntelligence({
    ctrPercent: Number(ctr) || 0,
    frequency: Number(freq) || 0,
    daysRunning: Number(days) || 0,
    conversions: Number(convs) || 0,
  }), [ctr, freq, days, convs]);

  // Profit Simulator state
  const [simPrice, setSimPrice] = useState("67");
  const [simUnits, setSimUnits] = useState("30");
  const [simFee, setSimFee] = useState("6.5");
  const [simUnitCost, setSimUnitCost] = useState("0");
  const [simAdSpend, setSimAdSpend] = useState("800");
  const [simFixed, setSimFixed] = useState("200");
  const profitResult = useMemo(() => simulateProfitScenario({
    priceCents: Math.round(Number(simPrice) * 100),
    units: Number(simUnits),
    gatewayFeePercent: Number(simFee),
    unitCostCents: Math.round(Number(simUnitCost) * 100),
    adSpendCents: Math.round(Number(simAdSpend) * 100),
    fixedCostsCents: Math.round(Number(simFixed) * 100),
  }), [simPrice, simUnits, simFee, simUnitCost, simAdSpend, simFixed]);

  // Campaign Guard state
  const [dailySpend, setDailySpend] = useState("85");
  const [dailyCap, setDailyCap] = useState("100");
  const [curRoas, setCurRoas] = useState("1.4");
  const [minRoas, setMinRoas] = useState("1.5");
  const [curCpa, setCurCpa] = useState("38");
  const [maxCpa, setMaxCpa] = useState("45");
  const guardResult = useMemo(() => evaluateCampaignGuard({
    dailySpendCents: Math.round((Number(dailySpend) || 0) * 100),
    dailyCapCents: Math.round((Number(dailyCap) || 0) * 100),
    currentRoas: curRoas.trim() === "" ? null : Number(curRoas),
    minRoas: Number(minRoas) || 0,
    currentCpaCents: curCpa.trim() === "" ? null : Math.round(Number(curCpa) * 100),
    maxCpaCents: Math.round((Number(maxCpa) || 0) * 100),
  }), [dailySpend, dailyCap, curRoas, minRoas, curCpa, maxCpa]);

  // Source Health live check
  const [sources, setSources] = useState<SourceHealthItem[]>([
    { id: "google_ads", name: "Google Ads", status: "waiting", detail: "Aguardando verificação da conta." },
    { id: "meta_ads", name: "Meta Ads", status: "waiting", detail: "Aguardando verificação da conta." },
    { id: "exa_ai", name: "Exa AI", status: "waiting", detail: "Verifique a chave EXA_API_KEY em Integrações." },
  ]);
  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (!token) return;
        const res = await fetch(`/api/integrations/connections?projectId=${encodeURIComponent(projectId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const json = await res.json() as { connections?: Array<{ provider: string; status?: string; account_name?: string | null }> };
        const list = json.connections ?? [];
        const mapOne = (id: string, name: string): SourceHealthItem => {
          const found = list.find((c) => c.provider === id);
          if (found?.status === "connected") return { id, name, status: "connected", detail: `Conectado (${found.account_name ?? "conta ativa"}).` };
          if (found?.status === "error") return { id, name, status: "error", detail: "Erro reportado na última verificação." };
          return { id, name, status: "waiting", detail: "Aguardando conexão oficial." };
        };
        setSources([mapOne("google_ads", "Google Ads"), mapOne("meta_ads", "Meta Ads"), mapOne("google_search_console", "Google Search Console")]);
      } catch { /* keep explicit waiting state */ }
    })();
    return () => { cancelled = true; };
  }, [projectId]);
  const healthSummary = useMemo(() => summarizeSourceHealth(sources), [sources]);

  // Learning Loop over real test plans
  const learningSummary = useMemo(() => summarizeLearningLoop(
    (plans.data ?? []).map((p) => ({
      id: p.id,
      hypothesis: p.hypothesis,
      outcome: p.outcome === "acertou" || p.outcome === "errou" || p.outcome === "inconclusivo" ? p.outcome : null,
      learning: p.learning ?? null,
    })),
  ), [plans.data]);

  return (
    <section aria-label="Suíte operacional de capacidades avançadas" className="rounded-2xl border border-border bg-card p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] tracking-[.18em] text-primary">BLOCO 7 · SUÍTE OPERACIONAL</p>
          <h2 className="mt-1 text-lg font-semibold text-foreground">6 capacidades avançadas interativas</h2>
          <p className="mt-1 text-xs text-muted-foreground">Simulações marcadas como ESTIMADO e leituras reais do projeto separadas com transparência. Nenhuma ação gasta dinheiro sozinha.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Capacidades avançadas">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs transition ${tab === id ? "border-primary/60 bg-primary/15 text-foreground font-medium" : "border-border text-muted-foreground hover:text-foreground"}`}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {tab === "offer-lab" && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <label className="block text-xs text-muted-foreground">Nome da oferta<input value={offerName} onChange={(e) => setOfferName(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs text-muted-foreground">Preço (R$)<input type="number" min={0} value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} className={`${inputCls} mt-1`} /></label>
              <label className="block text-xs text-muted-foreground">Garantia (dias)<input type="number" min={0} value={guaranteeDays} onChange={(e) => setGuaranteeDays(e.target.value)} className={`${inputCls} mt-1`} /></label>
            </div>
            {([
              ["clearPromise", "Promessa objetiva sem exagero"],
              ["uniqueMechanism", "Mecanismo de entrega claro"],
              ["deliverableDefined", "Entregável concreto especificado"],
              ["realProofAvailable", "Demonstração real disponível"],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-xs text-foreground">
                <input type="checkbox" checked={offerFlags[key]} onChange={(e) => setOfferFlags((f) => ({ ...f, [key]: e.target.checked }))} />
                {label}
              </label>
            ))}
          </div>
          <div className="rounded-xl border border-border bg-background/40 p-4 space-y-2">
            <p className="font-mono text-[10px] text-muted-foreground">OFFER LAB · {offerResult.badge}</p>
            <p className="text-2xl font-semibold text-foreground">{offerResult.score}/100 · {offerResult.verdict}</p>
            {offerResult.gaps.length > 0 && <ul className="space-y-1 text-xs text-amber-300">{offerResult.gaps.map((g) => <li key={g}>• {g}</li>)}</ul>}
            {offerResult.strengths.length > 0 && <ul className="space-y-1 text-xs text-emerald-300">{offerResult.strengths.map((s) => <li key={s}>✓ {s}</li>)}</ul>}
          </div>
        </div>
      )}

      {tab === "creative" && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-muted-foreground">CTR (%)<input type="number" step="0.1" min={0} value={ctr} onChange={(e) => setCtr(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">Frequência<input type="number" step="0.1" min={0} value={freq} onChange={(e) => setFreq(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">Dias no ar<input type="number" min={0} value={days} onChange={(e) => setDays(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">Conversões<input type="number" min={0} value={convs} onChange={(e) => setConvs(e.target.value)} className={`${inputCls} mt-1`} /></label>
          </div>
          <div className="rounded-xl border border-border bg-background/40 p-4 space-y-2">
            <p className="font-mono text-[10px] text-muted-foreground">CREATIVE INTELLIGENCE · {creativeResult.badge}</p>
            <p className="text-xl font-semibold text-foreground">{creativeResult.fatigueLevel}</p>
            <ul className="space-y-1 text-xs text-muted-foreground">{creativeResult.reasons.map((r) => <li key={r}>• {r}</li>)}</ul>
            <p className="pt-2 text-xs font-medium text-foreground">Próximas variações sugeridas:</p>
            <ul className="space-y-1 text-xs text-muted-foreground">{creativeResult.nextAngles.map((a) => <li key={a}>→ {a}</li>)}</ul>
          </div>
        </div>
      )}

      {tab === "profit" && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-muted-foreground">Preço (R$)<input type="number" min={0} value={simPrice} onChange={(e) => setSimPrice(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">Vendas simuladas<input type="number" min={0} value={simUnits} onChange={(e) => setSimUnits(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">Taxa gateway (%)<input type="number" min={0} max={100} step="0.1" value={simFee} onChange={(e) => setSimFee(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">Custo unitário (R$)<input type="number" min={0} value={simUnitCost} onChange={(e) => setSimUnitCost(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">Gasto em mídia (R$)<input type="number" min={0} value={simAdSpend} onChange={(e) => setSimAdSpend(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">Custos fixos (R$)<input type="number" min={0} value={simFixed} onChange={(e) => setSimFixed(e.target.value)} className={`${inputCls} mt-1`} /></label>
          </div>
          <div className="rounded-xl border border-border bg-background/40 p-4 space-y-2">
            <p className="font-mono text-[10px] text-muted-foreground">PROFIT SIMULATOR · {profitResult.badge} (NÃO É VENDA REAL)</p>
            {profitResult.error ? <p className="text-xs text-destructive">{profitResult.error}</p> : (
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div><dt className="text-muted-foreground">Receita bruta</dt><dd className="font-mono text-base text-foreground">{formatMoneyLocalized(profitResult.grossRevenueCents)}</dd></div>
                <div><dt className="text-muted-foreground">Lucro líquido</dt><dd className={`font-mono text-base ${profitResult.netProfitCents >= 0 ? "text-emerald-300" : "text-destructive"}`}>{formatMoneyLocalized(profitResult.netProfitCents)}</dd></div>
                <div><dt className="text-muted-foreground">ROAS de equilíbrio</dt><dd className="font-mono text-foreground">{profitResult.breakEvenRoas == null ? "—" : `${profitResult.breakEvenRoas}x`}</dd></div>
                <div><dt className="text-muted-foreground">CPA máximo</dt><dd className="font-mono text-foreground">{profitResult.maxCpaCents == null ? "—" : formatMoneyLocalized(profitResult.maxCpaCents)}</dd></div>
              </dl>
            )}
          </div>
        </div>
      )}

      {tab === "guard" && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs text-muted-foreground">Gasto diário (R$)<input type="number" min={0} value={dailySpend} onChange={(e) => setDailySpend(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">Teto diário (R$)<input type="number" min={0} value={dailyCap} onChange={(e) => setDailyCap(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">ROAS atual<input type="number" step="0.1" min={0} value={curRoas} onChange={(e) => setCurRoas(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">ROAS mínimo<input type="number" step="0.1" min={0} value={minRoas} onChange={(e) => setMinRoas(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">CPA atual (R$)<input type="number" min={0} value={curCpa} onChange={(e) => setCurCpa(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <label className="block text-xs text-muted-foreground">CPA máximo (R$)<input type="number" min={0} value={maxCpa} onChange={(e) => setMaxCpa(e.target.value)} className={`${inputCls} mt-1`} /></label>
          </div>
          <div className="rounded-xl border border-border bg-background/40 p-4 space-y-2">
            <p className="font-mono text-[10px] text-muted-foreground">CAMPAIGN GUARD · SIMULAÇÃO DE TRAVA</p>
            <p className="text-xl font-semibold text-foreground">{guardResult.decision}</p>
            <ul className="space-y-1 text-xs text-muted-foreground">{guardResult.triggers.map((t) => <li key={t}>• {t}</li>)}</ul>
            <Link to="/media-amplifier" className="inline-block pt-2 text-xs text-primary underline">Abrir tetos salvos em Orçamento e teto</Link>
          </div>
        </div>
      )}

      {tab === "health" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/40 p-4">
            <div>
              <p className="font-mono text-[10px] text-muted-foreground">SOURCE HEALTH · STATUS REAL</p>
              <p className="text-lg font-semibold text-foreground">{healthSummary.overall}</p>
            </div>
            <p className="text-xs text-muted-foreground">Conectadas: {healthSummary.connected} · Aguardando: {healthSummary.waiting} · Com erro: {healthSummary.error}</p>
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            {sources.map((s) => (
              <div key={s.id} className="rounded-xl border border-border bg-background/30 p-3 text-xs">
                <p className="font-semibold text-foreground">{s.name}</p>
                <p className="mt-1 text-muted-foreground">{s.detail}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <Link to="/integrations" className="text-primary underline">Gerenciar fontes em Integrações</Link>
            <Link to="/diagnostico" className="text-primary underline">Abrir Diagnóstico completo</Link>
          </div>
        </div>
      )}

      {tab === "learning" && (
        <div className="rounded-xl border border-border bg-background/40 p-4 space-y-3">
          <p className="font-mono text-[10px] text-muted-foreground">LEARNING LOOP · {learningSummary.badge} (SEUS TESTES DO LABORATÓRIO)</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div><p className="text-muted-foreground">Testes</p><p className="font-mono text-lg text-foreground">{learningSummary.total}</p></div>
            <div><p className="text-muted-foreground">Com lição</p><p className="font-mono text-lg text-foreground">{learningSummary.documented}</p></div>
            <div><p className="text-muted-foreground">Acertos / Erros</p><p className="font-mono text-lg text-foreground">{learningSummary.wins} / {learningSummary.losses}</p></div>
            <div><p className="text-muted-foreground">Taxa de acerto</p><p className="font-mono text-lg text-foreground">{learningSummary.hitRatePercent == null ? "sem amostra" : `${learningSummary.hitRatePercent}%`}</p></div>
          </div>
          <p className="text-xs text-foreground">{learningSummary.nextRecommendation}</p>
          <Link to="/laboratorio" className="inline-block text-xs text-primary underline">Abrir Laboratório de testes</Link>
        </div>
      )}
    </section>
  );
}