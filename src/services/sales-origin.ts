/**
 * Origem das vendas (pure, no I/O).
 * Groups OBSERVED orders by where the buyer came from (UTM fields or the linked campaign) and, only at
 * campaign level, joins ad spend from daily_metrics in the same period. Orders in other currencies are
 * reported as excluded, never converted; spend is never guessed for a group without a linked campaign.
 */

export type OriginOrder = {
  status: string | null; amount_cents: number | null; fee_cents: number | null; currency: string | null; data_kind: string | null;
  campaign_id: string | null; utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; utm_content: string | null; utm_term: string | null;
};
export type OriginCampaign = { id: string; name: string | null; channel: string | null };
export type OriginSpend = { campaign_id: string; spend_cents: number | null };

export type OriginLevel = "source" | "campaign" | "medium" | "content" | "term";
export const LEVELS: { id: OriginLevel; label: string; utm: string }[] = [
  { id: "source", label: "Fonte", utm: "utm_source" },
  { id: "campaign", label: "Campanha", utm: "utm_campaign" },
  { id: "medium", label: "Meio / conjunto", utm: "utm_medium" },
  { id: "content", label: "Anúncio", utm: "utm_content" },
  { id: "term", label: "Termo / público", utm: "utm_term" },
];

export type OriginRow = {
  key: string; label: string; hint: string | null; noOrigin: boolean;
  paid: number; revenueCents: number; feesCents: number; refunds: number; pending: number;
  avgTicketCents: number | null;
  /** Spend in the period from daily_metrics — only for rows tied to a registered campaign. */
  spendCents: number | null;
  roas: number | null;
  /** Revenue − fees − spend; null when spend is unknown. Product cost is not included. */
  resultCents: number | null;
  share: number;
};
export type OriginReport = { level: OriginLevel; currency: string | null; rows: OriginRow[]; totals: { paid: number; revenueCents: number; withOrigin: number; withoutOrigin: number }; warnings: string[] };

const PAID = new Set(["paid", "approved", "succeeded", "completed"]);
const REFUNDED = new Set(["refunded", "chargeback", "charged_back"]);
const PENDING = new Set(["pending", "pendente", "awaiting_payment"]);
const NO_ORIGIN = "__sem_origem__";
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0);
const observed = (k: string | null) => (k ?? "OBSERVED") === "OBSERVED";
const clean = (v: string | null) => (v ?? "").trim();

function groupKey(o: OriginOrder, level: OriginLevel): string {
  if (level === "campaign") {
    if (o.campaign_id) return `id:${o.campaign_id}`;
    const c = clean(o.utm_campaign);
    return c ? `utm:${c.toLowerCase()}` : NO_ORIGIN;
  }
  const field = level === "source" ? o.utm_source : level === "medium" ? o.utm_medium : level === "content" ? o.utm_content : o.utm_term;
  const v = clean(field);
  return v ? v.toLowerCase() : NO_ORIGIN;
}

