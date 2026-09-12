import type { PaymentWebhookEventStore } from "./payment-webhook-router";

export type PaymentWebhookEventRepository = {
  insertReceived(input: {
    provider: string;
    eventId: string;
    payload: unknown;
  }): Promise<boolean>;
  markProcessed(input: { provider: string; eventId: string }): Promise<void>;
};

/**
 * Production-facing adapter over the persistent webhook_events repository.
 * The repository must enforce the database unique constraint atomically.
 */
export class PersistentPaymentWebhookEventStore implements PaymentWebhookEventStore {
  constructor(private readonly repository: PaymentWebhookEventRepository) {}

  claim(provider: string, eventId: string, payload: unknown): Promise<boolean> {
    return this.repository.insertReceived({ provider, eventId, payload });
  }

  markProcessed(provider: string, eventId: string): Promise<void> {
    return this.repository.markProcessed({ provider, eventId });
  }
}
