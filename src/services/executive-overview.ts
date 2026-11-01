/**
 * Executive overview (Command Center) — pure aggregation over observed rows.
 * Never invents values: ROAS/CPA are null when their denominator is missing,
 * and only paid orders count as revenue.
 */
export type ExecCampaignRow = {
  id: string;
  name: string;
  channel: string;
  status: string;
  spend_cents: number;
  clicks: number;
  conversions: number;
  impressions: number;
};

export type ExecOrderRow = { campaign_id: string | null; amount_cents: number; status: string };

export type CampaignPerformance = {
  id: string;
  name: string;
  channel: string;
  status: string;
  spendCents: number;
  clicks: number;
  conversions: number;
  revenueCents: number;
  roas: number | null;
  cpaCents: number | null;
};

export type ChannelPerformance = {
  channel: string;
  campaigns: number;
  spendCents: number;
  clicks: number;
  conversions: number;
  revenueCents: number;
};

export type ExecutiveBreakdown = {
  campaigns: CampaignPerformance[];
  channels: ChannelPerformance[];
  paidOrders: number;
  revenueCents: number;
  attributedRevenueCents: number;
  unattributedRevenueCents: number;
  spendCents: number;
};

export type ExecutiveInsight = {
  id: string;
  tone: "positivo" | "atencao" | "info";
  title: string;
  detail: string;
};

export const PAID_ORDER_STATUSES = new Set(["paid", "approved", "succeeded", "completed"]);

const CHANNEL_LABEL: Record<string, string> = {
  meta: "Meta",
  facebook: "Meta",
  instagram: "Meta",
  google: "Google",
  tiktok: "TikTok",
  bing: "Bing",
  microsoft: "Bing",
  organic: "Orgânico",
  email: "E-mail",
};

export function channelLabel(channel: string): string {
  const key = channel.trim().toLowerCase();
  if (!key) return "Sem canal";
  return CHANNEL_LABEL[key] ?? channel.charAt(0).toUpperCase() + channel.slice(1);
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0);

export function buildExecutiveBreakdown(campaignRows: ExecCampaignRow[], orderRows: ExecOrderRow[]): ExecutiveBreakdown {
  const revenueByCampaign = new Map<string, number>();
  let revenueCents = 0;
  let unattributedRevenueCents = 0;
  let paidOrders = 0;
  for (const order of orderRows) {
    if (!PAID_ORDER_STATUSES.has(String(order.status).toLowerCase())) continue;
    const amount = num(order.amount_cents);
    paidOrders += 1;
    revenueCents += amount;
    if (order.campaign_id) revenueByCampaign.set(order.campaign_id, (revenueByCampaign.get(order.campaign_id) ?? 0) + amount);
    else unattributedRevenueCents += amount;
  }

  const campaigns: CampaignPerformance[] = campaignRows.map((row) => {
    const spendCents = num(row.spend_cents);
    const conversions = num(row.conversions);
    const revenue = revenueByCampaign.get(row.id) ?? 0;
    return {
      id: row.id,
      name: row.name,
      channel: channelLabel(row.channel ?? ""),
      status: row.status,
      spendCents,
      clicks: num(row.clicks),
      conversions,
      revenueCents: revenue,
      roas: spendCents > 0 ? revenue / spendCents : null,
      cpaCents: conversions > 0 && spendCents > 0 ? Math.round(spendCents / conversions) : null,
    };
  });

  // Revenue attached to campaigns outside this period/project list stays unattributed for honesty.
  const knownIds = new Set(campaigns.map((c) => c.id));
  for (const [id, amount] of revenueByCampaign) if (!knownIds.has(id)) unattributedRevenueCents += amount;

  campaigns.sort((a, b) => b.revenueCents - a.revenueCents || b.conversions - a.conversions || b.spendCents - a.spendCents);

  const channelMap = new Map<string, ChannelPerformance>();
  for (const c of campaigns) {
    const entry = channelMap.get(c.channel) ?? { channel: c.channel, campaigns: 0, spendCents: 0, clicks: 0, conversions: 0, revenueCents: 0 };
    entry.campaigns += 1;
    entry.spendCents += c.spendCents;
    entry.clicks += c.clicks;
    entry.conversions += c.conversions;
    entry.revenueCents += c.revenueCents;
    channelMap.set(c.channel, entry);
  }
  const channels = [...channelMap.values()].sort((a, b) => b.conversions - a.conversions || b.spendCents - a.spendCents);

  return {
    campaigns,
    channels,
    paidOrders,
    revenueCents,
    attributedRevenueCents: revenueCents - unattributedRevenueCents,
    unattributedRevenueCents,
    spendCents: campaigns.reduce((s, c) => s + c.spendCents, 0),
  };
}

