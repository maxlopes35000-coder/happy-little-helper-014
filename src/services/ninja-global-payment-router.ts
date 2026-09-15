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

/**
 * Module 48 routing policy. Country/currency detection is input data only;
 * no provider is considered operational until its adapter credentials and
 * sandbox/production checks succeed.
 */
export function resolvePaymentRoute(context: BuyerPaymentContext): PaymentRoute {
  const country = context.countryCode?.trim().toUpperCase() ?? "";
  const currency = context.currency?.trim().toUpperCase() ?? "";

  if (country === "BR") {
    return {
      provider: "mercado_pago",
      methods: ["pix", "boleto", "card"],
      currency: BRAZIL_CURRENCY,
      reason: "buyer_country",
    };
  }

  if (currency === BRAZIL_CURRENCY && country === "") {
    return {
      provider: "mercado_pago",
      methods: ["pix", "boleto", "card"],
      currency: BRAZIL_CURRENCY,
      reason: "currency",
    };
  }

  return {
    provider: "stripe",
    methods: ["card", "local"],
    currency: currency || INTERNATIONAL_CURRENCY,
    reason: country || currency ? "buyer_country" : "fallback",
  };
}

export function isSupportedBuyerCountry(countryCode: string | null | undefined) {
  return Boolean(countryCode?.trim());
}
