import type { PaymentRecord } from "./payment-adapter";

type WebhookHandler = (payload: unknown, signature?: string) => Promise<PaymentRecord | null>;

export type PaymentWebhookEventStore = {
  claim(provider: string, eventId: string, payload: unknown): Promise<boolean>;
  markProcessed(provider: string, eventId: string): Promise<void>;
};

/** Provider webhook router with optional persistent distributed idempotency. */
export class PaymentWebhookRouter {
  private readonly handlers = new Map<string, WebhookHandler>();
  private readonly processed = new Set<string>();

  constructor(private readonly store?: PaymentWebhookEventStore) {}

  register(provider: string, handler: WebhookHandler) {
    if (this.handlers.has(provider)) throw new Error(`Webhook handler already registered: ${provider}`);
    this.handlers.set(provider, handler);
  }

  async handle(provider: string, eventId: string, payload: unknown, signature?: string): Promise<PaymentRecord | null> {
    const key = `${provider}:${eventId}`;
    const claimed = this.store ? await this.store.claim(provider, eventId, payload) : !this.processed.has(key);
    if (!claimed) return null;

    const handler = this.handlers.get(provider);
    if (!handler) throw new Error(`Webhook provider not configured: ${provider}`);

    try {
      const result = await handler(payload, signature);
      if (result) {
      this.processed.add(key);
        if (this.store) await this.store.markProcessed(provider, eventId);
      }
      return result;
    } catch (error) {
      // A failed verification must not be remembered as successfully processed.
      // Persistent stores can safely retry according to their own claim policy.
      throw error;
    }
  }
}
