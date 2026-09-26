export type PaymentRouteProvider = "mercado_pago" | "stripe";
export type PaymentMethod = "pix" | "boleto" | "card" | "local";

export type BuyerPaymentContext = {
  countryCode?: string | null;
  currency?: string | null;
  preferredMethod?: PaymentMethod | null;
};

export type PaymentRoute = {
  provider: PaymentRouteProvider;
  methods: PaymentMethod[];
  currency: string;
  reason: "buyer_country" | "currency" | "fallback";
};

const BRAZIL_CURRENCY = "BRL";
const INTERNATIONAL_CURRENCY = "USD";
const SUPPORTED_CURRENCIES = new Set(["BRL", "USD", "EUR", "GBP", "CAD", "MXN"]);

/** Module 48 routing policy. Provider credentials and sandbox checks remain required for operational readiness. */
export function resolvePaymentRoute(context: BuyerPaymentContext): PaymentRoute {
  const country = normalizeCountry(context.countryCode);
  const currency = normalizeCurrency(context.currency);

  if (country === "BR") {
    return { provider: "mercado_pago", methods: ["pix", "boleto", "card"], currency: BRAZIL_CURRENCY, reason: "buyer_country" };
  }

  if (!country && currency === BRAZIL_CURRENCY) {
    return { provider: "mercado_pago", methods: ["pix", "boleto", "card"], currency: BRAZIL_CURRENCY, reason: "currency" };
  }

  return {
    provider: "stripe",
    methods: ["card", "local"],
    currency: currency || INTERNATIONAL_CURRENCY,
    reason: country || currency ? "buyer_country" : "fallback",
  };
}

export function normalizeCountry(countryCode: string | null | undefined): string | null {
  const value = countryCode?.trim().toUpperCase() ?? "";
  return /^[A-Z]{2}$/.test(value) ? value : null;
}

export function normalizeCurrency(currency: string | null | undefined): string | null {
  const value = currency?.trim().toUpperCase() ?? "";
  return SUPPORTED_CURRENCIES.has(value) ? value : null;
}

export function isSupportedBuyerCountry(countryCode: string | null | undefined): boolean {
  return normalizeCountry(countryCode) !== null;
}

export function isSupportedPaymentCurrency(currency: string | null | undefined): boolean {
  return normalizeCurrency(currency) !== null;
}


export type PaymentProviderAvailability = {
  mercado_pago?: boolean;
  stripe?: boolean;
};

export type PaymentRouteResolution =
  | { status: "ready"; route: PaymentRoute }
  | { status: "requires_connection"; preferred: PaymentRoute; message: string };

export function resolvePaymentRouteWithAvailability(
  context: BuyerPaymentContext,
  availability: PaymentProviderAvailability,
): PaymentRouteResolution {
  const preferred = resolvePaymentRoute(context);
  if (availability[preferred.provider]) return { status: "ready", route: preferred };

  const fallbackProvider: PaymentRouteProvider = preferred.provider === "stripe" ? "mercado_pago" : "stripe";
  if (availability[fallbackProvider]) {
    const fallbackCurrency = preferred.currency === "BRL" && fallbackProvider === "stripe"
      ? "BRL"
      : preferred.currency;
    const fallback: PaymentRoute = {
      provider: fallbackProvider,
      methods: fallbackProvider === "mercado_pago" ? ["pix", "boleto", "card"] : ["card", "local"],
      currency: fallbackCurrency,
      reason: "fallback",
    };
    return { status: "ready", route: fallback };
  }

  return {
    status: "requires_connection",
    preferred,
    message: "Nenhum provedor de pagamento configurado foi verificado para este projeto.",
  };
}
