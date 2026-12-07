/**
 * Conectores externos — link de checkout que a pessoa já usa (Hotmart, Kiwify, Eduzz...).
 * Regra: só HTTPS público. O link é guardado em offers.metadata.externalCheckout e nunca
 * substitui o checkout próprio sem uma ação explícita na tela.
 */

export type ExternalPlatformId =
  | "hotmart"
  | "kiwify"
  | "eduzz"
  | "monetizze"
  | "braip"
  | "ticto"
  | "pepper"
  | "stripe"
  | "mercadopago"
  | "outro";

export type ExternalPlatform = { id: ExternalPlatformId; label: string; hosts: string[] };

export const EXTERNAL_PLATFORMS: ExternalPlatform[] = [
  { id: "hotmart", label: "Hotmart", hosts: ["hotmart.com", "pay.hotmart.com"] },
  { id: "kiwify", label: "Kiwify", hosts: ["kiwify.com.br", "pay.kiwify.com.br"] },
  { id: "eduzz", label: "Eduzz", hosts: ["eduzz.com", "sun.eduzz.com", "chk.eduzz.com"] },
  { id: "monetizze", label: "Monetizze", hosts: ["monetizze.com.br", "app.monetizze.com.br"] },
  { id: "braip", label: "Braip", hosts: ["braip.com", "pay.braip.com"] },
  { id: "ticto", label: "Ticto", hosts: ["ticto.com.br", "pay.ticto.com.br"] },
  { id: "pepper", label: "Pepper", hosts: ["pepper.com.br", "pay.pepper.com.br"] },
  { id: "stripe", label: "Stripe", hosts: ["stripe.com", "buy.stripe.com", "checkout.stripe.com"] },
  { id: "mercadopago", label: "Mercado Pago", hosts: ["mercadopago.com.br", "mpago.la", "mercadopago.com"] },
  { id: "outro", label: "Outra plataforma", hosts: [] },
];

export type ExternalCheckout = { url: string; platform: ExternalPlatformId; savedAt: string };

const PRIVATE_HOST = /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|\[)/i;
const MAX_URL = 2048;

export type CheckoutParse = { ok: true; url: string; platform: ExternalPlatformId } | { ok: false; error: string };

/** Normaliza e valida o link. Aceita só https público; rejeita credenciais embutidas e host interno. */
export function parseExternalCheckout(raw: string): CheckoutParse {
  const value = (raw ?? "").trim();
  if (!value) return { ok: false, error: "Cole o link de checkout." };
  if (value.length > MAX_URL) return { ok: false, error: "Link longo demais (máximo 2048 caracteres)." };
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, error: "Link inválido. Precisa começar com https://" };
  }
  if (url.protocol !== "https:") return { ok: false, error: "Só https:// é aceito — o link da compra precisa de conexão segura." };
  if (url.username || url.password) return { ok: false, error: "Remova usuário e senha do link." };
  if (PRIVATE_HOST.test(url.hostname)) return { ok: false, error: "Endereço interno ou local não vale como link público." };
  if (!url.hostname.includes(".")) return { ok: false, error: "O link precisa de um domínio público." };
  return { ok: true, url: url.toString(), platform: detectPlatform(url.toString()) };
}

/** Descobre a plataforma pelo domínio. Sem correspondência, devolve "outro". */
export function detectPlatform(url: string): ExternalPlatformId {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return "outro";
  }
  for (const platform of EXTERNAL_PLATFORMS) {
    if (platform.hosts.some((candidate) => host === candidate || host.endsWith(`.${candidate}`))) return platform.id;
  }
  return "outro";
}

export function platformLabel(id: ExternalPlatformId): string {
  return EXTERNAL_PLATFORMS.find((platform) => platform.id === id)?.label ?? "Outra plataforma";
}

