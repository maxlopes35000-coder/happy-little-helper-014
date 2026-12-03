import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Brain, LayoutTemplate, Loader2, Sparkles, Wand2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { CreativeFormatsPanel } from "@/components/creator/CreativeFormatsPanel";
import { CreativePromptPanel } from "@/components/creator/CreativePromptPanel";
import { SalesPageArchitectPanel } from "@/components/creator/SalesPageArchitectPanel";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentProject } from "@/lib/ninja-data";
import { CREATIVE_FORMATS_20, type CreativeFormat, type FunnelStage, type ProductKind } from "@/services/creative-formats-20";
import {
  analyzeOfferEngineering,
  buildUnifiedProductContext,
  evaluateOfferAndCreativeReadiness,
  formatMoney,
  recommendCreativeFormats,
  summarizeCreativePerformance,
  type PerformanceRecord,
} from "@/services/creative-offer-engine";

const TITLE = "Inteligência Criativa, Ofertas & Páginas — NINJA PROMAX";
const DESCRIPTION = "Motor central compartilhado: contexto de produto, 43 formatos de criativos (20 validados + 23 estratégicos), gerador de prompts de imagem, engenharia de ofertas e arquitetura inteligente de páginas de vendas.";

export const Route = createFileRoute("/inteligencia-criativa")({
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
  component: CreativeIntelligencePage,
});

type TabId = "contexto" | "formatos" | "prompts" | "paginas";

const PRODUCT_KINDS: { value: ProductKind; label: string }[] = [
  { value: "pdf", label: "PDF" },
  { value: "ebook", label: "E-book" },
  { value: "guia_digital", label: "Guia digital" },
  { value: "pack_templates", label: "Pack de templates" },
  { value: "planilha", label: "Planilha" },
  { value: "curso", label: "Curso" },
  { value: "mentoria", label: "Mentoria" },
  { value: "comunidade", label: "Comunidade" },
  { value: "software", label: "Software" },
  { value: "assinatura", label: "Assinatura" },
  { value: "servico", label: "Serviço" },
  { value: "produto_fisico", label: "Produto físico" },
  { value: "kit", label: "Kit / Combo" },
  { value: "afiliado", label: "Produto de afiliado" },
];

const inp = "h-10 w-full rounded-xl border border-white/10 bg-[#050508] px-3 text-sm text-white placeholder:text-slate-500";

