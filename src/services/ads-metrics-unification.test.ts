import { describe, expect, it } from "vitest";
import { unifyCampaignMetricSnapshots, unifyObservedAdsMetrics } from "./ads-metrics-unification";

describe("unifyObservedAdsMetrics", () => {
  it("agrega métricas observadas de múltiplos providers", () => {
    const result = unifyObservedAdsMetrics([
      {
        provider: "meta",
        campaignId: "meta-1",
        impressions: 1000,
        clicks: 100,
        conversions: 10,
        spendCents: 5000,
        revenueCents: 15000,
        observedAt: "2026-10-01T10:00:00.000Z",
      },
      {
        provider: "google",
        campaignId: "google-1",
        impressions: 500,
        clicks: 50,
        conversions: 5,
        spendCents: 3000,
        revenueCents: 9000,
        observedAt: "2026-10-01T11:00:00.000Z",
      },
      {
        provider: "tiktok",
        campaignId: "tiktok-1",
        impressions: 250,
        clicks: 25,
        conversions: 5,
        spendCents: 2000,
        revenueCents: 6000,
        observedAt: "2026-10-01T12:00:00.000Z",
      },
    ]);

    expect(result).toEqual({
      source: "OBSERVADO",
      campaigns: 3,
      impressions: 1750,
      clicks: 175,
      conversions: 20,
      spendCents: 10000,
      revenueCents: 30000,
      cpcCents: 57,
      cpaCents: 500,
      roas: 3,
      providers: ["google", "meta", "tiktok"],
      observedFrom: "2026-10-01T10:00:00.000Z",
      observedUntil: "2026-10-01T12:00:00.000Z",
    });
  });

  it("não fabrica CPC, CPA ou ROAS sem base observada", () => {
    const result = unifyObservedAdsMetrics([
      {
        provider: "meta",
        campaignId: "meta-sem-clique",
        impressions: 100,
        clicks: 0,
        conversions: 0,
        spendCents: 1000,
        revenueCents: 0,
        observedAt: "2026-10-01T10:00:00.000Z",
      },
    ]);

    expect(result.cpcCents).toBeNull();
    expect(result.cpaCents).toBeNull();
    expect(result.roas).toBe(0);
  });

  it("retorna estado vazio sem inventar origem ou métricas", () => {
    expect(unifyObservedAdsMetrics([])).toEqual({
      source: "OBSERVADO",
      campaigns: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      spendCents: 0,
      revenueCents: 0,
      cpcCents: null,
      cpaCents: null,
      roas: null,
      providers: [],
      observedFrom: null,
      observedUntil: null,
    });
  });

  it("rejeita métricas inconsistentes", () => {
    expect(() =>
      unifyObservedAdsMetrics([
        {
          provider: "google",
          campaignId: "google-invalida",
          impressions: 10,
          clicks: 20,
          conversions: 0,
          spendCents: 100,
          revenueCents: 0,
          observedAt: "2026-10-01T10:00:00.000Z",
        },
      ]),
    ).toThrow("clicks cannot exceed impressions");
  });
});


describe("unifyCampaignMetricSnapshots", () => {
  it("consolida snapshots dos três providers como OBSERVADO", () => {
    const result = unifyCampaignMetricSnapshots([
      { channel: "meta", campaignId: "m1", providerCampaignId: "meta-1", observedAt: "2026-10-01T10:00:00.000Z", spendCents: 10000, impressions: 1000, clicks: 100, conversions: 10, revenueCents: 25000 },
      { channel: "google", campaignId: "g1", providerCampaignId: "google-1", observedAt: "2026-10-01T11:00:00.000Z", spendCents: 5000, impressions: 500, clicks: 50, conversions: 5, revenueCents: 10000 },
      { channel: "tiktok", campaignId: "t1", providerCampaignId: "tiktok-1", observedAt: "2026-10-01T12:00:00.000Z", spendCents: 5000, impressions: 500, clicks: 50, conversions: 5, revenueCents: 5000 },
    ]);

    expect(result.source).toBe("OBSERVADO");
    expect(result.campaigns).toBe(3);
    expect(result.spendCents).toBe(20000);
    expect(result.revenueCents).toBe(40000);
    expect(result.clicks).toBe(200);
    expect(result.conversions).toBe(20);
    expect(result.providers).toEqual(["google", "meta", "tiktok"]);
    expect(result.roas).toBe(2);
  });

  it("ignora snapshots de canais fora do escopo unificado", () => {
    const result = unifyCampaignMetricSnapshots([
      { channel: "linkedin", campaignId: "l1", observedAt: "2026-10-01T12:00:00.000Z", spendCents: 1000, impressions: 100, clicks: 10, conversions: 1, revenueCents: 2000 },
    ]);

    expect(result.source).toBe("OBSERVADO");
    expect(result.campaigns).toBe(0);
    expect(result.providers).toEqual([]);
  });
});
