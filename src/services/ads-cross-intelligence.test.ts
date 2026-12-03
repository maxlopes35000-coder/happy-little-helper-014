import { describe, expect, it } from "vitest";
import { buildCrossChannelAdsReport, type AdsConnectorStatus } from "./ads-cross-intelligence";
import type { ObservedAdsMetrics } from "./ads-metrics-unification";

const disconnected: AdsConnectorStatus[] = [
  { provider: "google_ads", label: "Google Ads", oauthReady: false, connected: false, accountName: null, lastSyncedAt: null, missingRequirements: ["GOOGLE_ADS_DEVELOPER_TOKEN"] },
  { provider: "meta_ads", label: "Meta Ads", oauthReady: false, connected: false, accountName: null, lastSyncedAt: null, missingRequirements: ["META_APP_ID"] },
];

const connected: AdsConnectorStatus[] = [
  { provider: "google_ads", label: "Google Ads", oauthReady: true, connected: true, accountName: "Conta Google Principal", lastSyncedAt: "2026-12-02T10:00:00Z", missingRequirements: [] },
  { provider: "meta_ads", label: "Meta Ads", oauthReady: true, connected: true, accountName: "Conta Meta Principal", lastSyncedAt: "2026-12-02T10:00:00Z", missingRequirements: [] },
];

describe("ads-cross-intelligence", () => {
  it("retorna AGUARDANDO CONEXÃO sem inventar métricas quando não há observações", () => {
    const report = buildCrossChannelAdsReport([], disconnected);
    expect(report.source).toBe("AGUARDANDO CONEXÃO");
    expect(report.roasLeader).toBeNull();
    expect(report.blendedRoas).toBeNull();
    expect(report.limitations).toHaveLength(2);
    expect(report.findings[0]?.basis).toBe("AGUARDANDO CONEXÃO");
  });

  it("compara Google Ads e Meta Ads observados e identifica líder de ROAS e concentração", () => {
    const metrics: ObservedAdsMetrics[] = [
      { provider: "google", campaignId: "g1", impressions: 10000, clicks: 400, conversions: 20, spendCents: 10000, revenueCents: 35000, observedAt: "2026-12-02T09:00:00Z" },
      { provider: "meta", campaignId: "m1", impressions: 50000, clicks: 1000, conversions: 10, spendCents: 50000, revenueCents: 40000, observedAt: "2026-12-02T09:00:00Z" },
    ];
    const report = buildCrossChannelAdsReport(metrics, connected);
    expect(report.source).toBe("OBSERVADO");
    expect(report.roasLeader).toBe("google");
    expect(report.channels[0].roas).toBe(3.5);
    expect(report.channels[1].roas).toBe(0.8);
    expect(report.blendedRoas).toBe(1.25);
    expect(report.findings.some((f) => f.id === "low-roas-meta" && f.severity === "critical")).toBe(true);
    expect(report.findings.some((f) => f.id === "concentration-meta" && f.severity === "warning")).toBe(true);
  });

  it("não marca líder em empate exato de ROAS", () => {
    const metrics: ObservedAdsMetrics[] = [
      { provider: "google", campaignId: "g1", impressions: 1000, clicks: 50, conversions: 5, spendCents: 10000, revenueCents: 20000, observedAt: "2026-12-02T09:00:00Z" },
      { provider: "meta", campaignId: "m1", impressions: 1000, clicks: 50, conversions: 5, spendCents: 10000, revenueCents: 20000, observedAt: "2026-12-02T09:00:00Z" },
    ];
    const report = buildCrossChannelAdsReport(metrics, connected);
    expect(report.roasLeader).toBeNull();
  });
});