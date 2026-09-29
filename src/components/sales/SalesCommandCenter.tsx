import { useMemo, useState, type ComponentProps, type ReactNode } from "react";
import {
  Activity, ArrowUpRight, BadgeDollarSign, BarChart3, CheckCircle2, ChevronRight,
  CreditCard, Globe2, Layers3, Link2, LockKeyhole, Mail, Package, RefreshCcw,
  ShoppingCart, Sparkles, Users, Wallet, Zap, type LucideIcon
} from "lucide-react";
import { formatMoney } from "../../lib/ninja-data";
import {
  useAbandonedCarts, useAffiliatePartners, useCreateAffiliatePartner,
  useCreateAbandonedCart, useMarkCartRecovered, useMemberships, useSubscriptions,
  type AffiliatePartnerRow, type SubscriptionRow, type AbandonedCartRow
} from "../../lib/ninja-sales-crud";

type SalesTab = "overview" | "checkout" | "orders" | "customers" | "subscriptions" | "affiliates" | "offers" | "recovery" | "global";

const tabs: { id: SalesTab; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Visão geral", icon: BarChart3 },
  { id: "checkout", label: "Checkout", icon: ShoppingCart },
  { id: "orders", label: "Pedidos", icon: Package },
  { id: "customers", label: "Clientes", icon: Users },
  { id: "subscriptions", label: "Assinaturas", icon: RefreshCcw },
  { id: "affiliates", label: "Afiliados", icon: Link2 },
  { id: "offers", label: "Ofertas", icon: Layers3 },
  { id: "recovery", label: "Recuperação", icon: Mail },
  { id: "global", label: "Global", icon: Globe2 },
];

export function SalesCommandCenter({ projectId }: { projectId?: string }) {
  const [tab, setTab] = useState<SalesTab>("overview");
  const affiliates = useAffiliatePartners(projectId);
  const subscriptions = useSubscriptions(projectId);
  const memberships = useMemberships(projectId);
  const carts = useAbandonedCarts(projectId);
  const createAffiliate = useCreateAffiliatePartner(projectId);
  const createCart = useCreateAbandonedCart(projectId);
  const recoverCart = useMarkCartRecovered(projectId);
  const [affiliate, setAffiliate] = useState({ name: "", email: "", code: "", commission: "20" });
  const [cart, setCart] = useState({ email: "", amount: "", currency: "BRL" });

  const openCarts = useMemo(() => (carts.data ?? []).filter((c) => c.status === "open"), [carts.data]);
  const recurring = useMemo(() => (subscriptions.data ?? []).filter((s) => ["active", "past_due"].includes(s.status)), [subscriptions.data]);

  const saveAffiliate = async () => {
    if (!affiliate.name.trim() || !affiliate.code.trim()) return;
    await createAffiliate.mutateAsync({
      name: affiliate.name.trim(), email: affiliate.email.trim(), code: affiliate.code.trim(),
      commission_type: "percentage", commission_value: Math.max(0, Number(affiliate.commission) || 0)
    });
    setAffiliate({ name: "", email: "", code: "", commission: "20" });
  };

  const saveCart = async () => {
    const amount = Math.round(Number(cart.amount.replace(",", ".")) * 100);
    if (!Number.isFinite(amount) || amount < 0) return;
    await createCart.mutateAsync({ ...(cart.email.trim() ? { email: cart.email.trim() } : {}), amount_cents: amount, currency: cart.currency });
    setCart({ email: "", amount: "", currency: "BRL" });
  };

  return (
    <div className="space-y-5">
      <section className="ninja-command-surface overflow-hidden rounded-3xl border border-red-500/15">
        <div className="relative p-5 sm:p-7">
          <div className="absolute right-0 top-0 h-56 w-56 rounded-full bg-red-500/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <div className="ninja-section-label">SALES // PAYMENT CORE</div>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">Vendas & Pagamentos</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
                Centro operacional para checkout, pedidos, clientes, recorrência, afiliados, ofertas, recuperação e pagamentos globais.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusChip label="RLS" ok />
              <StatusChip label="SERVER-SIDE" ok />
              <StatusChip label="PROVIDERS" ok={false} />
            </div>
          </div>
        </div>
        <div className="ninja-scroll-x flex gap-1 overflow-x-auto border-t border-white/5 p-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => setTab(id)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 text-xs font-medium transition ${tab === id ? "bg-red-500/15 text-red-200 ring-1 ring-red-500/25" : "text-slate-500 hover:bg-white/[.04] hover:text-slate-200"}`}>
              <Icon size={15} />{label}
            </button>
          ))}
        </div>
      </section>

      {tab === "overview" && <Overview openCarts={openCarts.length} recurring={recurring.length} memberships={memberships.data?.length ?? 0} affiliates={affiliates.data?.length ?? 0} />}
      {tab === "checkout" && <CheckoutStructure />}
      {tab === "orders" && <OrdersStructure />}
      {tab === "customers" && <CustomersStructure memberships={memberships.data?.length ?? 0} />}
      {tab === "subscriptions" && <SubscriptionsStructure subscriptions={subscriptions.data ?? []} />}
      {tab === "affiliates" && (
        <AffiliatesStructure
          affiliates={affiliates.data ?? []}
          form={affiliate}
          setForm={setAffiliate}
          onSave={saveAffiliate}
          saving={createAffiliate.isPending}
        />
      )}
      {tab === "offers" && <OffersStructure />}
      {tab === "recovery" && (
        <RecoveryStructure
          carts={openCarts}
          form={cart}
          setForm={setCart}
          onSave={saveCart}
          saving={createCart.isPending}
          onRecover={(id) => recoverCart.mutate({ id, recovered_order_id: "" })}
        />
      )}
      {tab === "global" && <GlobalStructure />}
    </div>
  );
}

