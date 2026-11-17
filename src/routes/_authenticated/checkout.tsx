import { contentHead } from "@/lib/content-head";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, CreditCard, LockKeyhole, ShoppingBag } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { PageHeader } from "../../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../../lib/ninja-data";
import { useOffers, type OfferRow } from "../../lib/ninja-crud";
import { useCreateAbandonedCart, useCreateCheckoutSession, usePostCheckoutSteps } from "../../lib/ninja-sales-crud";
import { captureTrackingEvent, getTrackingIdentifiers, getUtmContext } from "../../lib/ninja-track";
import { resolveSalesCheckoutRoute, validateSalesCheckout, type BillingInterval, type SalesPaymentMethod } from "../../services/ninja-sales-payment-suite";
import { supabase } from "../../integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/checkout")({ head: () => contentHead("Checkout operacional", "Selecione uma oferta e consulte as opções de pagamento disponíveis."), ssr: false, component: CheckoutPage });

function CheckoutPage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const offers = useOffers(projectId);
  const createSession = useCreateCheckoutSession(projectId);
  const createCart = useCreateAbandonedCart(projectId);
  const [selectedId, setSelectedId] = useState("");
  const [countryCode, setCountryCode] = useState("BR");
  const [paymentMethod, setPaymentMethod] = useState<SalesPaymentMethod>("pix");
  const [billingInterval, setBillingInterval] = useState<BillingInterval>("one_time");
  const [affiliateCode, setAffiliateCode] = useState("");
  const [status, setStatus] = useState("Selecione uma oferta ativa.");
  const [orderId, setOrderId] = useState<string | null>(null);
  const [returnedFromPayment, setReturnedFromPayment] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const returnedOffer = params.get("offer_id");
    const returnedOrder = params.get("order_id");
    const paymentState = params.get("payment");
    const ref = params.get("ref");
    if (returnedOffer) setSelectedId(returnedOffer);
    if (returnedOrder) setOrderId(returnedOrder);
    if (ref && /^[A-Za-z0-9_-]{3,32}$/.test(ref)) setAffiliateCode(ref.toUpperCase());
    setReturnedFromPayment(paymentState === "success");
  }, []);
  const postCheckoutSteps = usePostCheckoutSteps(projectId, returnedFromPayment ? selectedId : undefined);
  const activeOffers = useMemo(() => (offers.data ?? []).filter((offer) => offer.status === "active"), [offers.data]);
  const selected = activeOffers.find((offer) => offer.id === selectedId) ?? null;
  const selectedCurrency = selected?.currency ?? null;
  const route = selectedCurrency ? resolveSalesCheckoutRoute({ countryCode, currency: selectedCurrency, paymentMethod, billingInterval }) : null;
  const errors = selectedCurrency ? validateSalesCheckout({ countryCode, currency: selectedCurrency, paymentMethod, billingInterval }) : ["currency_required"];

  const prepareCheckout = async (offer: OfferRow) => {
    if (!projectId) { setStatus("Projeto não disponível."); return; }
    const checkoutRoute = resolveSalesCheckoutRoute({ countryCode, currency: offer.currency, paymentMethod, billingInterval });
    const checkoutErrors = validateSalesCheckout({ countryCode, currency: offer.currency, paymentMethod, billingInterval });
    if (checkoutErrors.length) { setStatus(`Checkout bloqueado: ${checkoutErrors[0]}`); return; }
    setStatus("Preparando sessão comercial...");
    try {
      const identifiers = getTrackingIdentifiers();
      const utm = getUtmContext();
      const idempotencyKey = `checkout:${offer.id}:${crypto.randomUUID()}`;
      const orderResponse = await fetch("/api/checkout/order", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token ?? ""}` },
        body: JSON.stringify({
          projectId,
          offerId: offer.id,
          idempotencyKey,
          visitorId: identifiers.visitorId ?? null,
          sessionId: identifiers.sessionId ?? null,
          utmSource: utm.utmSource ?? null,
          utmMedium: utm.utmMedium ?? null,
          utmCampaign: utm.utmCampaign ?? null,
          utmTerm: utm.utmTerm ?? null,
          utmContent: utm.utmContent ?? null,
        }),
      });
      const orderPayload = await orderResponse.json().catch(() => ({}));
      if (!orderResponse.ok) throw new Error(String(orderPayload.error ?? "checkout_order_creation_failed"));
      const order = orderPayload.order as { id?: string; amount_cents?: number; currency?: string } | undefined;
      const createdId = String(order?.id ?? "");
      if (!createdId) throw new Error("order_creation_missing_id");
      await createSession.mutateAsync({ offer_id: offer.id, ...(createdId ? { order_id: createdId } : {}), ...(identifiers.visitorId ? { visitor_id: identifiers.visitorId } : {}), ...(identifiers.sessionId ? { session_id: identifiers.sessionId } : {}), ...(affiliateCode ? { affiliate_code: affiliateCode } : {}), country_code: countryCode, currency: checkoutRoute.currency, payment_method: paymentMethod, idempotency_key: idempotencyKey });
      if (!createdId) throw new Error("order_creation_missing_id");
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("authentication_required");
      setStatus("Inicializando pagamento seguro...");
      const paymentResponse = await fetch("/api/checkout/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({
          orderId: createdId,
          projectId,
          offerId: offer.id,
          amountCents: offer.price_cents,
          currency: checkoutRoute.currency,
          countryCode,
          paymentMethod,
          billingInterval,
          affiliateCode: affiliateCode || undefined,
          description: offer.name,
        }),
      });
      const paymentPayload = await paymentResponse.json().catch(() => ({}));
      if (!paymentResponse.ok) throw new Error(String(paymentPayload.error ?? "payment_initialization_failed"));
      setOrderId(createdId);
      await captureTrackingEvent({ projectId, eventName: "checkout_start", properties: { offer_id: offer.id, order_id: createdId, country_code: countryCode, payment_method: paymentMethod, billing_interval: billingInterval } });
      if (paymentPayload.checkoutUrl) {
        setStatus("Pagamento preparado. Redirecionando para o ambiente seguro do provedor...");
        window.location.assign(paymentPayload.checkoutUrl);
        return;
      }
      setStatus("Pagamento inicializado. A confirmação será feita pelo webhook assinado.");
    } catch (error) {
      console.error("[NinjaCheckout] preparation failed", error);
      setStatus("Não foi possível preparar o checkout.");
    }
  };

  const registerAbandonedCart = async () => {
    if (!projectId || !selected) return;
    try {
      const ids = getTrackingIdentifiers();
      if (!route) { setStatus("Carrinho bloqueado: moeda da oferta não configurada."); return; }
      await createCart.mutateAsync({ offer_id: selected.id, ...(ids.visitorId ? { visitor_id: ids.visitorId } : {}), ...(ids.sessionId ? { session_id: ids.sessionId } : {}), amount_cents: selected.price_cents, currency: route.currency });
      setStatus("Carrinho salvo para recuperação.");
    } catch { setStatus("Não foi possível salvar o carrinho."); }
  };

  return <AppShell><main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
    <PageHeader eyebrow="NINJA COMMERCE / CHECKOUT" title="Checkout operacional" description="Oferta → sessão → pedido → pagamento → reconciliação. Nenhum pagamento é simulado." />
    <div className="grid gap-6 lg:grid-cols-[1.25fr_.75fr]">
      <section className="rounded-3xl border border-white/10 bg-[#0D0F16] p-5 sm:p-7">
        <div className="flex items-center gap-3"><ShoppingBag className="text-cyan-300" size={20} /><div><p className="text-xs tracking-[.2em] text-slate-500">CHECKOUT</p><h2 className="text-xl font-semibold text-white">Oferta e pagamento</h2></div></div>
        <div className="mt-5 grid gap-2 sm:grid-cols-3">
          <label className="text-xs text-slate-500">País<select value={countryCode} onChange={(e) => { const c=e.target.value; setCountryCode(c); setPaymentMethod(c==="BR"?"pix":"card"); }} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"><option value="BR">Brasil</option><option value="US">Estados Unidos</option><option value="PT">Portugal</option><option value="GB">Reino Unido</option><option value="CA">Canadá</option><option value="MX">México</option></select></label>
          <label className="text-xs text-slate-500">Pagamento<select value={paymentMethod} disabled={!route} onChange={(e)=>setPaymentMethod(e.target.value as SalesPaymentMethod)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">{(route?.methods ?? []).map((m)=><option key={m} value={m}>{m==="pix"?"PIX":m==="boleto"?"Boleto":"Cartão"}</option>)}</select></label>
          <label className="text-xs text-slate-500">Cobrança<select value={billingInterval} onChange={(e)=>setBillingInterval(e.target.value as BillingInterval)} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"><option value="one_time">Única</option><option value="month">Mensal</option><option value="year">Anual</option></select></label>
        </div>
        <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-slate-400">{route ? <>Rota: <strong className="text-white">{route.provider}</strong> • {route.currency} • {route.methods.join(", ")}</> : "Rota bloqueada: a oferta precisa ter moeda persistida."}</div>
        <input value={affiliateCode} onChange={(e)=>setAffiliateCode(e.target.value)} placeholder="Código de afiliado (opcional)" className="mt-3 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
        <div className="mt-6 grid gap-3">{activeOffers.map((offer)=><button type="button" key={offer.id} onClick={()=>setSelectedId(offer.id)} className={`w-full rounded-2xl border p-5 text-left ${selectedId===offer.id?"border-cyan-300/40 bg-cyan-300/[.06]":"border-white/10 bg-black/20"}`}><div className="flex justify-between gap-4"><div><p className="text-sm font-semibold text-white">{offer.name}</p><p className="text-xs text-slate-500">/{offer.slug}</p></div><p className="text-lg font-semibold text-cyan-200">{formatMoney(offer.price_cents, offer.currency)}</p></div></button>)}</div>
        {selected ? <div className="mt-5 grid gap-2 sm:grid-cols-2"><button type="button" disabled={createSession.isPending||errors.length>0} onClick={()=>prepareCheckout(selected)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-black disabled:opacity-50"><CreditCard size={17}/>Continuar</button><button type="button" disabled={createCart.isPending} onClick={registerAbandonedCart} className="min-h-12 rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300">Salvar carrinho</button></div> : null}
      </section>
      {returnedFromPayment && postCheckoutSteps.data?.length ? <section className="mt-6 rounded-3xl border border-cyan-300/20 bg-cyan-300/[.03] p-5 sm:p-7">
        <p className="text-xs tracking-[.18em] text-cyan-300">PÓS-COMPRA</p>
        <h2 className="mt-2 text-xl font-semibold text-white">Oferta especial disponível</h2>
        <p className="mt-2 text-sm text-slate-400">Sua compra foi confirmada. Escolha uma oferta complementar configurada para este checkout.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {postCheckoutSteps.data.map((step) => {
            const target = activeOffers.find((offer) => offer.id === String(step.target_offer_id));
            if (!target) return null;
            return <button key={String(step.id)} type="button" onClick={() => { setSelectedId(target.id); setReturnedFromPayment(false); }} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-left hover:border-cyan-300/30">
              <p className="text-xs text-cyan-300">{String(step.step_type).toUpperCase()}</p>
              <p className="mt-1 font-semibold text-white">{target.name}</p>
              <p className="mt-1 text-sm text-slate-400">{formatMoney(target.price_cents, route?.currency ?? target.currency)}</p>
            </button>;
          })}
        </div>
      </section> : null}
      <aside className="space-y-4"><section className="rounded-3xl border border-emerald-400/15 bg-emerald-400/[.03] p-6"><div className="flex items-center gap-2 text-emerald-300"><LockKeyhole size={17}/><span className="text-xs tracking-[.18em]">INTEGRITY</span></div><ul className="mt-5 space-y-3 text-xs text-slate-400"><li>✓ Pedido idempotente</li><li>✓ País → moeda → provider</li><li>✓ Método validado</li><li>✓ Sessão persistida</li><li>✓ Carrinho recuperável</li><li>✓ Webhook necessário para confirmação</li></ul></section><section className="rounded-3xl border border-white/10 bg-black/20 p-6"><p className="text-xs tracking-[.18em] text-slate-500">STATUS</p><p className="mt-3 text-sm text-slate-300">{status}</p>{errors.length?<p className="mt-3 text-xs text-amber-300">{errors[0]}</p>:null}{orderId?<div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/20 p-3 text-xs text-emerald-200"><CheckCircle2 size={15}/>Pedido {orderId}</div>:null}</section></aside>
    </div>
  </main></AppShell>;
}
