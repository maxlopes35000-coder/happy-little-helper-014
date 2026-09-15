import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CheckCircle2, CreditCard, LockKeyhole, ShoppingBag } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { PageHeader } from "../../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../../lib/ninja-data";
import { useCreateOrder, useOffers, type OfferRow } from "../../lib/ninja-crud";
import { captureTrackingEvent, getTrackingIdentifiers, getUtmContext } from "../../lib/ninja-track";

export const Route = createFileRoute("/_authenticated/checkout")({ ssr: false, component: CheckoutPage });

function CheckoutPage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const offers = useOffers(projectId);
  const createOrder = useCreateOrder(projectId);
  const [selectedId, setSelectedId] = useState("");
  const [status, setStatus] = useState("Selecione uma oferta ativa para preparar o checkout.");
  const [orderId, setOrderId] = useState<string | null>(null);

  const activeOffers = useMemo(() => (offers.data ?? []).filter((offer) => offer.status === "active"), [offers.data]);
  const selected = activeOffers.find((offer) => offer.id === selectedId) ?? null;

  const prepareCheckout = async (offer: OfferRow) => {
    if (!projectId) { setStatus("Nenhum projeto disponível para iniciar o checkout."); return; }
    setStatus("Preparando pedido...");
    setOrderId(null);
    try {
      const identifiers = getTrackingIdentifiers();
      const utm = getUtmContext();
      const idempotencyKey = `checkout:${offer.id}:${crypto.randomUUID()}`;
      const order = await createOrder.mutateAsync({
        amount_cents: offer.price_cents,
        fee_cents: 0,
        status: "pending",
        currency: offer.currency,
        product_id: offer.product_id,
        offer_id: offer.id,
        visitor_id: identifiers.visitorId ?? null,
        session_id: identifiers.sessionId ?? null,
        checkout_idempotency_key: idempotencyKey,
        utm_source: utm.utmSource ?? null,
        utm_medium: utm.utmMedium ?? null,
        utm_campaign: utm.utmCampaign ?? null,
        utm_term: utm.utmTerm ?? null,
        utm_content: utm.utmContent ?? null,
      });
      const createdId = String((order as { id?: string } | null)?.id ?? "");
      setOrderId(createdId || null);
      setStatus(createdId ? "Checkout preparado. O pagamento real permanece bloqueado até um provider autorizado estar configurado." : "Pedido preparado.");
      await captureTrackingEvent({ projectId, eventName: "checkout_start", properties: { offer_id: offer.id, product_id: offer.product_id, order_id: createdId || null } });
    } catch (error) {
      console.error("[NinjaCheckout] preparation failed", error);
      setStatus("Não foi possível preparar o checkout. Verifique as migrations, permissões e configuração do projeto.");
    }
  };

  return (
    <AppShell>
      <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="NINJA COMMERCE / CHECKOUT" title="Checkout operacional" description="Oferta → pedido → contexto de tracking. O sistema só avança para pagamento quando houver um provider realmente autorizado; nenhum pagamento é simulado." />
        <div className="grid gap-6 lg:grid-cols-[1.25fr_.75fr]">
          <section className="rounded-3xl border border-white/10 bg-[#0D0F16] p-5 sm:p-7">
            <div className="flex items-center gap-3"><ShoppingBag className="text-cyan-300" size={20} /><div><p className="text-xs tracking-[.2em] text-slate-500">OFERTAS ATIVAS</p><h2 className="mt-1 text-xl font-semibold text-white">Escolha o contexto comercial</h2></div></div>
            {offers.isLoading ? <p className="mt-6 text-sm text-slate-400">Carregando ofertas...</p> : null}
            {offers.isError ? <p className="mt-6 rounded-xl border border-red-400/20 bg-red-500/5 p-4 text-sm text-red-200">Não foi possível carregar as ofertas deste projeto.</p> : null}
            {!offers.isLoading && activeOffers.length === 0 ? <div className="mt-6 rounded-xl border border-dashed border-white/10 p-8 text-center"><p className="text-sm text-slate-300">Nenhuma oferta ativa disponível.</p><p className="mt-2 text-xs leading-5 text-slate-500">Crie uma oferta no Commerce e marque-a como ativa antes de abrir o checkout.</p></div> : null}
            <div className="mt-6 grid gap-3">{activeOffers.map((offer) => <button type="button" key={offer.id} onClick={() => setSelectedId(offer.id)} className={`w-full rounded-2xl border p-5 text-left transition ${selectedId === offer.id ? "border-cyan-300/40 bg-cyan-300/[.06]" : "border-white/10 bg-black/20 hover:border-white/20"}`}><div className="flex items-start justify-between gap-4"><div><p className="text-sm font-semibold text-white">{offer.name}</p><p className="mt-1 text-xs text-slate-500">/{offer.slug}</p></div><p className="text-lg font-semibold text-cyan-200">{formatMoney(offer.price_cents, offer.currency)}</p></div></button>)}</div>
            {selected ? <button type="button" disabled={createOrder.isPending} onClick={() => prepareCheckout(selected)} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-black transition hover:bg-cyan-300 disabled:opacity-50"><CreditCard size={17} />{createOrder.isPending ? "Preparando..." : "Continuar para checkout"}</button> : null}
          </section>
          <aside className="space-y-4">
            <section className="rounded-3xl border border-emerald-400/15 bg-emerald-400/[.03] p-6"><div className="flex items-center gap-2 text-emerald-300"><LockKeyhole size={17} /><span className="text-xs font-semibold tracking-[.18em]">CHECKOUT INTEGRITY</span></div><ul className="mt-5 space-y-3 text-xs leading-5 text-slate-400"><li>✓ Oferta persistida e vinculada ao produto</li><li>✓ Pedido com idempotência por projeto</li><li>✓ Visitor/session + UTM preservados</li><li>✓ Evento checkout_start observado</li><li>✓ Pagamento real não é inventado</li></ul></section>
            <section className="rounded-3xl border border-white/10 bg-black/20 p-6"><p className="text-xs tracking-[.18em] text-slate-500">STATUS</p><p className="mt-3 text-sm leading-6 text-slate-300">{status}</p>{orderId ? <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[.04] p-3 text-xs text-emerald-200"><CheckCircle2 size={15} />Pedido {orderId}</div> : null}</section>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