function Overview({ openCarts, recurring, memberships, affiliates }: { openCarts: number; recurring: number; memberships: number; affiliates: number }) {
  const metrics = [
    [BadgeDollarSign, "RECEITA", "—", "Aguardando fonte de pagamento"],
    [Wallet, "LUCRO", "—", "Aguardando custos observados"],
    [ShoppingCart, "PEDIDOS", "—", "Nenhuma métrica inventada"],
    [Zap, "CONVERSÃO", "—", "Aguardando eventos"],
    [CreditCard, "ASSINATURAS", String(recurring), "Registros persistidos"],
    [Users, "MEMBROS", String(memberships), "Acessos persistidos"],
    [Link2, "AFILIADOS", String(affiliates), "Parceiros persistidos"],
    [Mail, "CARRINHOS", String(openCarts), "Sessões abertas"],
  ] as const;
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(([Icon, label, value, note]) => (
          <article key={label} className="ninja-metric-panel rounded-2xl p-5">
            <div className="flex items-center justify-between"><span className="text-[10px] font-semibold tracking-[.2em] text-slate-500">{label}</span><Icon size={17} className="text-red-400" /></div>
            <div className="ninja-metric-value mt-4 text-3xl font-semibold text-white">{value}</div>
            <div className="mt-2 text-[11px] text-slate-600">{note}</div>
          </article>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.35fr_.65fr]">
        <Panel title="Fluxo comercial" kicker="COMMAND FLOW" icon={Activity}>
          <div className="grid gap-2 sm:grid-cols-5">
            {["Visita", "Checkout", "Pagamento", "Compra", "Pós-compra"].map((x, i) => (
              <div key={x} className="relative rounded-xl border border-white/8 bg-black/20 p-4">
                <span className="font-mono text-[10px] text-red-400">0{i + 1}</span>
                <p className="mt-3 text-sm font-medium text-slate-200">{x}</p>
                <p className="mt-1 text-[10px] text-slate-600">estrutura pronta</p>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Estado do sistema" kicker="RELEASE SIGNAL" icon={ShieldIcon}>
          <div className="space-y-2">
            <Signal label="Banco / RLS" value="Estruturado" ok />
            <Signal label="Checkout" value="Estruturado" ok />
            <Signal label="Providers" value="Não verificado" ok={false} />
            <Signal label="Dados comerciais" value="Observados" ok />
          </div>
        </Panel>
      </div>
    </div>
  );
}

function CheckoutStructure() {
  return <div className="grid gap-5 xl:grid-cols-[1fr_.8fr]">
    <Panel title="Checkout Studio" kicker="BUILDER / STRUCTURE" icon={ShoppingCart}>
      <div className="grid gap-3 sm:grid-cols-2">
        {["Produto & preço", "Dados do comprador", "Cartão / PIX / boleto", "Moeda & país", "Cupom & desconto", "Order bump", "Upsell / downsell", "Garantia & termos"].map((x) => <StructureTile key={x} title={x} />)}
      </div>
      <div className="mt-4 rounded-2xl border border-red-500/15 bg-red-500/[.04] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-red-200"><Sparkles size={15} /> Preview responsivo</div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3"><Device label="Desktop" /><Device label="Tablet" /><Device label="Mobile" /></div>
      </div>
    </Panel>
    <Panel title="Payment Center" kicker="PROVIDER MATRIX" icon={CreditCard}>
      <div className="space-y-2">
        <Provider name="Mercado Pago" methods="PIX • boleto • cartão" state="Não verificado" />
        <Provider name="Stripe" methods="cartão • recorrência" state="Não verificado" />
      </div>
      <div className="mt-4 rounded-xl border border-white/8 bg-black/20 p-3 text-[11px] leading-5 text-slate-500"><LockKeyhole size={14} className="mr-2 inline text-slate-400" />Nenhuma chave secreta é exposta na interface.</div>
    </Panel>
  </div>;
}

function OrdersStructure() {
  return <Panel title="Pedidos" kicker="ORDER CENTER" icon={Package}>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{["Todos", "Pagos", "Pendentes", "Falhos", "Reembolsados", "Cancelados", "Por produto", "Por país"].map(x => <StructureTile key={x} title={x} compact />)}</div>
    <div className="mt-4 overflow-hidden rounded-2xl border border-white/8">
      <div className="grid grid-cols-5 bg-white/[.025] px-4 py-3 text-[10px] tracking-[.15em] text-slate-600"><span>ID</span><span>CLIENTE</span><span>VALOR</span><span>STATUS</span><span>DATA</span></div>
      <EmptyRow text="Nenhum pedido adicional carregado nesta visão." />
    </div>
  </Panel>;
}

function CustomersStructure({ memberships }: { memberships: number }) {
  return <div className="grid gap-5 xl:grid-cols-[1fr_.7fr]">
    <Panel title="Customer Hub" kicker="CUSTOMER 360" icon={Users}>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{["Perfil", "Pedidos", "Pagamentos", "Assinaturas", "Produtos", "Reembolsos"].map(x => <StructureTile key={x} title={x} />)}</div>
    </Panel>
    <Panel title="Área do cliente" kicker="MEMBERSHIP" icon={LockKeyhole}>
      <div className="ninja-metric-panel rounded-xl p-4"><p className="text-2xl font-semibold text-white">{memberships}</p><p className="mt-1 text-xs text-slate-500">acessos persistidos</p></div>
      <a href="/members" className="mt-4 inline-flex items-center gap-2 text-xs text-red-300 hover:text-red-200">Abrir área de membros <ArrowUpRight size={14} /></a>
    </Panel>
  </div>;
}

function SubscriptionsStructure({ subscriptions }: { subscriptions: SubscriptionRow[] }) {
  return <Panel title="Assinaturas" kicker="RECURRING REVENUE" icon={RefreshCcw}>
    <div className="grid gap-2 sm:grid-cols-4">{["Ativas", "Trial", "Pendentes", "Canceladas"].map(x => <StructureTile key={x} title={x} compact />)}</div>
    <div className="mt-4 space-y-2">{subscriptions.length === 0 ? <EmptyRow text="Nenhuma assinatura observada." /> : subscriptions.slice(0, 8).map(s => <div key={s.id} className="flex items-center justify-between rounded-xl border border-white/8 bg-black/20 px-4 py-3"><div><p className="text-sm text-slate-200">{formatMoney(s.amount_cents, s.currency)} / {s.interval}</p><p className="text-[10px] text-slate-600">{s.provider}</p></div><StatusChip label={s.status} ok={s.status === "active"} /></div>)}</div>
  </Panel>;
}

function AffiliatesStructure({
  affiliates, form, setForm, onSave, saving,
}: {
  affiliates: AffiliatePartnerRow[];
  form: { name: string; email: string; code: string; commission: string };
  setForm: (value: { name: string; email: string; code: string; commission: string }) => void;
  onSave: () => Promise<void>;
  saving: boolean;
}) {
  return <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
    <Panel title="Affiliate Center" kicker="PARTNER NETWORK" icon={Link2}>
      <div className="grid gap-2 sm:grid-cols-2">
        {["Parceiros", "Links", "Conversões", "Comissões", "Pagamentos", "Antifraude"].map(x => <StructureTile key={x} title={x} compact />)}
      </div>
      <div className="mt-4 grid gap-2">
        <input value={form.name} onChange={e => setForm({...form,name:e.target.value})} placeholder="Nome do afiliado" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-3 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-red-500/40" />
        <input value={form.email} onChange={e => setForm({...form,email:e.target.value})} placeholder="E-mail" className="field" />
        <div className="grid gap-2 sm:grid-cols-2"><input value={form.code} onChange={e => setForm({...form,code:e.target.value})} placeholder="Código" className="field" /><input value={form.commission} onChange={e => setForm({...form,commission:e.target.value})} placeholder="Comissão %" className="field" /></div>
        <button type="button" onClick={onSave} disabled={saving} className="ninja-action rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Salvando..." : "Adicionar parceiro"}</button>
      </div>
    </Panel>
    <Panel title="Rede atual" kicker="OBSERVED DATA" icon={Users}>
      <div className="space-y-2">{affiliates.length === 0 ? <EmptyRow text="Nenhum afiliado observado." /> : affiliates.map((a) => <div key={a.id} className="flex items-center justify-between rounded-xl border border-white/8 bg-black/20 px-4 py-3"><div><p className="text-sm text-slate-200">{a.name}</p><p className="text-[10px] text-slate-600">{a.code} • {a.commission_value}%</p></div><StatusChip label={a.status} ok={a.status === "active"} /></div>)}</div>
    </Panel>
  </div>;
}

function OffersStructure() {
  return <div className="grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
    <Panel title="Offer Builder" kicker="CONVERSION ARCHITECTURE" icon={Layers3}>
      <div className="flex flex-wrap items-center gap-2">{["Oferta", "Order bump", "Upsell", "Downsell", "Finalização"].map((x,i) => <div key={x} className="flex items-center gap-2"><div className="rounded-xl border border-white/8 bg-black/20 px-3 py-3 text-xs text-slate-200">{x}</div>{i<4 && <ChevronRight size={14} className="text-slate-700" />}</div>)}</div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">{["Preço", "Produto alvo", "Ordem", "Ativo"].map(x => <StructureTile key={x} title={x} />)}</div>
    </Panel>
    <Panel title="Estados" kicker="CONTROLLED FLOW" icon={CheckCircle2}>
      <Signal label="Rascunho" value="Disponível" ok />
      <Signal label="Publicada" value="Aguardando configuração" ok={false} />
      <Signal label="Pós-compra" value="Estrutura pronta" ok />
    </Panel>
  </div>;
}

function RecoveryStructure({
  carts, form, setForm, onSave, saving, onRecover,
}: {
  carts: AbandonedCartRow[];
  form: { email: string; amount: string; currency: string };
  setForm: (value: { email: string; amount: string; currency: string }) => void;
  onSave: () => Promise<void>;
  saving: boolean;
  onRecover: (id: string) => void;
}) {
  return <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
    <Panel title="Recovery Center" kicker="CART ABANDONMENT" icon={Mail}>
      <div className="grid gap-2 sm:grid-cols-2"><StructureTile title="Carrinhos abertos" value={String(carts.length)} /><StructureTile title="Recuperados" value="—" /><StructureTile title="Taxa" value="—" /><StructureTile title="Valor" value="—" /></div>
      <div className="mt-4 grid gap-2"><input value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="E-mail" className="field" /><input value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} placeholder="Valor" className="field" /><button type="button" onClick={onSave} disabled={saving} className="ninja-action rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200">{saving ? "Salvando..." : "Registrar carrinho"}</button></div>
    </Panel>
    <Panel title="Fluxos de recuperação" kicker="AUTOMATION READY" icon={Zap}>
      <div className="grid gap-2 sm:grid-cols-4">{["WHEN", "IF", "THEN", "WAIT"].map(x => <StructureTile key={x} title={x} compact />)}</div>
      <div className="mt-4 space-y-2">{carts.length === 0 ? <EmptyRow text="Nenhum carrinho aberto observado." /> : carts.slice(0,8).map((c)=><div key={c.id} className="flex items-center justify-between rounded-xl border border-white/8 bg-black/20 px-4 py-3"><div><p className="text-sm text-slate-200">{c.email || "Visitante sem e-mail"}</p><p className="text-[10px] text-slate-600">{formatMoney(c.amount_cents,c.currency)} • {c.status}</p></div><button type="button" onClick={()=>onRecover(c.id)} className="text-xs text-red-300">Marcar recuperado</button></div>)}</div>
    </Panel>
  </div>;
}

function GlobalStructure() {
  return <Panel title="Global Payments" kicker="COUNTRY / CURRENCY / METHOD" icon={Globe2}>
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{[
      ["Brasil","BRL","PIX • boleto • cartão"],["Estados Unidos","USD","cartão"],["Portugal","EUR","cartão"],["Reino Unido","GBP","cartão"],
      ["Canadá","CAD","cartão"],["México","MXN","cartão"],["LATAM","—","Configuração necessária"],["Global","—","Dados insuficientes"]
    ].map(([country,currency,methods])=><article key={country} className="rounded-2xl border border-white/8 bg-black/20 p-4"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-200">{country}</span><span className="font-mono text-[10px] text-slate-600">{currency}</span></div><p className="mt-2 text-[11px] text-slate-500">{methods}</p></article>)}</div>
  </Panel>;
}

function Panel({ title, kicker, icon: Icon, children }: { title:string; kicker:string; icon:LucideIcon; children:ReactNode }) {
  return <section className="ninja-panel rounded-2xl p-5 sm:p-6"><div className="flex items-start justify-between gap-4"><div><div className="text-[10px] tracking-[.2em] text-slate-600">{kicker}</div><h2 className="mt-2 text-lg font-semibold text-white">{title}</h2></div><Icon size={18} className="text-red-400" /></div><div className="mt-5">{children}</div></section>;
}
function StructureTile({ title, value, compact=false }: { title:string; value?:string; compact?:boolean }) {
  return <div className={`rounded-xl border border-white/8 bg-black/20 ${compact ? "px-3 py-3" : "p-4"}`}><p className="text-xs font-medium text-slate-200">{title}</p>{value ? <p className="mt-1 font-mono text-lg text-white">{value}</p> : <p className="mt-1 text-[10px] text-slate-600">estrutura pronta</p>}</div>;
}
function Provider({ name, methods, state }: { name:string; methods:string; state:string }) {
  return <div className="rounded-xl border border-white/8 bg-black/20 p-4"><div className="flex items-center justify-between gap-3"><p className="text-sm font-medium text-slate-200">{name}</p><StatusChip label={state} ok={false} /></div><p className="mt-2 text-[11px] text-slate-500">{methods}</p></div>;
}
function Device({ label }: { label:string }) { return <div className="rounded-xl border border-white/8 bg-black/20 p-3 text-center text-[10px] tracking-[.15em] text-slate-600">{label}</div>; }
function Signal({ label, value, ok }: { label:string; value:string; ok:boolean }) { return <div className="flex items-center justify-between rounded-xl border border-white/8 bg-black/20 px-3 py-3"><span className="text-xs text-slate-400">{label}</span><span className={`text-[10px] ${ok ? "text-emerald-300" : "text-amber-300"}`}>{value}</span></div>; }
function StatusChip({ label, ok }: { label:string; ok:boolean }) { return <span className={`rounded-full border px-2.5 py-1 text-[9px] font-semibold tracking-[.12em] ${ok ? "border-emerald-400/20 bg-emerald-400/5 text-emerald-300" : "border-amber-400/20 bg-amber-400/5 text-amber-300"}`}>{label}</span>; }
function EmptyRow({ text }: { text:string }) { return <div className="rounded-xl border border-dashed border-white/8 p-5 text-center text-xs text-slate-600">{text}</div>; }
function ShieldIcon(props: ComponentProps<typeof LockKeyhole>) { return <LockKeyhole {...props} />; }
