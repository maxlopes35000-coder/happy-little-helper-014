export type WebhookEventRecord = {
  provider: string;
  eventId: string;
  receivedAt: string;
};

/**
 * In-memory implementation for local development and tests.
 * Production adapters should persist this contract in the database.
 */
export class IdempotentWebhookEventStore {
  private readonly events = new Map<string, WebhookEventRecord>();

  private key(provider: string, eventId: string) {
    return `${provider}:${eventId}`;
  }

  async has(provider: string, eventId: string): Promise<boolean> {
    return this.events.has(this.key(provider, eventId));
  }

  async record(provider: string, eventId: string): Promise<void> {
    this.events.set(this.key(provider, eventId), {
      provider,
      eventId,
      receivedAt: new Date().toISOString(),
    });
  }
}
