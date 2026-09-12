import { supabaseAdmin } from "../integrations/supabase/client.server";
import type { PaymentWebhookEventRepository } from "./persistent-payment-webhook-event-store";

export class SupabasePaymentWebhookEventRepository implements PaymentWebhookEventRepository {
  async insertReceived(input: { provider: string; eventId: string; payload: unknown }): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from("payment_webhook_events")
      .insert({
        provider: input.provider,
        provider_event_id: input.eventId,
        payload: input.payload as Record<string, unknown>,
        status: "received",
      });

    // PostgreSQL unique constraint makes duplicate claims idempotent.
    if (!error) return true;
    if (error.code === "23505") return false;
    throw error;
  }

  async markProcessed(input: { provider: string; eventId: string }): Promise<void> {
    const { error } = await supabaseAdmin
      .from("payment_webhook_events")
      .update({ status: "processed", processed_at: new Date().toISOString() })
      .eq("provider", input.provider)
      .eq("provider_event_id", input.eventId);

    if (error) throw error;
  }
}
