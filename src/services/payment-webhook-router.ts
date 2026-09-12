import type { PaymentRecord } from "./payment-adapter";

type WebhookHandler = (payload: unknown, signature?: string) => Promise<PaymentRecord | null>;

/**
 * Keeps webhook routing provider-specific and deduplicates already processed events.
 * Persistence of processed event IDs must be added at the server/database boundary.
 */
export class PaymentWebhookRouter {
  private readonly handlers = new Map<string, WebhookHandler>();
  private readonly processed = new Set<string>();

  register(provider: string, handler: WebhookHandler) {
    if (this.handlers.has(provider)) {
      throw new Error(`Webhook handler already registered: ${provider}`);
    }
    this.handlers.set(provider, handler);
  }

  async handle(
    provider: string,
    eventId: string,
    payload: unknown,
    signature?: string,
  ): Promise<PaymentRecord | null> {
    if (this.processed.has(`${provider}:${eventId}`)) return null;

    const handler = this.handlers.get(provider);
    if (!handler) throw new Error(`Webhook provider not configured: ${provider}`);

    const result = await handler(payload, signature);
    if (result) this.processed.add(`${provider}:${eventId}`);
    return result;
  }
}

export const paymentWebhookRouter = new PaymentWebhookRouter();
