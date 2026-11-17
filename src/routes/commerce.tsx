import { contentHead } from "@/lib/content-head";
import { createFileRoute } from "@tanstack/react-router";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { useState } from "react";
import { Activity, CreditCard, Package, Plus, RefreshCcw, ShoppingCart, ShieldCheck, Trash2, Wallet } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject, useLiveMetrics } from "../lib/ninja-data";
import { useCreateOffer, useCreateOrder, useCreateProduct, useDeleteOffer, useDeleteProduct, useOffers, useOrders, useProducts, usePublishOffer } from "../lib/ninja-crud";

export const Route = createFileRoute("/commerce")({ head: () => contentHead("Produtos e pedidos", "Catálogo de produtos, ofertas e pedidos do projeto."), component: CommercePage });

function CommercePage() {
  const project = useCurrentProject();
  const projectId = project.data?.projectId;
  const live = useLiveMetrics(projectId);
  const products = useProducts(projectId);
  const orders = useOrders(projectId);
  const createProduct = useCreateProduct(projectId);
  const deleteProduct = useDeleteProduct(projectId);
  const offers = useOffers(projectId);
  const createOffer = useCreateOffer(projectId);
  const publishOffer = usePublishOffer(projectId);
  const deleteOffer = useDeleteOffer(projectId);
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
            {(orders.data ?? []).length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-white/10 px-5 py-10 text-center">
                <Package className="mx-auto text-slate-600" size={25} />
                <p className="mt-3 text-sm text-slate-300">Nenhum pedido real disponível ainda</p>
                <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">
                  Registre um pedido abaixo ou conecte uma fonte de checkout/pagamento e o fluxo aparecerá aqui.
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-2">
                {(orders.data ?? []).map((order) => (
                  <div key={order.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-200">{formatMoney(order.amount_cents, order.currency)}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{formatDateTimeLocalized(order.created_at)}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide ${["paid", "approved", "succeeded", "completed"].includes(order.status.toLowerCase()) ? "border border-emerald-400/20 bg-emerald-400/5 text-emerald-300" : "border border-amber-400/20 bg-amber-400/5 text-amber-300"}`}>
                      {order.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="text-[10px] tracking-[.2em] text-slate-500">REGISTRAR PEDIDO OBSERVADO</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <input value={orderForm.amount} onChange={(e) => setOrderForm((f) => ({ ...f, amount: e.target.value }))} placeholder="Valor (R$)" inputMode="decimal" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
                <input value={orderForm.fee} onChange={(e) => setOrderForm((f) => ({ ...f, fee: e.target.value }))} placeholder="Taxa (R$)" inputMode="decimal" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
                <select value={orderForm.status} onChange={(e) => setOrderForm((f) => ({ ...f, status: e.target.value }))} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">
                  <option value="paid">Pago</option>
                  <option value="pending">Pendente</option>
                  <option value="refunded">Reembolsado</option>
                  <option value="canceled">Cancelado</option>
                </select>
                <select value={orderForm.product_id} onChange={(e) => setOrderForm((f) => ({ ...f, product_id: e.target.value }))} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">
                  <option value="">Sem produto vinculado</option>
                  {(products.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <button type="button" onClick={submitOrder} disabled={createOrder.isPending || money(orderForm.amount) <= 0} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-cyan-500/90 px-4 py-2 text-sm font-medium text-black transition hover:bg-cyan-400 disabled:opacity-50">
                <Plus size={15} />{createOrder.isPending ? "Registrando..." : "Registrar pedido"}
              </button>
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

        <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] tracking-[.22em] text-slate-500">CATÁLOGO</p>
              <h3 className="mt-2 text-lg font-semibold">Produtos do projeto</h3>
            </div>
            <Package size={18} className="text-cyan-300" />
          </div>

          <div className="mt-5 grid gap-2 sm:grid-cols-5">
            <input value={productForm.name} onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))} placeholder="Nome do produto" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600 sm:col-span-2" />
            <input value={productForm.price} onChange={(e) => setProductForm((f) => ({ ...f, price: e.target.value }))} placeholder="Preço (R$)" inputMode="decimal" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
            <input value={productForm.cost} onChange={(e) => setProductForm((f) => ({ ...f, cost: e.target.value }))} placeholder="Custo (R$)" inputMode="decimal" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
            <select value={productForm.type} onChange={(e) => setProductForm((f) => ({ ...f, type: e.target.value }))} className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">
              <option value="infoproduto">Infoproduto</option>
              <option value="curso">Curso</option>
              <option value="low_ticket">Low ticket</option>
              <option value="fisico">Produto físico</option>
            </select>
          </div>
          <button type="button" onClick={submitProduct} disabled={createProduct.isPending || !productForm.name.trim()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-cyan-500/90 px-4 py-2 text-sm font-medium text-black transition hover:bg-cyan-400 disabled:opacity-50">
            <Plus size={15} />{createProduct.isPending ? "Salvando..." : "Adicionar produto"}
          </button>

          <div className="mt-5 space-y-2">
            {(products.data ?? []).length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-xs text-slate-500">Nenhum produto cadastrado. Adicione o primeiro acima.</p>
            ) : (products.data ?? []).map((product) => (
              <div key={product.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/20 px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-200">{product.name}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{product.type} • custo {formatMoney(product.cost_cents)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-slate-100">{formatMoney(product.price_cents, product.currency)}</span>
                  <button type="button" onClick={() => deleteProduct.mutate(product.id)} aria-label={`Remover ${product.name}`} className="text-slate-500 transition hover:text-red-300">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] tracking-[.22em] text-slate-500">OFFERS / CHECKOUT</p>
              <h3 className="mt-2 text-lg font-semibold">Ofertas publicáveis</h3>
              <p className="mt-1 text-xs text-slate-500">A oferta ativa é a ponte real entre produto e checkout.</p>
            </div>
            <CreditCard size={18} className="text-cyan-300" />
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <select id="offer-product" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">
              <option value="">Selecione o produto</option>
              {(products.data ?? []).map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
            </select>
            <input id="offer-name" placeholder="Nome da oferta" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
            <button type="button" onClick={async () => {
              const product = document.getElementById("offer-product") as HTMLSelectElement | null;
              const name = document.getElementById("offer-name") as HTMLInputElement | null;
              const selectedProduct = (products.data ?? []).find((item) => item.id === product?.value);
              if (!selectedProduct || !name?.value.trim()) { setFeedback("Selecione um produto e informe o nome da oferta."); return; }
              try {
                await createOffer.mutateAsync({ product_id: selectedProduct.id, name: name.value.trim(), slug: name.value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), price_cents: selectedProduct.price_cents, currency: selectedProduct.currency });
                name.value = "";
                setFeedback("Oferta criada como rascunho. Publique quando estiver pronta.");
              } catch { setFeedback("Não foi possível criar a oferta."); }
            }} disabled={createOffer.isPending} className="rounded-lg bg-cyan-500/90 px-4 py-2 text-sm font-medium text-black transition hover:bg-cyan-400 disabled:opacity-50">
              {createOffer.isPending ? "Criando..." : "Criar oferta"}
            </button>
          </div>
          <div className="mt-5 space-y-2">
            {(offers.data ?? []).length === 0 ? <p className="rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-xs text-slate-500">Nenhuma oferta cadastrada.</p> : (offers.data ?? []).map((offer) => (
              <div key={offer.id} className="flex flex-col gap-3 rounded-xl border border-white/10 bg-black/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="text-sm font-medium text-slate-200">{offer.name}</p><p className="mt-0.5 text-[11px] text-slate-500">/{offer.slug} • {formatMoney(offer.price_cents, offer.currency)}</p></div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-slate-400">{offer.status.toUpperCase()}</span>
                  {offer.status !== "active" ? <button type="button" onClick={() => publishOffer.mutate(offer.id)} disabled={publishOffer.isPending} className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-3 py-1.5 text-xs text-emerald-300 disabled:opacity-50">Publicar</button> : null}
                  <button type="button" onClick={() => deleteOffer.mutate(offer.id)} disabled={deleteOffer.isPending} aria-label={`Excluir oferta ${offer.name}`} className="rounded-lg border border-red-400/20 bg-red-400/5 px-3 py-1.5 text-xs text-red-300 disabled:opacity-50">Excluir</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {feedback && <p className="rounded-xl border border-white/10 bg-black/30 p-3 text-center text-xs text-slate-300">{feedback}</p>}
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
