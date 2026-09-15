import { supabaseAdmin } from "../integrations/supabase/client.server";
import type { PaymentStatus } from "./payment-adapter";
import type { PaymentOrderLink, PaymentOrderStore } from "./payment-order-reconciliation";

type QueryBuilder = {
  select: (columns: string) => QueryBuilder;
  eq: (column: string, value: string) => QueryBuilder;
  maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: Error | null }>;
  update: (values: Record<string, unknown>) => QueryBuilder;
  then: <TResult1 = { error: Error | null }, TResult2 = never>(
    onfulfilled?: ((value: { error: Error | null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) => Promise<TResult1 | TResult2>;
};
type PaymentDb = { from: (table: string) => QueryBuilder };
const db = supabaseAdmin as unknown as PaymentDb;
const PAYMENT_STATUSES = new Set<PaymentStatus>(["pending", "processing", "paid", "failed", "refunded", "cancelled"]);
function parsePaymentStatus(value: unknown): PaymentStatus { const status = String(value ?? "pending") as PaymentStatus; return PAYMENT_STATUSES.has(status) ? status : "pending"; }

export class SupabasePaymentOrderStore implements PaymentOrderStore {
  async findOrderIdByPayment(provider: string, providerPaymentId: string): Promise<string | null> { const { data, error } = await db.from("orders").select("id").eq("payment_provider", provider).eq("provider_payment_id", providerPaymentId).maybeSingle(); if (error) throw error; return typeof data?.id === "string" ? data.id : null; }
  async getOrderPayment(orderId: string): Promise<PaymentOrderLink | null> { const { data, error } = await db.from("orders").select("id,payment_provider,provider_payment_id,status,amount_cents,currency").eq("id", orderId).maybeSingle(); if (error) throw error; if (typeof data?.id !== "string" || typeof data.payment_provider !== "string" || typeof data.provider_payment_id !== "string") return null; return { orderId: data.id, provider: data.payment_provider, providerPaymentId: data.provider_payment_id, status: parsePaymentStatus(data.status), amount: Number(data.amount_cents ?? 0), currency: String(data.currency ?? "") }; }
  async updateOrderPayment(link: PaymentOrderLink): Promise<void> { const { error } = await db.from("orders").update({ status: link.status, payment_provider: link.provider, provider_payment_id: link.providerPaymentId, amount_cents: link.amount, currency: link.currency }).eq("id", link.orderId); if (error) throw error; }
}
