import { describe, expect, it } from "vitest";
import {
  analyzeCreativeIntelligence,
  evaluateCampaignGuard,
  evaluateOfferLab,
  simulateProfitScenario,
  summarizeLearningLoop,
  summarizeSourceHealth,
} from "./advanced-capabilities";

describe("advanced-capabilities (Bloco 7)", () => {
  it("Offer Lab pontua oferta completa como PRONTA PARA TESTE e sinaliza lacunas", () => {
    const strong = evaluateOfferLab({
      productName: "Guia Prático de Organização Financeira",
      priceCents: 4700,
      clearPromise: true,
      uniqueMechanism: true,
      deliverableDefined: true,
      realProofAvailable: true,
      guaranteeDays: 7,
    });
    expect(strong.score).toBe(100);
    expect(strong.verdict).toBe("PRONTA PARA TESTE");

    const weak = evaluateOfferLab({
      productName: "A",
      priceCents: 0,
      clearPromise: false,
      uniqueMechanism: false,
      deliverableDefined: false,
      realProofAvailable: false,
      guaranteeDays: 0,
    });
    expect(weak.verdict).toBe("INCOMPLETA");
    expect(weak.gaps.length).toBeGreaterThanOrEqual(5);
  });

  it("Creative Intelligence detecta fadiga com frequência alta e CTR baixo", () => {
    const fatigued = analyzeCreativeIntelligence({ ctrPercent: 0.5, frequency: 4.1, daysRunning: 18, conversions: 0 });
    expect(fatigued.fatigueLevel).toBe("FADIGA PROVÁVEL");
    expect(fatigued.nextAngles.length).toBeGreaterThanOrEqual(3);

    const healthy = analyzeCreativeIntelligence({ ctrPercent: 2.1, frequency: 1.4, daysRunning: 4, conversions: 3 });
    expect(healthy.fatigueLevel).toBe("SAUDÁVEL");
  });

  it("Profit Simulator calcula lucro líquido, ROAS de equilíbrio e valida valores negativos", () => {
    const sim = simulateProfitScenario({
      priceCents: 10000,
      units: 10,
      gatewayFeePercent: 5,
      unitCostCents: 500,
      adSpendCents: 30000,
      fixedCostsCents: 10000,
    });
    expect(sim.error).toBeNull();
    expect(sim.grossRevenueCents).toBe(100000);
    expect(sim.gatewayFeesCents).toBe(5000);
    expect(sim.netProfitCents).toBe(50000);
    expect(sim.maxCpaCents).toBe(9000);
    expect(sim.breakEvenRoas).toBe(1.11);

    const invalid = simulateProfitScenario({
      priceCents: -10,
      units: 1,
      gatewayFeePercent: 5,
      unitCostCents: 0,
      adSpendCents: 0,
      fixedCostsCents: 0,
    });
    expect(invalid.error).not.toBeNull();
  });

  it("Campaign Guard pede pausa com confirmação quando teto ou ROAS mínimo é violado", () => {
    const pause = evaluateCampaignGuard({
      dailySpendCents: 12000,
      dailyCapCents: 10000,
      currentRoas: 0.8,
      minRoas: 1.5,
      currentCpaCents: 6000,
      maxCpaCents: 4000,
    });
    expect(pause.decision).toBe("PAUSAR COM CONFIRMAÇÃO");
    expect(pause.triggers.length).toBe(3);

    const ok = evaluateCampaignGuard({
      dailySpendCents: 4000,
      dailyCapCents: 10000,
      currentRoas: 2.4,
      minRoas: 1.5,
      currentCpaCents: 2500,
      maxCpaCents: 4000,
    });
    expect(ok.decision).toBe("MANTER");
  });

  it("Source Health nunca retorna SAUDÁVEL sem pelo menos uma fonte conectada", () => {
    const waiting = summarizeSourceHealth([
      { id: "google_ads", name: "Google Ads", status: "waiting", detail: "Aguardando OAuth" },
    ]);
    expect(waiting.overall).toBe("AGUARDANDO CONEXÃO");

    const err = summarizeSourceHealth([
      { id: "google_ads", name: "Google Ads", status: "connected", detail: "OK" },
      { id: "meta_ads", name: "Meta Ads", status: "error", detail: "Token expirado" },
    ]);
    expect(err.overall).toBe("ATENÇÃO");
  });

  it("Learning Loop calcula taxa de acerto excluindo inconclusivos", () => {
    const summary = summarizeLearningLoop([
      { id: "1", hypothesis: "Gancho dor", outcome: "acertou", learning: "Abertura direta converteu melhor." },
      { id: "2", hypothesis: "Gancho humor", outcome: "errou", learning: "CTR baixo no público frio." },
      { id: "3", hypothesis: "Gancho prova", outcome: "inconclusivo", learning: "Amostra pequena." },
    ]);
    expect(summary.hitRatePercent).toBe(50);
    expect(summary.documented).toBe(3);
    expect(summary.inconclusive).toBe(1);
  });
});