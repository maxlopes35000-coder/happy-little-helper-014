import { supabaseAdmin } from "../integrations/supabase/client.server";
import type { PaymentOrderLink, PaymentOrderStore } from "./payment-order-reconciliation";

export class SupabasePaymentOrderStore implements PaymentOrderStore {
  async findOrderIdByPayment(provider: string, providerPaymentId: string): Promise<string | null> {
    const { data, error } = await supabaseAdmin
      .from("orders")
      .select("id")
      .eq("payment_provider", provider)
      .eq("provider_payment_id", providerPaymentId)
      .maybeSingle();

    if (error) throw error;
    return data?.id ?? null;
  }

  async updateOrderPayment(link: PaymentOrderLink): Promise<void> {
    const { error } = await supabaseAdmin
      .from("orders")
      .update({
        status: link.status,
        payment_provider: link.provider,
        provider_payment_id: link.providerPaymentId,
        amount_cents: link.amount,
        currency: link.currency,
      })
      .eq("id", link.orderId);

    if (error) throw error;
  }
}
