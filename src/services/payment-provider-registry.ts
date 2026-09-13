import type {
  PaymentAdapter,
  PaymentRecord,
  PaymentRequest,
  PaymentStatus,
  RefundRequest,
} from "./payment-adapter";

/**
 * Registry for payment providers.
 * A provider is usable only after it is explicitly registered and verified.
 */
export class PaymentProviderRegistry {
  private readonly providers = new Map<string, PaymentAdapter>();

  has(provider: string) {
    return this.providers.has(provider);
  }

  list() {
    return [...this.providers.keys()];
  }

  async readiness(provider: string) {
    const registered = this.has(provider);
    if (!registered) return { provider, registered: false, verified: false };
    try {
      await this.verify(provider);
      return { provider, registered: true, verified: true };
    } catch {
      return { provider, registered: true, verified: false };
    }
  }

  async verify(provider: string) {
    const adapter = this.get(provider);
    await adapter.connect();
    await adapter.authenticate();
    return { provider, verified: true };
  }

  register(adapter: PaymentAdapter) {
    if (this.providers.has(adapter.provider)) {
      throw new Error(`Payment provider already registered: ${adapter.provider}`);
    }
    this.providers.set(adapter.provider, adapter);
  }

  get(provider: string): PaymentAdapter {
    const adapter = this.providers.get(provider);
    if (!adapter) throw new Error(`Payment provider not configured: ${provider}`);
    return adapter;
  }

  async create(provider: string, request: PaymentRequest): Promise<PaymentRecord> {
    return this.get(provider).createPayment(request);
  }

  async refund(provider: string, request: RefundRequest): Promise<PaymentRecord> {
    return this.get(provider).refundPayment(request);
  }

  async status(provider: string, providerPaymentId: string): Promise<PaymentStatus> {
    return this.get(provider).getStatus(providerPaymentId);
  }
}

export const paymentProviders = new PaymentProviderRegistry();
