import { supabaseAdmin } from "../integrations/supabase/client.server";
import type { PaymentWebhookEventRepository } from "./persistent-payment-webhook-event-store";
type QueryResult = { data: Record<string, unknown> | null; error: { code?: string; message?: string } | null };
type QueryBuilder = PromiseLike<QueryResult> & { insert: (values: Record<string, unknown>) => QueryBuilder; update: (values: Record<string, unknown>) => QueryBuilder; eq: (column: string, value: string) => QueryBuilder };
type PaymentDb = { from: (table: string) => QueryBuilder };
const db = supabaseAdmin as unknown as PaymentDb;
export class SupabasePaymentWebhookEventRepository implements PaymentWebhookEventRepository {
  async insertReceived(input: { provider: string; eventId: string; payload: unknown }): Promise<boolean> { const { error } = await db.from("payment_webhook_events").insert({ provider: input.provider, provider_event_id: input.eventId, payload: input.payload as Record<string, unknown>, status: "received" }); if (!error) return true; if (error.code === "23505") return false; throw new Error(error.message ?? "Failed to persist webhook event"); }
  async markProcessed(input: { provider: string; eventId: string }): Promise<void> { const { error } = await db.from("payment_webhook_events").update({ status: "processed", processed_at: new Date().toISOString() }).eq("provider", input.provider).eq("provider_event_id", input.eventId); if (error) throw new Error(error.message ?? "Failed to mark webhook processed"); }
}
