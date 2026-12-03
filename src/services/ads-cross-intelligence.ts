import type { ObservedAdsMetrics } from "./ads-metrics-unification";

export type AdsConnectorProvider = "google_ads" | "meta_ads";

export type AdsConnectorStatus = {
  provider: AdsConnectorProvider;
  label: string;
  oauthReady: boolean;
  connected: boolean;
  accountName: string | null;
  lastSyncedAt: string | null;
  missingRequirements: string[];
};

export type ChannelObservedSummary = {
  provider: "google" | "meta";
  label: string;
  campaigns: number;
  impressions: number;
  clicks: number;
  conversions: number;
  spendCents: number;
  revenueCents: number;
  ctr: number | null;
  cpcCents: number | null;
  cpaCents: number | null;
  roas: number | null;
  spendShare: number | null;
};

export type CrossChannelFinding = {
  id: string;
  severity: "info" | "warning" | "critical";
  title: string;
  detail: string;
  basis: "OBSERVADO" | "AGUARDANDO CONEXÃO";
};

export type CrossChannelAdsReport = {
  source: "OBSERVADO" | "AGUARDANDO CONEXÃO";
  channels: [ChannelObservedSummary, ChannelObservedSummary];
  totalSpendCents: number;
  totalRevenueCents: number;
  blendedRoas: number | null;
  roasLeader: "google" | "meta" | null;
  findings: CrossChannelFinding[];
  limitations: string[];
};

function summarizeChannel(
  provider: "google" | "meta",
  label: string,
  rows: readonly ObservedAdsMetrics[],
  totalSpendCents: number,
): ChannelObservedSummary {
  const scoped = rows.filter((r) => r.provider === provider);
  const campaignIds = new Set(scoped.map((r) => r.campaignId));
  const impressions = scoped.reduce((acc, r) => acc + r.impressions, 0);
  const clicks = scoped.reduce((acc, r) => acc + r.clicks, 0);
  const conversions = scoped.reduce((acc, r) => acc + r.conversions, 0);
  const spendCents = scoped.reduce((acc, r) => acc + r.spendCents, 0);
  const revenueCents = scoped.reduce((acc, r) => acc + r.revenueCents, 0);

  return {
    provider,
    label,
    campaigns: campaignIds.size,
    impressions,
    clicks,
    conversions,
    spendCents,
    revenueCents,
    ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : null,
    cpcCents: clicks > 0 ? Math.round(spendCents / clicks) : null,
    cpaCents: conversions > 0 ? Math.round(spendCents / conversions) : null,
    roas: spendCents > 0 ? Number((revenueCents / spendCents).toFixed(2)) : null,
    spendShare: totalSpendCents > 0 ? Number(((spendCents / totalSpendCents) * 100).toFixed(1)) : null,
  };
}

export function buildCrossChannelAdsReport(
  metrics: readonly ObservedAdsMetrics[],
  connectors: readonly AdsConnectorStatus[],
): CrossChannelAdsReport {
  const relevant = metrics.filter((m) => m.provider === "google" || m.provider === "meta");
  const totalSpendCents = relevant.reduce((acc, m) => acc + m.spendCents, 0);
  const totalRevenueCents = relevant.reduce((acc, m) => acc + m.revenueCents, 0);
  const google = summarizeChannel("google", "Google Ads", relevant, totalSpendCents);
  const meta = summarizeChannel("meta", "Meta Ads", relevant, totalSpendCents);

  const findings: CrossChannelFinding[] = [];
  const limitations: string[] = [];

  const googleConn = connectors.find((c) => c.provider === "google_ads");
  const metaConn = connectors.find((c) => c.provider === "meta_ads");

  if (!googleConn?.connected) {
    limitations.push("Google Ads sem conta conectada: métricas desse canal aguardam OAuth oficial e sincronização.");
  }
  if (!metaConn?.connected) {
    limitations.push("Meta Ads sem conta conectada: métricas desse canal aguardam OAuth oficial e sincronização.");
  }

  if (relevant.length === 0) {
    findings.push({
      id: "awaiting-observed-ads",
      severity: "info",
      title: "Sem observações sincronizadas de Google Ads ou Meta Ads",
      detail: "Conecte uma conta oficial e execute a sincronização para liberar comparação real de ROAS, CPC e CPA.",
      basis: "AGUARDANDO CONEXÃO",
    });
    return {
      source: "AGUARDANDO CONEXÃO",
      channels: [google, meta],
      totalSpendCents: 0,
      totalRevenueCents: 0,
      blendedRoas: null,
      roasLeader: null,
      findings,
      limitations,
    };
  }

  let roasLeader: "google" | "meta" | null = null;
  if (google.roas !== null && meta.roas !== null && google.roas !== meta.roas) {
    roasLeader = google.roas > meta.roas ? "google" : "meta";
    const winner = roasLeader === "google" ? google : meta;
    const other = roasLeader === "google" ? meta : google;
    findings.push({
      id: "roas-leader",
      severity: "info",
      title: `${winner.label} lidera em ROAS observado (${winner.roas}x vs ${other.roas}x)`,
      detail: `Comparação calculada apenas sobre registros OBSERVADOS (${winner.campaigns} campanha(s) em ${winner.label} e ${other.campaigns} em ${other.label}).`,
      basis: "OBSERVADO",
    });
  } else if (google.spendCents > 0 && meta.spendCents === 0) {
    findings.push({
      id: "single-channel-google",
      severity: "info",
      title: "Apenas Google Ads possui gasto observado no período",
      detail: "Sem gasto observado no Meta Ads para comparação cruzada direta.",
      basis: "OBSERVADO",
    });
  } else if (meta.spendCents > 0 && google.spendCents === 0) {
    findings.push({
      id: "single-channel-meta",
      severity: "info",
      title: "Apenas Meta Ads possui gasto observado no período",
      detail: "Sem gasto observado no Google Ads para comparação cruzada direta.",
      basis: "OBSERVADO",
    });
  }

  for (const ch of [google, meta]) {
    if (ch.spendCents > 0 && ch.roas !== null && ch.roas < 1) {
      findings.push({
        id: `low-roas-${ch.provider}`,
        severity: "critical",
        title: `${ch.label} abaixo do retorno 1,0x (${ch.roas}x)`,
        detail: "A receita atribuída observada está abaixo do gasto registrado neste canal. Revise criativos, segmentação ou teto de gasto.",
        basis: "OBSERVADO",
      });
    }
    if (ch.spendShare !== null && ch.spendShare >= 80 && google.spendCents > 0 && meta.spendCents > 0) {
      findings.push({
        id: `concentration-${ch.provider}`,
        severity: "warning",
        title: `Concentração de ${ch.spendShare}% do gasto em ${ch.label}`,
        detail: "Mais de 80% da verba observada está concentrada em um único canal.",
        basis: "OBSERVADO",
      });
    }
  }

  return {
    source: "OBSERVADO",
    channels: [google, meta],
    totalSpendCents,
    totalRevenueCents,
    blendedRoas: totalSpendCents > 0 ? Number((totalRevenueCents / totalSpendCents).toFixed(2)) : null,
    roasLeader,
    findings,
    limitations,
  };
}