/** Lê o conector salvo no metadata da oferta, sem confiar no formato. */
export function readExternalCheckout(metadata: unknown): ExternalCheckout | null {
  if (!metadata || typeof metadata !== "object") return null;
  const stored = (metadata as Record<string, unknown>)["externalCheckout"];
  if (!stored || typeof stored !== "object") return null;
  const record = stored as Record<string, unknown>;
  const url = typeof record["url"] === "string" ? record["url"] : "";
  const parsed = parseExternalCheckout(url);
  if (!parsed.ok) return null;
  const platform = typeof record["platform"] === "string" ? (record["platform"] as ExternalPlatformId) : parsed.platform;
  const savedAt = typeof record["savedAt"] === "string" ? record["savedAt"] : "";
  return { url: parsed.url, platform, savedAt };
}

/** Grava o conector no metadata preservando as outras chaves. */
export function withExternalCheckout(metadata: unknown, checkout: ExternalCheckout | null): Record<string, unknown> {
  const base = metadata && typeof metadata === "object" ? { ...(metadata as Record<string, unknown>) } : {};
  if (checkout) base["externalCheckout"] = checkout;
  else delete base["externalCheckout"];
  return base;
}

const MONTHS_BY_INTERVAL: Record<string, number> = { day: 1 / 30, week: 7 / 30, month: 1, year: 12 };

/** Receita mensal recorrente estimada de uma assinatura. null quando o ciclo é desconhecido. */
export function monthlyCents(amountCents: number, interval: string, intervalCount = 1): number | null {
  const months = monthsPerCycle(interval, intervalCount);
  if (months === null) return null;
  if (!Number.isFinite(amountCents) || amountCents <= 0) return 0;
  return Math.round(amountCents / months);
}

export function monthsPerCycle(interval: string, intervalCount = 1): number | null {
  const unit = MONTHS_BY_INTERVAL[interval];
  if (unit === undefined) return null;
  const count = Number.isFinite(intervalCount) && intervalCount > 0 ? intervalCount : 1;
  const months = unit * count;
  return months > 0 ? months : null;
}

export type SubscriptionSummary = {
  active: number;
  pastDue: number;
  canceled: number;
  mrrCents: number;
  byCurrency: Map<string, number>;
};

/** Resume assinaturas. MRR soma só as ativas e não marcadas para cancelar no fim do ciclo. */
export function summarizeSubscriptions(
  rows: { status: string; amount_cents: number; currency: string; interval: string; interval_count: number; cancel_at_period_end: boolean }[],
): SubscriptionSummary {
  const summary: SubscriptionSummary = { active: 0, pastDue: 0, canceled: 0, mrrCents: 0, byCurrency: new Map() };
  for (const row of rows) {
    const status = (row.status ?? "").toLowerCase();
    if (status === "active" || status === "trialing") {
      summary.active += 1;
      if (!row.cancel_at_period_end) {
        const monthly = monthlyCents(row.amount_cents, row.interval, row.interval_count);
        if (monthly !== null) {
          summary.mrrCents += monthly;
          const currency = row.currency || "BRL";
          summary.byCurrency.set(currency, (summary.byCurrency.get(currency) ?? 0) + monthly);
        }
      }
    } else if (status === "past_due" || status === "unpaid") {
      summary.pastDue += 1;
    } else if (status === "canceled" || status === "cancelled" || status === "expired") {
      summary.canceled += 1;
    }
  }
  return summary;
}

export const SUBSCRIPTION_STATUS_LABEL: Record<string, string> = {
  active: "Ativa",
  trialing: "Em teste",
  past_due: "Pagamento atrasado",
  unpaid: "Não paga",
  canceled: "Cancelada",
  cancelled: "Cancelada",
  expired: "Expirada",
  paused: "Pausada",
  incomplete: "Incompleta",
};

export function subscriptionStatusLabel(status: string): string {
  return SUBSCRIPTION_STATUS_LABEL[(status ?? "").toLowerCase()] ?? (status || "Desconhecida");
}

export function isRecurring(status: string): boolean {
  return ["active", "trialing", "past_due", "unpaid"].includes((status ?? "").toLowerCase());
}
