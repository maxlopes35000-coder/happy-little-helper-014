import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, CreditCard, Package, Plus, RefreshCcw, ShoppingCart, ShieldCheck, Trash2, Wallet } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject, useLiveMetrics } from "../lib/ninja-data";
import { useCreateOrder, useCreateProduct, useDeleteProduct, useOrders, useProducts } from "../lib/ninja-crud";

export const Route = createFileRoute("/commerce")({ component: CommercePage });

function CommercePage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const live = useLiveMetrics(projectId);
  const products = useProducts(projectId);
  const orders = useOrders(projectId);
  const createProduct = useCreateProduct(projectId);
  const deleteProduct = useDeleteProduct(projectId);
  const createOrder = useCreateOrder(projectId);

  const [productForm, setProductForm] = useState({ name: "", price: "", cost: "", type: "infoproduto" });
  const [orderForm, setOrderForm] = useState({ amount: "", fee: "", status: "paid", product_id: "" });
  const [feedback, setFeedback] = useState<string | null>(null);

  const money = (reais: string) => Math.round(Number(reais.replace(",", ".")) * 100) || 0;

  const metrics = [
    [ShoppingCart, "PEDIDOS", live.data ? String(live.data.orders) : "—"],
    [Wallet, "RECEITA", live.data ? formatMoney(live.data.netRevenueCents) : "—"],
    [CreditCard, "TICKET MÉDIO", live.data && live.data.orders > 0 ? formatMoney(live.data.netRevenueCents / live.data.orders) : "—"],
    [RefreshCcw, "REEMBOLSOS", live.data ? formatMoney(live.data.refundedCents) : "—"],
  ] as const;

  const submitProduct = async () => {
    if (!projectId || !productForm.name.trim()) return;
    try {
      await createProduct.mutateAsync({
        name: productForm.name.trim(),
        price_cents: money(productForm.price),
        cost_cents: money(productForm.cost),
        type: productForm.type,
      });
      setProductForm({ name: "", price: "", cost: "", type: "infoproduto" });
      setFeedback("Produto salvo como dado observado.");
    } catch { setFeedback("Não foi possível salvar o produto. Verifique suas permissões."); }
  };

  const submitOrder = async () => {
    if (!projectId || money(orderForm.amount) <= 0) return;
    try {
      await createOrder.mutateAsync({
        amount_cents: money(orderForm.amount),
        fee_cents: money(orderForm.fee),
        status: orderForm.status,
        product_id: orderForm.product_id || null,
      });
      setOrderForm({ amount: "", fee: "", status: "paid", product_id: "" });
      setFeedback("Pedido registrado como dado observado.");
    } catch { setFeedback("Não foi possível registrar o pedido. Verifique suas permissões."); }
  };
  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
        <PageHeader
          eyebrow="NINJA COMMERCE / COMMAND CENTER"
          title="Produtos, pedidos e pagamentos sob controle"
          description="Uma camada operacional para produtos, ofertas, checkout, pedidos e reconciliação. Dados reais entram somente quando uma fonte autorizada estiver conectada."
        />

        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0D0F16] p-5 sm:p-7">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(0,217,255,.10),transparent_32%),radial-gradient(circle_at_15%_80%,rgba(230,57,70,.10),transparent_34%)]" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[.24em] text-cyan-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" />
                COMMERCE CORE
              </div>
              <h2 className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">Operação pronta para dados reais</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                Stripe e Mercado Pago ficam isolados no servidor; o painel não expõe chaves secretas e não apresenta números inventados como métricas reais.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/5 px-4 py-3 text-xs text-emerald-300">
              <ShieldCheck size={16} />
              SERVER-SIDE SAFE
            </div>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map(([Icon, label, value]) => (
            <article key={label} className="group rounded-2xl border border-white/10 bg-white/[.025] p-5 transition hover:border-white/20">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold tracking-[.2em] text-slate-500">{label}</span>
                <Icon size={17} className="text-slate-500 transition group-hover:text-cyan-300" />
              </div>
              <div className="mt-4 font-mono text-3xl font-semibold tracking-tight text-slate-200">{value}</div>
              <div className="mt-2 text-xs text-slate-500">aguardando fonte conectada</div>
            </article>
          ))}
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.4fr_.8fr]">
          <article className="rounded-2xl border border-white/10 bg-white/[.025] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] tracking-[.22em] text-slate-500">ORDER STREAM</p>
                <h3 className="mt-2 text-lg font-semibold">Pedidos recentes</h3>
              </div>
              <Activity size={18} className="text-cyan-300" />
            </div>
            <div className="mt-6 rounded-xl border border-dashed border-white/10 px-5 py-10 text-center">
              <Package className="mx-auto text-slate-600" size={25} />
              <p className="mt-3 text-sm text-slate-300">Nenhum pedido real disponível ainda</p>
              <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">
                Conecte uma fonte de checkout/pagamento e o fluxo aparecerá aqui com status, valor, moeda, cliente e reconciliação.
              </p>
            </div>
          </article>

          <article className="rounded-2xl border border-white/10 bg-white/[.025] p-5 sm:p-6">
            <p className="text-[10px] tracking-[.22em] text-slate-500">PROVIDER MATRIX</p>
            <h3 className="mt-2 text-lg font-semibold">Conexões de pagamento</h3>
            <div className="mt-5 space-y-3">
              <ProviderRow name="Stripe" env="STRIPE_SECRET_KEY" />
              <ProviderRow name="Mercado Pago" env="MERCADOPAGO_ACCESS_TOKEN" />
            </div>
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-white/10 bg-black/20 p-3 text-xs leading-5 text-slate-500">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-slate-400" />
              Credenciais são lidas exclusivamente no servidor. A tela não revela tokens nem simula uma conexão como se fosse real.
            </div>
          </article>
        </section>
      </div>
    </AppShell>
  );
}

function ProviderRow({ name, env }: { name: string; env: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-4 py-3">
      <div>
        <div className="text-sm font-medium text-slate-200">{name}</div>
        <div className="mt-1 font-mono text-[10px] text-slate-600">{env}</div>
      </div>
      <span className="rounded-full border border-amber-400/20 bg-amber-400/5 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-amber-300">
        NOT VERIFIED
      </span>
    </div>
  );
}
