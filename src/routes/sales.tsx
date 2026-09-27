import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CreditCard, RefreshCcw, ShieldCheck, Users } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { useAbandonedCarts, useAffiliatePartners, useCreateAffiliatePartner, useCreateAbandonedCart, useMarkCartRecovered, useMemberships, useSubscriptions } from "../lib/ninja-sales-crud";

export const Route = createFileRoute("/sales")({ component: SalesPage });

function SalesPage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const affiliates = useAffiliatePartners(projectId);
  const subscriptions = useSubscriptions(projectId);
  const memberships = useMemberships(projectId);
  const carts = useAbandonedCarts(projectId);
  const createAffiliate = useCreateAffiliatePartner(projectId);
  const createCart = useCreateAbandonedCart(projectId);
  const recoverCart = useMarkCartRecovered(projectId);
  const [affiliate, setAffiliate] = useState({ name: "", email: "", code: "", commission: "20" });
  const [cart, setCart] = useState({ email: "", amount: "", currency: "BRL" });
  const [message, setMessage] = useState<string | null>(null);

  const saveAffiliate = async () => {
    try {
      await createAffiliate.mutateAsync({ name: affiliate.name, email: affiliate.email, code: affiliate.code, commission_type: "percentage", commission_value: Number(affiliate.commission) });
      setAffiliate({ name: "", email: "", code: "", commission: "20" });
      setMessage("Afiliado salvo no banco.");
    } catch { setMessage("Não foi possível salvar o afiliado."); }
  };
  const saveCart = async () => {
    try {
      await createCart.mutateAsync({ email: cart.email, amount_cents: Math.round(Number(cart.amount.replace(",", ".")) * 100), currency: cart.currency });
      setCart({ email: "", amount: "", currency: "BRL" });
      setMessage("Carrinho abandonado registrado.");
    } catch { setMessage("Não foi possível registrar o carrinho."); }
  };

  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="NINJA SALES / PAYMENT" title="Vendas e Pagamento" description="Afiliados, recorrência, área de membros, pós-checkout e recuperação de carrinho. Pagamentos externos só são confirmados após provider/webhook verificado." />
        <section className="grid gap-4 md:grid-cols-4">
          <Stat icon={Users} label="AFILIADOS" value={String(affiliates.data?.length ?? 0)} />
          <Stat icon={RefreshCcw} label="ASSINATURAS" value={String(subscriptions.data?.length ?? 0)} />
          <Stat icon={ShieldCheck} label="MEMBROS" value={String(memberships.data?.length ?? 0)} />
          <Stat icon={CreditCard} label="CARRINHOS ABERTOS" value={String((carts.data ?? []).filter((c) => c.status === "open").length)} />
        </section>
        <div className="grid gap-6 xl:grid-cols-2">
          <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
            <h2 className="font-semibold text-white">Programa de afiliados</h2>
            <p className="mt-1 text-xs text-slate-500">Código, comissão e status ficam persistidos por projeto.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <input value={affiliate.name} onChange={(e) => setAffiliate({ ...affiliate, name: e.target.value })} placeholder="Nome" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />
              <input value={affiliate.email} onChange={(e) => setAffiliate({ ...affiliate, email: e.target.value })} placeholder="E-mail" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />
              <input value={affiliate.code} onChange={(e) => setAffiliate({ ...affiliate, code: e.target.value })} placeholder="Código" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />
              <input value={affiliate.commission} onChange={(e) => setAffiliate({ ...affiliate, commission: e.target.value })} placeholder="% comissão" inputMode="numeric" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />
            </div>
            <button type="button" onClick={saveAffiliate} disabled={createAffiliate.isPending} className="mt-3 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">Adicionar afiliado</button>
            <div className="mt-4 space-y-2">{(affiliates.data ?? []).map((a) => <div key={a.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 p-3"><div><p className="text-sm text-white">{a.name}</p><p className="text-[11px] text-slate-500">{a.code} • {a.commission_value}%</p></div><span className="text-[10px] text-emerald-300">{a.status}</span></div>)}</div>
          </section>
          <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
            <h2 className="font-semibold text-white">Recuperação de carrinho</h2>
            <p className="mt-1 text-xs text-slate-500">A sessão é persistida; o envio automático exige um canal autorizado.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <input value={cart.email} onChange={(e) => setCart({ ...cart, email: e.target.value })} placeholder="E-mail do comprador" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />
              <input value={cart.amount} onChange={(e) => setCart({ ...cart, amount: e.target.value })} placeholder="Valor" inputMode="decimal" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />
            </div>
            <button type="button" onClick={saveCart} disabled={createCart.isPending} className="mt-3 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">Registrar carrinho</button>
            <div className="mt-4 space-y-2">{(carts.data ?? []).slice(0, 8).map((c) => <div key={c.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 p-3"><div><p className="text-sm text-white">{c.email || "Visitante sem e-mail"}</p><p className="text-[11px] text-slate-500">{formatMoney(c.amount_cents, c.currency)} • {c.status}</p></div>{c.status === "open" ? <button type="button" onClick={() => recoverCart.mutate({ id: c.id, recovered_order_id: "" })} className="text-xs text-cyan-300">Marcar recuperado</button> : null}</div>)}</div>
          </section>
          <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
            <h2 className="font-semibold text-white">Assinaturas recorrentes</h2>
            <p className="mt-1 text-xs text-slate-500">Estado reconciliável por provider; nenhuma assinatura é inventada.</p>
            <div className="mt-4 space-y-2">{(subscriptions.data ?? []).length === 0 ? <Empty text="Nenhuma assinatura observada." /> : (subscriptions.data ?? []).map((s) => <div key={s.id} className="rounded-xl border border-white/10 bg-black/20 p-3"><div className="flex justify-between"><span className="text-sm text-white">{formatMoney(s.amount_cents, s.currency)} / {s.interval}</span><span className="text-[10px] text-emerald-300">{s.status}</span></div><p className="mt-1 text-[11px] text-slate-500">{s.provider}</p></div>)}</div>
          </section>
          <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
            <h2 className="font-semibold text-white">Área de membros</h2>
            <p className="mt-1 text-xs text-slate-500">Entitlements persistidos após confirmação de compra.</p>
            <div className="mt-4 space-y-2">{(memberships.data ?? []).length === 0 ? <Empty text="Nenhum acesso de membro observado." /> : (memberships.data ?? []).map((m) => <div key={m.id} className="flex justify-between rounded-xl border border-white/10 bg-black/20 p-3"><span className="text-sm text-white">Cliente {m.customer_id.slice(0, 8)}</span><span className="text-[10px] text-emerald-300">{m.status}</span></div>)}</div>
            <a href="/members" className="mt-4 inline-flex text-xs text-cyan-300">Abrir área do cliente →</a>
          </section>
        </div>
        {message ? <p className="rounded-xl border border-white/10 bg-black/30 p-3 text-center text-xs text-slate-300">{message}</p> : null}
      </main>
    </AppShell>
  );
}
function Stat({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: string }) { return <article className="rounded-2xl border border-white/10 bg-white/[.025] p-5"><Icon size={17} className="text-cyan-300" /><p className="mt-4 text-[10px] tracking-[.2em] text-slate-500">{label}</p><p className="mt-2 font-mono text-3xl text-white">{value}</p></article>; }
function Empty({ text }: { text: string }) { return <div className="rounded-xl border border-dashed border-white/10 p-5 text-center text-xs text-slate-500">{text}</div>; }
