import { describe, expect, it } from "vitest";
import { judge, sumCampaigns, sumManual, validateExperiment, validateManualResult } from "./experiments";

describe("experiments", () => {
  it("abaixo da amostra mínima não declara vencedor, mesmo com diferença grande", () => {
    const v = judge({ sampleSize: 99, conversions: 1 }, { sampleSize: 99, conversions: 50 }, 100);
    expect(v.winner).toBeNull();
    expect(v.reason).toBe("amostra_insuficiente");
  });

  it("com amostra e diferença significativa declara o vencedor", () => {
    const v = judge({ sampleSize: 1000, conversions: 50 }, { sampleSize: 1000, conversions: 100 }, 100);
    expect(v.winner).toBe("B");
    expect(v.liftB).toBeCloseTo(1, 5);
  });

  it("diferença pequena com amostra ok fica sem vencedor", () => {
    expect(judge({ sampleSize: 200, conversions: 20 }, { sampleSize: 200, conversions: 22 }, 100).reason).toBe("sem_significancia");
  });

  it("mais conversões que amostra é dado inválido", () => {
    expect(judge({ sampleSize: 100, conversions: 101 }, { sampleSize: 100, conversions: 1 }, 30).reason).toBe("dados_invalidos");
  });

  it("soma resultados manuais por variante", () => {
    expect(sumManual([{ variant: "A", sample_size: 50, conversions: 5 }, { variant: "A", sample_size: 50, conversions: 3 }, { variant: "B", sample_size: 40, conversions: 4 }]))
      .toEqual({ A: { sampleSize: 100, conversions: 8 }, B: { sampleSize: 40, conversions: 4 } });
  });

  it("soma cliques e conversões das campanhas só dentro do período", () => {
    const rows = [
      { campaign_id: "a", metric_date: "2026-10-31", clicks: 999, conversions: 99 },
      { campaign_id: "a", metric_date: "2026-11-01", clicks: 100, conversions: 5 },
      { campaign_id: "b", metric_date: "2026-11-02", clicks: 80, conversions: 8 },
      { campaign_id: "c", metric_date: "2026-11-02", clicks: 10, conversions: 1 },
    ];
    expect(sumCampaigns(rows, "a", "b", "2026-11-01", null)).toEqual({ A: { sampleSize: 100, conversions: 5 }, B: { sampleSize: 80, conversions: 8 }, days: 2 });
  });

  it("amostra mínima abaixo de 30 e campanhas iguais são recusadas", () => {
    const e = validateExperiment({ name: "Preço", hypothesis: "", source: "campaigns", variant_a_label: "A", variant_b_label: "B", campaign_a_id: "x", campaign_b_id: "x", min_sample_per_variant: 29 });
    expect(e.min_sample_per_variant).toBeDefined();
    expect(e.campaign_b_id).toBeDefined();
  });

  it("resultado manual com conversões acima da amostra é recusado", () => {
    expect(validateManualResult(10, 11)).not.toBeNull();
    expect(validateManualResult(10, 10)).toBeNull();
  });
});
