/**
 * Affiliate ledger — pure summaries of affiliate_conversions. Status transitions themselves happen only in
 * database functions (promote after the anti-refund window, mark paid with a payout reference).
 */

export type CommissionStatus = "pending" | "approved" | "paid" | "reversed";
export type Conversion = {
  id: string;
  affiliateId: string;
  orderId: string;
  commissionCents: number;
  currency: string | null;
  status: string;
  eligibleAt: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  payoutReference: string | null;
  reversedReason: string | null;
  createdAt: string;
};

export const COMMISSION_LABEL: Record<CommissionStatus, string> = {
  pending: "Na carência",
  approved: "Liberada para pagar",
  paid: "Paga",
  reversed: "Estornada",
};

export function normalizeStatus(status: string): CommissionStatus {
  const s = status.toLowerCase();
  if (s === "approved" || s === "paid" || s === "pending") return s;
  return "reversed";
}

export type Totals = Record<CommissionStatus, number> & { count: number };
const emptyTotals = (): Totals => ({ pending: 0, approved: 0, paid: 0, reversed: 0, count: 0 });

/** Sums per currency so different currencies are never added together. */
export function summarize(conversions: Conversion[]) {
  const byCurrency = new Map<string, Totals>();
  const byAffiliate = new Map<string, Map<string, Totals>>();
  for (const c of conversions) {
    const cur = c.currency ?? "—";
    const st = normalizeStatus(c.status);
    const amt = Math.max(0, c.commissionCents);
    const t = byCurrency.get(cur) ?? emptyTotals();
    t[st] += amt; t.count += 1; byCurrency.set(cur, t);
    const aff = byAffiliate.get(c.affiliateId) ?? new Map<string, Totals>();
    const at = aff.get(cur) ?? emptyTotals();
    at[st] += amt; at.count += 1; aff.set(cur, at); byAffiliate.set(c.affiliateId, aff);
  }
  return { byCurrency, byAffiliate };
}

const DAY_MS = 86_400_000;

/** Pending commissions: how many whole days until the anti-refund window ends (0 = can be released now; null = no date yet). */
export function daysUntilEligible(c: Pick<Conversion, "status" | "eligibleAt">, now = new Date()): number | null {
  if (normalizeStatus(c.status) !== "pending" || !c.eligibleAt) return null;
  const diff = new Date(c.eligibleAt).getTime() - now.getTime();
  return diff <= 0 ? 0 : Math.ceil(diff / DAY_MS);
}

export const readyToRelease = (list: Conversion[], now = new Date()) => list.filter((c) => daysUntilEligible(c, now) === 0).length;

/** Affiliate code: 3–32 chars, letters, digits, hyphen or underscore (stored uppercase). */
export function validateAffiliateCode(code: string): string | null {
  const c = code.trim();
  if (!c) return "Informe um código.";
  if (!/^[A-Za-z0-9_-]{3,32}$/.test(c)) return "Use de 3 a 32 letras, números, hífen ou sublinhado, sem espaços.";
  return null;
}

/** Commission value: percentage 0–100 (whole number) or fixed amount in cents > 0. */
export function validateCommission(type: "percentage" | "fixed", value: number): string | null {
  if (!Number.isFinite(value) || !Number.isInteger(value)) return "Use um número inteiro.";
  if (type === "percentage") return value > 0 && value <= 100 ? null : "A porcentagem deve ficar entre 1 e 100.";
  return value > 0 ? null : "O valor fixo deve ser maior que zero.";
}

/** Shareable link: adds ?ref=CODE to an https page, keeping existing query params. */
export function buildReferralLink(pageUrl: string, code: string): string | null {
  try {
    const u = new URL(pageUrl.trim());
    if (u.protocol !== "https:") return null;
    u.searchParams.set("ref", code.trim().toUpperCase());
    return u.toString();
  } catch {
    return null;
  }
}
