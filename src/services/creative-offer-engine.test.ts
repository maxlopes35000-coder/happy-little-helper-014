import { describe, expect, it } from "vitest";
import { CREATIVE_FORMATS_20, filterCreativeFormats } from "./creative-formats-20";
import {
  analyzeOfferEngineering,
  buildUnifiedProductContext,
  classifyAdIntoCreativeFormat,
  evaluateOfferAndCreativeReadiness,
  generateCreativePromptPackage,
  recommendCreativeFormats,
  summarizeCreativePerformance,
} from "./creative-offer-engine";
import { analyzeObservedAd } from "./ad-library-reference";

describe("Biblioteca dos 20 Formatos de Criativos", () => {
  it("possui exatamente os 20 formatos validados numerados de 1 a 20", () => {
    expect(CREATIVE_FORMATS_20).toHaveLength(20);
    expect(CREATIVE_FORMATS_20.map((f) => f.number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it("filtra corretamente por etapa do funil e busca textual", () => {
    const fundo = filterCreativeFormats({ stage: "FUNDO" });
    expect(fundo.length).toBeGreaterThan(0);
    expect(fundo.every((f) => f.funnelStages.includes("FUNDO"))).toBe(true);
    expect(fundo.some((f) => f.id === "banner-de-oferta")).toBe(true);

    const unboxing = filterCreativeFormats({ query: "unboxing" });
    expect(unboxing).toHaveLength(1);
    expect(unboxing[0]?.id).toBe("o-que-voce-recebe-unboxing");
  });
});

describe("NINJA CREATIVE & OFFER INTELLIGENCE ENGINE", () => {
  it("marca produto sem dados suficientes como AVALIAÇÃO INCONCLUSIVA", () => {
    const ctx = buildUnifiedProductContext({});
    const evalRes = evaluateOfferAndCreativeReadiness(ctx);
    expect(evalRes.inconclusive).toBe(true);
    expect(evalRes.headline).toContain("AVALIAÇÃO INCONCLUSIVA");
    expect(evalRes.dimensions).toHaveLength(12);
    expect(ctx.missingFields.length).toBeGreaterThan(5);
  });

  it("nunca recomenda Depoimento ou Endosso sem evidência/autoridade real e explica cada escolha", () => {
    const ctx = buildUnifiedProductContext({
      name: "Pack de Planilhas Financeiras",
      niche: "Organização pessoal",
      productKind: "planilha",
      audience: {
        primaryAudience: "Autônomos que precisam organizar despesas",
        pains: ["Perde horas somando gastos manualmente"],
        objections: ["Preciso saber Excel avançado?"],
      },
      offer: {
        mainBenefit: "Controlar despesas em 15 minutos por semana",
        deliverables: ["Planilha mensal", "Painel anual", "Guia rápido em PDF"],
        differentials: ["Pronto para preencher sem fórmulas manuais"],
        priceCents: 3700,
      },
    });

    const recs = recommendCreativeFormats(ctx, { funnelStage: "MEIO", limit: 5 });
    expect(recs.length).toBeGreaterThanOrEqual(3);
    expect(recs.length).toBeLessThanOrEqual(5);
    expect(recs.some((r) => r.format.id === "depoimento-em-destaque")).toBe(false);
    expect(recs.some((r) => r.format.id === "endosso-de-autoridade")).toBe(false);
    expect(recs.every((r) => r.justification.length > 10)).toBe(true);
  });

  it("libera Depoimento quando há prova social real e autorizada", () => {
    const ctx = buildUnifiedProductContext({
      name: "Guia de Organização",
      niche: "Produtividade",
      productKind: "guia_digital",
      audience: { primaryAudience: "Estudantes", pains: ["Falta de rotina"] },
      offer: { mainBenefit: "Montar rotina semanal em 10 min", deliverables: ["Guia PDF"], priceCents: 2900 },
      evidences: [
        {
          id: "ev-1",
          kind: "depoimento",
          summary: "Consegui organizar minha semana já no primeiro domingo.",
          source: "WhatsApp autorizado",
          collectedAt: "2026-11-10",
          authorized: true,
          seal: "OBSERVADO",
        },
      ],
    });
    const recs = recommendCreativeFormats(ctx, { funnelStage: "FUNDO", limit: 5 });
    expect(recs.some((r) => r.format.id === "depoimento-em-destaque")).toBe(true);
  });

  it("gera pacote completo de prompt (21 itens + A–K) preservando fidelidade do PDF e modo sem texto", () => {
    const ctx = buildUnifiedProductContext({
      name: "Manual Prático de Rotina",
      productKind: "pdf",
      niche: "Hábitos",
      audience: { primaryAudience: "Profissionais ocupados" },
      offer: { mainBenefit: "Planejar a semana em 15 minutos", deliverables: ["PDF 40 páginas", "Checklist"] },
    });
    const format = CREATIVE_FORMATS_20[1]!; // Unboxing
    const pkg = generateCreativePromptPackage(ctx, format, { ratio: "4:5", textInImageMode: "sem_texto_para_editor" });

    expect(Object.keys(pkg.fields21)).toHaveLength(21);
    expect(pkg.fullVisualPrompt).toContain("NÃO inventar interface de software");
    expect(pkg.fullVisualPrompt).toContain("GERAR IMAGEM SEM TEXTO");
    expect(pkg.abVariations).toHaveLength(3);
    expect(pkg.recommendedRatio).toBe("4:5");
  });

  it("integra engenharia de ofertas com viabilidade sem inventar preço", () => {
    const semPreco = buildUnifiedProductContext({ name: "Guia X", offer: { deliverables: ["PDF"] } });
    const resSem = analyzeOfferEngineering(semPreco);
    expect(resSem.marginSummary.seal).toBe("SEM DADOS");
    expect(resSem.warnings.some((w) => w.includes("Preço"))).toBe(true);

    const lowTicket = buildUnifiedProductContext({
      name: "Kit Modelos",
      productKind: "pack_templates",
      offer: { priceCents: 3700, costCents: 200, paymentFeePct: 5, deliverables: ["40 modelos", "200 modelos"], realBonuses: ["Guia rápido"] },
    });
    const resLow = analyzeOfferEngineering(lowTicket);
    expect(resLow.recommendedModel).toBe("dois_planos");
    expect(resLow.marginSummary.marginCents).toBeGreaterThan(0);
  });

  it("classifica anúncios observados nos 20 formatos sem copiar texto de terceiros", () => {
    const c = classifyAdIntoCreativeFormat({ observedText: "De R$ 97 por R$ 27 oferta especial" });
    expect(c.formatId).toBe("banner-de-oferta");
    const ref = analyzeObservedAd({ observedText: "3 motivos para organizar suas planilhas hoje" });
    expect(ref.formato20Id).toBe("listicle-lista-numerada");
  });

  it("resume desempenho observado separado por moeda e sinaliza fadiga", () => {
    const summary = summarizeCreativePerformance([
      {
        id: "r1",
        creativeName: "Criativo A",
        formatId: "banner-de-oferta",
        version: "v1",
        platform: "Meta Ads",
        accountId: "acc-1",
        windowLabel: "30 dias",
        currency: "BRL",
        audience: "Frio",
        attributionMethod: "Meta",
        source: "API",
        collectedAt: "2026-12-01",
        seal: "OBSERVADO",
        impressions: 5000,
        reach: 4200,
        clicks: 20,
        conversions: 1,
        spendCents: 10000,
        revenueCents: 3700,
        refunds: 0,
      },
    ]);
    expect(summary.seal).toBe("OBSERVADO");
    expect(summary.byCurrency[0]?.ctrPct).toBe(0.4);
    expect(summary.fatigueSignals.length).toBe(1);
  });
});