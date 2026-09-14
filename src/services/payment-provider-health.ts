import type { PaymentAdapter } from "./payment-adapter";
import { paymentProviders } from "./payment-provider-registry";

export type PaymentProviderHealth = {
  provider: string;
  registered: boolean;
  verified: boolean;
  checkedAt: string;
  error?: string;
};

/**
 * Non-destructive readiness probe. It never fabricates a healthy provider:
 * credentials/API access must actually pass the adapter verification hooks.
 */
export async function checkPaymentProviderHealth(provider: string): Promise<PaymentProviderHealth> {
  const checkedAt = new Date().toISOString();
  if (!paymentProviders.has(provider)) {
    return { provider, registered: false, verified: false, checkedAt };
  }

  try {
    await paymentProviders.verify(provider);
    return { provider, registered: true, verified: true, checkedAt };
  } catch (error) {
    return {
      provider,
      registered: true,
      verified: false,
      checkedAt,
      error: error instanceof Error ? error.message : "Provider verification failed",
    };
  }
}

export function registerPaymentProvider(adapter: PaymentAdapter) {
  paymentProviders.register(adapter);
  return { provider: adapter.provider, registered: true };
}