export function buildExecutiveInsights(b: ExecutiveBreakdown, formatMoney: (cents: number) => string): ExecutiveInsight[] {
  const out: ExecutiveInsight[] = [];
  if (b.campaigns.length === 0 && b.paidOrders === 0) {
    return [{
      id: "sem-dados",
      tone: "info",
      title: "Nenhum dado no período",
      detail: "Registre uma campanha ou conecte uma fonte de vendas para que a leitura seja calculada.",
    }];
  }

  const best = b.campaigns.filter((c) => c.roas !== null && c.revenueCents > 0).sort((x, y) => (y.roas ?? 0) - (x.roas ?? 0))[0];
  if (best) out.push({ id: "melhor-roas", tone: "positivo", title: `Melhor retorno: ${best.name}`, detail: `ROAS ${best.roas!.toFixed(2)}x — ${formatMoney(best.revenueCents)} de receita para ${formatMoney(best.spendCents)} investidos.` });

  if (b.spendCents > 0 && b.attributedRevenueCents === 0) out.push({ id: "gasto-sem-receita", tone: "atencao", title: "Investimento sem receita atribuída", detail: `${formatMoney(b.spendCents)} investidos e nenhum pedido pago vinculado a campanha.` });

  const waste = b.campaigns.filter((c) => c.spendCents > 0 && c.conversions === 0).sort((x, y) => y.spendCents - x.spendCents)[0];
  if (waste) out.push({ id: "gasto-sem-conversao", tone: "atencao", title: `${waste.name} gastou sem converter`, detail: `${formatMoney(waste.spendCents)} investidos e ${waste.clicks} cliques, sem conversão registrada.` });

  if (b.revenueCents > 0 && b.unattributedRevenueCents > 0) {
    const share = Math.round((b.unattributedRevenueCents / b.revenueCents) * 100);
    out.push({ id: "sem-atribuicao", tone: "info", title: `${share}% da receita sem campanha vinculada`, detail: "Vincule pedidos a campanhas (UTM ou rastreamento) para medir o retorno real de cada canal." });
  }

  const topChannel = b.channels[0];
  if (topChannel && topChannel.conversions > 0) out.push({ id: "canal-lider", tone: "info", title: `${topChannel.channel} lidera em conversões`, detail: `${topChannel.conversions} conversões em ${topChannel.campaigns} campanha(s) no período.` });

  return out.slice(0, 4);
}

export type ChannelShare = { channel: string; conversions: number; spendCents: number; share: number };

/** Share of conversions per channel (0–1). Empty when no channel has conversions — never fabricated. */
export function buildChannelMix(channels: ChannelPerformance[]): { slices: ChannelShare[]; total: number; leader: ChannelShare | null } {
  const total = channels.reduce((sum, c) => sum + Math.max(0, c.conversions), 0);
  if (total <= 0) return { slices: [], total: 0, leader: null };
  const slices = channels
    .filter((c) => c.conversions > 0)
    .map((c) => ({ channel: c.channel, conversions: c.conversions, spendCents: c.spendCents, share: c.conversions / total }))
    .sort((a, b) => b.conversions - a.conversions);
  return { slices, total, leader: slices[0] ?? null };
}

export type TrendSummary = { days: number; daysWithData: number; revenueCents: number; spendCents: number; conversions: number };

/** Totals over the daily trend plus how many days actually had observed activity. */
export function summarizeTrend(points: Array<{ revenueCents: number; spendCents: number; conversions: number }>): TrendSummary {
  let revenueCents = 0, spendCents = 0, conversions = 0, daysWithData = 0;
  for (const p of points) {
    revenueCents += p.revenueCents; spendCents += p.spendCents; conversions += p.conversions;
    if (p.revenueCents || p.spendCents || p.conversions) daysWithData += 1;
  }
  return { days: points.length, daysWithData, revenueCents, spendCents, conversions };
}
