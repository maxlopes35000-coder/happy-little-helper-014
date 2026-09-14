const DEFAULT_TTL_MS = 10 * 60 * 1000;

/**
 * Short-lived in-process replay guard for webhook deliveries.
 * Persistent idempotency should still be enforced by the database/store.
 */
export class WebhookReplayGuard {
  private readonly seen = new Map<string, number>();

  constructor(private readonly ttlMs = DEFAULT_TTL_MS) {}

  accept(key: string, now = Date.now()) {
    this.prune(now);
    const expiresAt = this.seen.get(key);
    if (expiresAt && expiresAt > now) return false;
    this.seen.set(key, now + this.ttlMs);
    return true;
  }

  private prune(now: number) {
    for (const [key, expiresAt] of this.seen) {
      if (expiresAt <= now) this.seen.delete(key);
    }
  }
}

export const webhookReplayGuard = new WebhookReplayGuard();
