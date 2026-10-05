export type SalesPaymentMethod = "card" | "pix" | "boleto";
export type BillingInterval = "one_time" | "week" | "month" | "quarter" | "year";
export type PostCheckoutStepType = "upsell" | "downsell";

export type SalesCheckoutContext = {
  countryCode?: string | null;
  currency?: string | null;
  paymentMethod?: SalesPaymentMethod | null;
  billingInterval?: BillingInterval | null;
};

export type SalesCheckoutRoute = {
  provider: "mercado_pago" | "stripe";
  countryCode: string | null;
  currency: string;
  methods: SalesPaymentMethod[];
  recurringSupported: boolean;
};

const currencies = new Set(["BRL", "USD", "EUR", "GBP", "CAD", "MXN"]);

export function normalizeSalesCountry(value: string | null | undefined): string | null {
  const normalized = value?.trim().toUpperCase() ?? "";
  return /^[A-Z]{2}$/.test(normalized) ? normalized : null;
}

export function normalizeSalesCurrency(value: string | null | undefined): string | null {
  const normalized = value?.trim().toUpperCase() ?? "";
  return currencies.has(normalized) ? normalized : null;
}

export function resolveSalesCheckoutRoute(context: SalesCheckoutContext): SalesCheckoutRoute {
  const countryCode = normalizeSalesCountry(context.countryCode);
  const currency = normalizeSalesCurrency(context.currency);
  if (!currency) throw new Error("currency_required");
  if (currency === "BRL" && countryCode !== "BR") throw new Error("brl_requires_brazil");
  if (currency === "BRL") {
    return {
      provider: "mercado_pago",
      countryCode,
      currency: "BRL",
      methods: ["pix", "boleto", "card"],
      recurringSupported: false,
    };
  }
  return {
    provider: "stripe",
    countryCode,
    currency,
    methods: ["card"],
    recurringSupported: true,
  };
}

export function validateSalesCheckout(context: SalesCheckoutContext): string[] {
  const route = resolveSalesCheckoutRoute(context);
  const errors: string[] = [];
  if (!context.paymentMethod) errors.push("payment_method_required");
  else if (!route.methods.includes(context.paymentMethod)) errors.push("payment_method_unavailable_for_route");
  if (context.billingInterval && context.billingInterval !== "one_time" && !route.recurringSupported) {
    errors.push("recurring_not_supported_by_route");
  }
  return errors;
}

export function calculateAffiliateCommission(
  amountCents: number,
  commissionType: "percentage" | "fixed",
  commissionValue: number,
): number {
  if (!Number.isInteger(amountCents) || amountCents < 0) throw new Error("invalid_amount");
  if (!Number.isInteger(commissionValue) || commissionValue < 0) throw new Error("invalid_commission");
  if (commissionType === "fixed") return Math.min(amountCents, commissionValue);
  return Math.min(amountCents, Math.floor(amountCents * commissionValue / 100));
}

export function isCartRecoverable(status: "open" | "recovered" | "expired" | "cancelled", nowMs: number, expiresAt?: string | null): boolean {
  if (status !== "open") return false;
  if (!expiresAt) return true;
  const expiry = Date.parse(expiresAt);
  return Number.isFinite(expiry) && expiry > nowMs;
}

export function validatePostCheckoutStep(
  stepType: PostCheckoutStepType,
  stepOrder: number,
  sourceOfferId: string,
  targetOfferId: string,
): string[] {
  const errors: string[] = [];
  if (!sourceOfferId || !targetOfferId || sourceOfferId === targetOfferId) errors.push("invalid_target_offer");
  if (!Number.isInteger(stepOrder) || stepOrder < 1) errors.push("invalid_step_order");
  if (stepType !== "upsell" && stepType !== "downsell") errors.push("invalid_step_type");
  return errors;
}