function CreativeIntelligencePage() {
  const { data: project, isLoading: projLoading } = useCurrentProject();
  const projectId = project?.projectId ?? null;

  const [tab, setTab] = useState<TabId>("contexto");
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [funnelStage, setFunnelStage] = useState<FunnelStage>("TOPO");
  const [selectedFormat, setSelectedFormat] = useState<CreativeFormat>(CREATIVE_FORMATS_20[1]!);

  // Campos editáveis de contexto complementar (nunca inventados pelo sistema)
  const [customName, setCustomName] = useState("");
  const [niche, setNiche] = useState("");
  const [kind, setKind] = useState<ProductKind>("pack_templates");
  const [audience, setAudience] = useState("");
  const [painsText, setPainsText] = useState("");
  const [objectionsText, setObjectionsText] = useState("");
  const [mainBenefit, setMainBenefit] = useState("");
  const [deliverablesText, setDeliverablesText] = useState("");
  const [bonusesText, setBonusesText] = useState("");
  const [priceReais, setPriceReais] = useState("");
  const [guaranteeDays, setGuaranteeDays] = useState("");
  const [checkoutUrl, setCheckoutUrl] = useState("");

  const dataQuery = useQuery({
    queryKey: ["creative-intelligence-data", projectId],
    enabled: Boolean(projectId),
    queryFn: async () => {
      const [products, campaigns] = await Promise.all([
        supabase
          .from("products")
          .select("id, name, description, price_cents, cost_cents, currency, type, status")
          .eq("project_id", projectId!)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("campaigns")
          .select("id, name, channel, impressions, clicks, conversions, spend_cents, data_kind, created_at")
          .eq("project_id", projectId!)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);
      if (products.error || campaigns.error) throw products.error ?? campaigns.error;
      return { products: products.data ?? [], campaigns: campaigns.data ?? [] };
    },
  });

  const activeProduct = useMemo(
    () => dataQuery.data?.products.find((p) => p.id === selectedProductId) ?? null,
    [dataQuery.data?.products, selectedProductId],
  );

  const ctx = useMemo(() => {
    const parsedPrice = priceReais.trim() ? Math.round(Number(priceReais.replace(",", ".")) * 100) : null;
    const effectivePrice = parsedPrice && parsedPrice > 0 ? parsedPrice : activeProduct?.price_cents ?? null;
    const lines = (t: string) => t.split(/\n|;/).map((x) => x.trim()).filter(Boolean);

    return buildUnifiedProductContext({
      id: activeProduct?.id ?? "rascunho-local",
      name: customName.trim() || activeProduct?.name || "",
      niche: niche.trim(),
      productKind: kind,
      currency: activeProduct?.currency ?? "BRL",
      description: activeProduct?.description ?? "",
      sourceLabel: activeProduct ? "Produto real do projeto + complemento manual" : "Contexto manual em montagem",
      seal: activeProduct ? "OBSERVADO" : customName.trim() ? "ESTIMADO" : "SEM DADOS",
      audience: {
        primaryAudience: audience,
        pains: lines(painsText),
        objections: lines(objectionsText),
      },
      offer: {
        mainBenefit,
        solutionPresented: activeProduct?.description ?? "",
        deliverables: lines(deliverablesText),
        realBonuses: lines(bonusesText),
        priceCents: effectivePrice,
        costCents: activeProduct?.cost_cents ?? null,
        guaranteeDays: guaranteeDays.trim() ? Math.max(0, Math.floor(Number(guaranteeDays))) : null,
        checkoutUrl: checkoutUrl.trim() || null,
      },
    });
  }, [activeProduct, customName, niche, kind, audience, painsText, objectionsText, mainBenefit, deliverablesText, bonusesText, priceReais, guaranteeDays, checkoutUrl]);

  const recommendations = useMemo(
    () => recommendCreativeFormats(ctx, { funnelStage, limit: 5 }),
    [ctx, funnelStage],
  );
  const offerEng = useMemo(() => analyzeOfferEngineering(ctx), [ctx]);
  const readiness = useMemo(
    () => evaluateOfferAndCreativeReadiness(ctx, { selectedFormat, hasPageBlueprint: true, hasCheckoutConnected: Boolean(ctx.offer.checkoutUrl) }),
    [ctx, selectedFormat],
  );

  const perfSummary = useMemo(() => {
    const observed: PerformanceRecord[] = (dataQuery.data?.campaigns ?? [])
      .filter((c) => c.data_kind === "OBSERVED")
      .map((c) => ({
        id: c.id,
        creativeName: c.name,
        formatId: null,
        version: "v1",
        platform: c.channel || "Canal conectado",
        accountId: projectId ?? "projeto",
        windowLabel: "Histórico salvo",
        currency: "BRL",
        audience: "Público da campanha",
        attributionMethod: "Plataforma de anúncios",
        source: "Tabela campaigns (OBSERVADO)",
        collectedAt: c.created_at,
        seal: "OBSERVADO",
        impressions: c.impressions ?? 0,
        reach: c.impressions ?? 0,
        clicks: c.clicks ?? 0,
        conversions: c.conversions ?? 0,
        spendCents: c.spend_cents ?? 0,
        revenueCents: 0,
        refunds: 0,
      }));
    return summarizeCreativePerformance(observed);
  }, [dataQuery.data?.campaigns, projectId]);

  const tabs: { id: TabId; label: string; icon: typeof Brain }[] = [
    { id: "contexto", label: "Contexto & Oferta", icon: Brain },
    { id: "formatos", label: "43 Formatos", icon: Sparkles },
    { id: "prompts", label: "Prompts de Imagem", icon: Wand2 },
    { id: "paginas", label: "Geradora de Páginas", icon: LayoutTemplate },
  ];

  return (
    <AppShell>
      <main className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="NINJA CREATIVE & OFFER INTELLIGENCE ENGINE"
          title="Inteligência Criativa, Ofertas & Páginas"
          description="Cérebro compartilhado entre Fábrica, Biblioteca, Criativos, Páginas e PROMAX: compreende o produto real, recomenda formatos explicáveis, gera prompts completos e estrutura a página certa para o seu ticket."
        />

        {projLoading ? (
          <p className="flex items-center gap-2 text-sm text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Carregando projeto…</p>
        ) : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
            Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link>
          </p>
        ) : (
          <>
            {/* Barra de seleção do produto real + etapa do funil */}
            <section className="grid gap-3 rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-1 text-xs text-slate-400">
                <span>Produto real do projeto</span>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className={inp}
                >
                  <option value="">Contexto livre (preencher abaixo)</option>
                  {(dataQuery.data?.products ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.price_cents ? `· ${formatMoney(p.price_cents, p.currency)}` : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs text-slate-400">
                <span>Tipo de produto</span>
                <select value={kind} onChange={(e) => setKind(e.target.value as ProductKind)} className={inp}>
                  {PRODUCT_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                </select>
              </label>

              <label className="space-y-1 text-xs text-slate-400">
                <span>Etapa do funil (para recomendação)</span>
                <select value={funnelStage} onChange={(e) => setFunnelStage(e.target.value as FunnelStage)} className={inp}>
                  <option value="TOPO">TOPO — Descoberta</option>
                  <option value="MEIO">MEIO — Consideração</option>
                  <option value="FUNDO">FUNDO — Conversão / Remarketing</option>
                </select>
              </label>

              <div className="flex flex-col justify-end rounded-xl border border-white/10 bg-[#050508] px-3 py-2 text-xs">
                <span className="text-slate-400">Origem do contexto</span>
                <span className="font-semibold text-white">{ctx.seal} · {ctx.missingFields.length} lacuna(s)</span>
              </div>
            </section>

            {/* Navegação de abas */}
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Módulos da Inteligência Criativa">
              {tabs.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition ${
                      tab === t.id
                        ? "border-white/35 bg-white/15 text-white"
                        : "border-white/10 bg-[#0D0E12] text-slate-400 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {t.label}
                  </button>
                );
              })}
            </div>

            {tab === "contexto" ? (
              <div className="space-y-5">
                {/* Editor de contexto central */}
                <section className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
                  <h2 className="text-sm font-semibold text-white">Contexto central do produto (compartilhado entre os módulos)</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Preencha apenas dados reais. Campos vazios ficam marcados como lacuna ou placeholder — nunca são inventados.
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="space-y-1 text-xs text-slate-400">
                      <span>Nome do produto</span>
                      <input value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder={activeProduct?.name || "Ex.: Pack de Planilhas Financeiras"} className={inp} />
                    </label>
                    <label className="space-y-1 text-xs text-slate-400">
                      <span>Nicho</span>
                      <input value={niche} onChange={(e) => setNiche(e.target.value)} placeholder="Ex.: Organização pessoal, Educação, Design" className={inp} />
                    </label>
                    <label className="space-y-1 text-xs text-slate-400">
                      <span>Público principal</span>
                      <input value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Ex.: Autônomos que precisam controlar gastos" className={inp} />
                    </label>
                    <label className="space-y-1 text-xs text-slate-400">
                      <span>Benefício principal (promessa clara)</span>
                      <input value={mainBenefit} onChange={(e) => setMainBenefit(e.target.value)} placeholder="Ex.: Organizar despesas em 15 minutos por semana" className={inp} />
                    </label>
                    <label className="space-y-1 text-xs text-slate-400">
                      <span>Preço de venda (R$)</span>
                      <input value={priceReais} onChange={(e) => setPriceReais(e.target.value)} placeholder={activeProduct?.price_cents ? String(activeProduct.price_cents / 100) : "Ex.: 37,00"} className={inp} />
                    </label>
                    <label className="space-y-1 text-xs text-slate-400">
                      <span>Garantia real (dias)</span>
                      <input value={guaranteeDays} onChange={(e) => setGuaranteeDays(e.target.value)} placeholder="Ex.: 7" className={inp} />
                    </label>
                    <label className="space-y-1 text-xs text-slate-400 sm:col-span-2 lg:col-span-3">
                      <span>Link HTTPS do checkout (opcional)</span>
                      <input value={checkoutUrl} onChange={(e) => setCheckoutUrl(e.target.value)} placeholder="https://..." className={inp} />
                    </label>
                    <label className="space-y-1 text-xs text-slate-400">
                      <span>Dores reais (uma por linha)</span>
                      <textarea rows={3} value={painsText} onChange={(e) => setPainsText(e.target.value)} placeholder="Perde horas montando do zero&#10;Não sabe para onde vai o dinheiro" className="w-full rounded-xl border border-white/10 bg-[#050508] p-2.5 text-xs text-white placeholder:text-slate-500" />
                    </label>
                    <label className="space-y-1 text-xs text-slate-400">
                      <span>Entregáveis reais (um por linha)</span>
                      <textarea rows={3} value={deliverablesText} onChange={(e) => setDeliverablesText(e.target.value)} placeholder="Planilha mensal pronta&#10;Guia rápido em PDF" className="w-full rounded-xl border border-white/10 bg-[#050508] p-2.5 text-xs text-white placeholder:text-slate-500" />
                    </label>
                    <label className="space-y-1 text-xs text-slate-400">
                      <span>Objeções e bônus reais (uma por linha)</span>
                      <textarea rows={3} value={objectionsText} onChange={(e) => setObjectionsText(e.target.value)} placeholder="Preciso saber Excel avançado?&#10;Funciona no celular?" className="w-full rounded-xl border border-white/10 bg-[#050508] p-2.5 text-xs text-white placeholder:text-slate-500" />
                    </label>
                    <label className="space-y-1 text-xs text-slate-400 sm:col-span-2 lg:col-span-3">
                      <span>Bônus reais (se existirem — um por linha)</span>
                      <input value={bonusesText} onChange={(e) => setBonusesText(e.target.value)} placeholder="Deixe vazio se não houver bônus real" className={inp} />
                    </label>
                  </div>
                </section>

                {/* Engenharia de Oferta + Aprendizado Real */}
                <div className="grid gap-4 lg:grid-cols-2">
                  <section className="space-y-3 rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">Engenharia de Ofertas &amp; Viabilidade</h3>
                      <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] text-slate-300">
                        {offerEng.marginSummary.seal}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">{offerEng.commercialRationale}</p>
                    <div className="rounded-xl border border-white/10 bg-[#050508] p-3 text-xs text-slate-200">
                      <p>
                        <strong>Margem estimada:</strong>{" "}
                        {offerEng.marginSummary.marginCents !== null
                          ? `${formatMoney(offerEng.marginSummary.marginCents, ctx.currency)} (${offerEng.marginSummary.marginPct ?? 0}%)`
                          : "SEM DADOS — informe preço"}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">{offerEng.marginSummary.sourceNote}</p>
                    </div>
                    {offerEng.warnings.map((w) => (
                      <p key={w} className="text-xs text-amber-300">• {w}</p>
                    ))}
                  </section>

                  <section className="space-y-3 rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white">Aprendizado com resultados reais</h3>
                      <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] text-slate-300">
                        {perfSummary.seal}
                      </span>
                    </div>
                    {perfSummary.totalRecords === 0 ? (
                      <p className="text-xs text-slate-400">{perfSummary.warnings[0]}</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs text-slate-200">
                        {perfSummary.topObservedCreatives.map((c) => (
                          <li key={c.creativeName} className="rounded-lg border border-white/10 bg-[#050508] p-2.5">
                            <strong className="text-white">{c.creativeName}</strong> — CTR: {c.ctrPct ?? "—"}% · Conversões: {c.conversions}
                            <div className="text-[10px] text-slate-400">{c.note}</div>
                          </li>
                        ))}
                      </ul>
                    )}
                    {perfSummary.fatigueSignals.map((s) => (
                      <p key={s} className="text-xs text-amber-300">{s}</p>
                    ))}
                  </section>
                </div>

                {/* Avaliação explicável em 12 dimensões */}
                <section className="rounded-2xl border border-white/10 bg-[#0D0E12] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-white">{readiness.headline}</h3>
                      <p className="mt-0.5 text-xs text-slate-400">{readiness.summaryNote}</p>
                    </div>
                    <span className="rounded-full border border-white/15 px-3 py-1 text-[11px] text-slate-300">
                      12 dimensões auditáveis
                    </span>
                  </div>
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {readiness.dimensions.map((d) => (
                      <article key={d.id} className="rounded-xl border border-white/10 bg-[#050508] p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-white">{d.label}</strong>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] uppercase ${
                              d.status === "forte"
                                ? "bg-emerald-500/15 text-emerald-200"
                                : d.status === "parcial"
                                  ? "bg-amber-500/15 text-amber-200"
                                  : "bg-white/10 text-slate-300"
                            }`}
                          >
                            {d.status}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-300">{d.justification}</p>
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          <strong className="text-slate-300">Próxima ação:</strong> {d.nextAction}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>
              </div>
            ) : tab === "formatos" ? (
              <CreativeFormatsPanel
                recommendations={recommendations}
                selectedFormatId={selectedFormat.id}
                onSelectFormat={(f) => setSelectedFormat(f)}
                onGeneratePrompt={(f) => {
                  setSelectedFormat(f);
                  setTab("prompts");
                }}
              />
            ) : tab === "prompts" ? (
              <CreativePromptPanel
                projectId={projectId}
                ctx={ctx}
                selectedFormat={selectedFormat}
                onSelectFormat={(f) => setSelectedFormat(f)}
              />
            ) : (
              <SalesPageArchitectPanel
                projectId={projectId}
                productId={activeProduct?.id ?? null}
                ctx={ctx}
              />
            )}
          </>
        )}
      </main>
    </AppShell>
  );
}