export function buildOriginReport(input: { orders: OriginOrder[]; campaigns: OriginCampaign[]; spend: OriginSpend[]; level: OriginLevel }): OriginReport {
  const { level } = input;
  const warnings: string[] = [];
  const orders = input.orders.filter((o) => observed(o.data_kind));
  const skippedDemo = input.orders.length - orders.length;

  const counts = new Map<string, number>();
  for (const o of orders) if (PAID.has(String(o.status ?? "").toLowerCase())) {
    const c = String(o.currency ?? "").toUpperCase();
    if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  const currency = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const otherCurrency = currency ? orders.filter((o) => PAID.has(String(o.status ?? "").toLowerCase()) && String(o.currency ?? "").toUpperCase() !== currency).length : 0;
  if (otherCurrency) warnings.push(`${otherCurrency} venda(s) em outra moeda ficaram de fora (sem conversão).`);
  if (skippedDemo) warnings.push(`${skippedDemo} pedido(s) de demonstração ficaram de fora.`);

  const campaignById = new Map(input.campaigns.map((c) => [c.id, c]));
  const spendById = new Map<string, number>();
  for (const s of input.spend) spendById.set(s.campaign_id, (spendById.get(s.campaign_id) ?? 0) + n(s.spend_cents));

  type Acc = { label: string; hint: string | null; paid: number; revenue: number; fees: number; refunds: number; pending: number; campaignId: string | null };
  const acc = new Map<string, Acc>();
  for (const o of orders) {
    const status = String(o.status ?? "").toLowerCase();
    const isPaid = PAID.has(status);
    if (isPaid && String(o.currency ?? "").toUpperCase() !== currency) continue;
    const key = groupKey(o, level);
    let a = acc.get(key);
    if (!a) {
      let label = "Sem origem registrada", hint: string | null = null, campaignId: string | null = null;
      if (key !== NO_ORIGIN) {
        if (key.startsWith("id:")) {
          campaignId = key.slice(3);
          const c = campaignById.get(campaignId);
          label = clean(c?.name ?? null) || clean(o.utm_campaign) || "Campanha sem nome";
          hint = clean(c?.channel ?? null) || null;
        } else {
          const raw = level === "campaign" ? o.utm_campaign : level === "source" ? o.utm_source : level === "medium" ? o.utm_medium : level === "content" ? o.utm_content : o.utm_term;
          label = clean(raw);
          hint = level === "campaign" ? "só pelo link (UTM)" : null;
        }
      }
      a = { label, hint, paid: 0, revenue: 0, fees: 0, refunds: 0, pending: 0, campaignId };
      acc.set(key, a);
    }
    if (isPaid) { a.paid += 1; a.revenue += n(o.amount_cents); a.fees += n(o.fee_cents); }
    else if (REFUNDED.has(status)) a.refunds += 1;
    else if (PENDING.has(status)) a.pending += 1;
  }

  const totalRevenue = [...acc.values()].reduce((s, a) => s + a.revenue, 0);
  const rows: OriginRow[] = [...acc.entries()].map(([key, a]) => {
    const spend = a.campaignId && spendById.has(a.campaignId) ? spendById.get(a.campaignId)! : null;
    const spendKnown = spend !== null && spend > 0;
    return {
      key, label: a.label, hint: a.hint, noOrigin: key === NO_ORIGIN,
      paid: a.paid, revenueCents: a.revenue, feesCents: a.fees, refunds: a.refunds, pending: a.pending,
      avgTicketCents: a.paid ? Math.round(a.revenue / a.paid) : null,
      spendCents: spend,
      roas: spendKnown ? a.revenue / spend! : null,
      resultCents: spend !== null ? a.revenue - a.fees - spend : null,
      share: totalRevenue > 0 ? a.revenue / totalRevenue : 0,
    };
  }).sort((x, y) => Number(x.noOrigin) - Number(y.noOrigin) || y.revenueCents - x.revenueCents || y.paid - x.paid);

  const paid = rows.reduce((s, r) => s + r.paid, 0);
  const withoutOrigin = rows.find((r) => r.noOrigin)?.paid ?? 0;
  if (paid > 0 && withoutOrigin / paid >= 0.5) warnings.push("Metade ou mais das vendas chegou sem origem. Use links com UTM nos seus anúncios para saber de onde vem cada venda.");

  return { level, currency, rows, totals: { paid, revenueCents: totalRevenue, withOrigin: paid - withoutOrigin, withoutOrigin }, warnings };
}

// ── Gerador de link com UTM ─────────────────────────────────────────────

export type UtmParams = { utm_source: string; utm_medium: string; utm_campaign: string; utm_content: string; utm_term: string };

/** Official dynamic URL parameters of each ad platform (filled in by the platform at click time). */
export const UTM_PRESETS: Record<"meta" | "google", { label: string; params: UtmParams }> = {
  meta: { label: "Meta Ads (Facebook e Instagram)", params: { utm_source: "facebook", utm_medium: "{{adset.name}}", utm_campaign: "{{campaign.name}}", utm_content: "{{ad.name}}", utm_term: "{{placement}}" } },
  google: { label: "Google Ads", params: { utm_source: "google", utm_medium: "cpc", utm_campaign: "{campaignid}", utm_content: "{creative}", utm_term: "{keyword}" } },
};

export type UtmLinkResult = { ok: true; url: string } | { ok: false; error: string };

export function buildUtmLink(base: string, params: Partial<UtmParams>): UtmLinkResult {
  let url: URL;
  try { url = new URL(base.trim()); } catch { return { ok: false, error: "Cole o endereço completo da página, começando com https://" }; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false, error: "O endereço precisa começar com https://" };
  if (!clean(params.utm_source ?? null)) return { ok: false, error: "Preencha pelo menos a fonte (utm_source)." };
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const) {
    const v = clean(params[k] ?? null);
    if (v) url.searchParams.set(k, v); else url.searchParams.delete(k);
  }
  // Keep platform macros readable ({{ }} and { }) — the platform replaces them before the click lands.
  return { ok: true, url: url.toString().replace(/%7B/gi, "{").replace(/%7D/gi, "}") };
}
