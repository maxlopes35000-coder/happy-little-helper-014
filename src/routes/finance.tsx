import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { useShellPreferences } from "@/lib/shell-preferences";
import { profitErrorMessage, useDeleteOperatingCost, useOperatingCosts, useProfitStatement, useSaveOperatingCost, type OperatingCostRecord } from "../lib/profit-data";

const TITLE = "Lucro e custos — NINJA PROMAX";
const DESCRIPTION = "Demonstrativo de lucro do período: receita de pedidos pagos menos reembolsos, taxas, custo dos produtos, mídia, comissões e custos operacionais.";

export const Route = createFileRoute("/finance")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FinancePage,
});

const CATEGORY_LABEL: Record<string, string> = { ferramenta: "Ferramenta / assinatura", equipe: "Equipe", servico: "Serviço contratado", imposto_fixo: "Imposto ou taxa fixa", outro: "Outro" };
const today = () => new Date().toISOString().slice(0, 10);
type CostForm = { id: string | null; name: string; category: string; amount: string; currency: string; recurrence: "mensal" | "unico"; startsOn: string; endsOn: string; notes: string };
const EMPTY_FORM = (): CostForm => ({ id: null, name: "", category: "ferramenta", amount: "", currency: "BRL", recurrence: "mensal", startsOn: today(), endsOn: "", notes: "" });

/** "1.234,56" or "1234.56" → cents; null when invalid. */
function parseAmount(raw: string): number | null {
  const s = raw.trim().replace(/\s/g, "");
  if (!s) return null;
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized) * 100);
  return cents > 0 ? cents : null;
}

function FinancePage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const { periodDays } = useShellPreferences();
  const costs = useOperatingCosts(projectId);
  const statement = useProfitStatement(projectId, periodDays, costs.data);
  const save = useSaveOperatingCost(projectId);
  const remove = useDeleteOperatingCost(projectId);
  const [form, setForm] = useState<CostForm>(EMPTY_FORM);
  const [touched, setTouched] = useState(false);

  const amountCents = parseAmount(form.amount);
  const errors: Record<string, string> = {};
  if (!form.name.trim()) errors.name = "Dê um nome ao custo.";
  if (amountCents === null) errors.amount = "Informe um valor maior que zero, por exemplo 49,90.";
  if (!/^[A-Z]{3}$/.test(form.currency)) errors.currency = "Use o código da moeda com 3 letras (BRL, USD, EUR).";
  if (form.recurrence === "mensal" && form.endsOn && form.endsOn < form.startsOn) errors.endsOn = "O fim não pode ser antes do início.";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length || amountCents === null) return;
    try {
      await save.mutateAsync({ id: form.id, name: form.name, category: form.category, amountCents, currency: form.currency, recurrence: form.recurrence, startsOn: form.startsOn, endsOn: form.endsOn || null, notes: form.notes });
      toast.success(form.id ? "Custo atualizado." : "Custo adicionado.");
      setForm(EMPTY_FORM()); setTouched(false);
    } catch (err) { toast.error(profitErrorMessage(err)); }
  };

  const edit = (c: OperatingCostRecord) => {
    setForm({ id: c.id, name: c.name, category: c.category, amount: (c.amountCents / 100).toFixed(2).replace(".", ","), currency: c.currency, recurrence: c.recurrence, startsOn: c.startsOn, endsOn: c.endsOn ?? "", notes: c.notes });
    setTouched(false);
  };
  const del = async (c: OperatingCostRecord) => {
    if (!window.confirm(`Excluir o custo "${c.name}"?`)) return;
    try { await remove.mutateAsync(c.id); toast.success("Custo excluído."); if (form.id === c.id) setForm(EMPTY_FORM()); }
    catch (err) { toast.error(profitErrorMessage(err)); }
  };

  const s = statement.data;
  const err = (k: string) => (touched && errors[k] ? <p role="alert" className="mt-1 text-[11px] text-red-300">{errors[k]}</p> : null);
  const warnings = s ? [
    s.warnings.demoOrdersExcluded ? `${s.warnings.demoOrdersExcluded} pedido(s) de demonstração ficaram de fora.` : null,
    s.warnings.otherCurrencyOrders ? `${s.warnings.otherCurrencyOrders} pedido(s) em outra moeda ficaram de fora — a NINJA não converte moedas por conta própria.` : null,
    s.warnings.unknownProductOrders ? `${s.warnings.unknownProductOrders} pedido(s) pagos sem produto cadastrado: o custo do produto não foi descontado.` : null,
    s.warnings.zeroCostOrders ? `${s.warnings.zeroCostOrders} pedido(s) de produtos com custo zero. Se não for vitrine de afiliado, cadastre o custo em Produtos.` : null,
    s.warnings.otherCurrencyCosts.length ? `Custos em outra moeda não somados: ${s.warnings.otherCurrencyCosts.join(", ")}.` : null,
  ].filter(Boolean) as string[] : [];

  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="NINJA PROFIT" title="Lucro e custos" description="Quanto sobrou de verdade no período: a receita dos pedidos pagos menos tudo o que custou para vender. O período segue o filtro da barra superior." />
        <div className="mb-5 rounded-xl border border-amber-400/20 bg-amber-500/5 px-4 py-3 text-xs leading-5 text-amber-100">Relatório de apoio para conversar com seu contador. Impostos sobre o lucro não estão incluídos, a menos que você os cadastre como custo fixo.</div>

        {!projectId ? <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p> : (
          <div className="grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
            <section aria-label="Demonstrativo de lucro" className="rounded-2xl border border-white/8 bg-black/25 p-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="font-mono text-[10px] tracking-[.18em] text-red-300">DEMONSTRATIVO · ÚLTIMOS {periodDays} DIAS</p><h2 className="mt-1 text-lg font-semibold text-white">Resultado do período</h2></div>
                {s ? <p className="text-[11px] text-slate-500">{s.startDate.split("-").reverse().join("/")} a {s.endDate.split("-").reverse().join("/")} · {s.paidOrders} pedido(s) pago(s) · {s.currency}</p> : null}
              </div>
              {statement.isLoading || costs.isLoading ? <p className="mt-5 text-sm text-slate-500">Calculando…</p> : null}
              {statement.error || costs.error ? <p role="alert" className="mt-5 text-sm text-red-300">Não foi possível calcular agora. Nenhum valor foi estimado no lugar.</p> : null}
              {s ? (
                <>
                  <dl className="mt-5 divide-y divide-white/6">
                    {s.lines.map((l) => (
                      <div key={l.key} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                        <dt className="text-slate-300">{l.cents < 0 || l.key !== "receita" ? "− " : ""}{l.label}</dt>
                        <dd className={`font-mono ${l.key === "receita" ? "text-white" : l.cents ? "text-slate-300" : "text-slate-600"}`}>{formatMoney(Math.abs(l.cents), s.currency)}</dd>
                      </div>
                    ))}
                    <div className="flex items-center justify-between gap-4 pt-4">
                      <dt className="text-base font-semibold text-white">= Lucro do período</dt>
                      <dd className={`font-mono text-2xl font-semibold ${s.netCents < 0 ? "text-orange-300" : "text-white"}`}>{s.netCents < 0 ? "−" : ""}{formatMoney(Math.abs(s.netCents), s.currency)}</dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-right text-xs text-slate-400">Margem: {s.marginPct === null ? "não calculável sem receita" : `${s.marginPct.toFixed(1).replace(".", ",")}%`}</p>
                  {warnings.length ? (
                    <ul className="mt-4 space-y-1.5 rounded-lg border border-orange-400/20 bg-orange-500/5 p-3">
                      {warnings.map((w) => <li key={w} className="flex gap-2 text-[11px] text-orange-200"><AlertTriangle size={12} className="mt-0.5 shrink-0" />{w}</li>)}
                    </ul>
                  ) : null}
                  {!s.paidOrders && !s.lines.some((l) => l.cents) ? <p className="mt-4 text-xs text-slate-500">Nenhuma venda nem custo no período. Os números aparecem quando pedidos pagos, gastos de mídia ou custos fixos forem registrados.</p> : null}
                </>
              ) : null}
            </section>

            <section aria-label="Custos operacionais" className="space-y-4">
              <form onSubmit={submit} noValidate className="space-y-3 rounded-2xl border border-white/8 bg-black/25 p-5" aria-label={form.id ? "Editar custo" : "Novo custo"}>
                <h2 className="text-base font-semibold text-white">{form.id ? "Editar custo fixo" : "Adicionar custo fixo"}</h2>
                <p className="text-[11px] text-slate-500">Ferramentas, equipe, serviços: o que você paga para operar, além do custo de cada venda.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs text-slate-300 sm:col-span-2">Nome
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={120} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" placeholder="Ex.: Ferramenta de e-mail" />{err("name")}
                  </label>
                  <label className="block text-xs text-slate-300">Categoria
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">
                      {Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                  <label className="block text-xs text-slate-300">Recorrência
                    <select value={form.recurrence} onChange={(e) => setForm({ ...form, recurrence: e.target.value as "mensal" | "unico" })} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white">
                      <option value="mensal">Mensal</option><option value="unico">Pagamento único</option>
                    </select>
                  </label>
                  <label className="block text-xs text-slate-300">Valor
                    <input value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} inputMode="decimal" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" placeholder="49,90" />{err("amount")}
                  </label>
                  <label className="block text-xs text-slate-300">Moeda
                    <input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase().slice(0, 3) })} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm uppercase text-white" />{err("currency")}
                  </label>
                  <label className="block text-xs text-slate-300">{form.recurrence === "unico" ? "Data do pagamento" : "Início"}
                    <input type="date" value={form.startsOn} onChange={(e) => setForm({ ...form, startsOn: e.target.value || today() })} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />
                  </label>
                  {form.recurrence === "mensal" ? (
                    <label className="block text-xs text-slate-300">Fim (opcional)
                      <input type="date" value={form.endsOn} onChange={(e) => setForm({ ...form, endsOn: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />{err("endsOn")}
                    </label>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={save.isPending} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60"><Plus size={14} />{save.isPending ? "Salvando…" : form.id ? "Salvar alterações" : "Adicionar custo"}</button>
                  {form.id ? <button type="button" onClick={() => { setForm(EMPTY_FORM()); setTouched(false); }} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300">Cancelar</button> : null}
                </div>
              </form>

              <div className="rounded-2xl border border-white/8 bg-black/25 p-5">
                <h2 className="text-base font-semibold text-white">Custos cadastrados</h2>
                {costs.data?.length ? (
                  <ul className="mt-3 space-y-2">
                    {costs.data.map((c) => (
                      <li key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/6 bg-white/[.02] px-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm text-white">{c.name}</p>
                          <p className="text-[11px] text-slate-500">{CATEGORY_LABEL[c.category] ?? c.category} · {c.recurrence === "mensal" ? `mensal desde ${c.startsOn.split("-").reverse().join("/")}${c.endsOn ? ` até ${c.endsOn.split("-").reverse().join("/")}` : ""}` : `único em ${c.startsOn.split("-").reverse().join("/")}`}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-mono text-sm text-slate-200">{formatMoney(c.amountCents, c.currency)}</span>
                          <button type="button" onClick={() => edit(c)} aria-label={`Editar ${c.name}`} className="rounded p-1 text-slate-400 hover:text-white"><Pencil size={13} /></button>
                          <button type="button" onClick={() => del(c)} aria-label={`Excluir ${c.name}`} className="rounded p-1 text-slate-400 hover:text-red-300"><Trash2 size={13} /></button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-3 text-xs text-slate-500">{costs.isLoading ? "Carregando…" : "Nenhum custo fixo cadastrado. Sem eles, o lucro mostra só o resultado das vendas."}</p>}
              </div>
            </section>
          </div>
        )}
      </main>
    </AppShell>
  );
}
