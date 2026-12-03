import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, RefreshCw, UserPlus } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { useAffiliatePartners, useCreateAffiliatePartner, useUpdateAffiliateStatus, type AffiliatePartnerRow } from "../lib/ninja-sales-crud";
import { affiliateErrorMessage, useAffiliateConversions, useMarkCommissionPaid, usePromoteCommissions, useRefundWindow, useSaveRefundWindow } from "../lib/affiliate-data";
import { COMMISSION_LABEL, buildReferralLink, daysUntilEligible, normalizeStatus, readyToRelease, summarize, validateAffiliateCode, validateCommission, type CommissionStatus } from "../services/affiliate-ledger";

const TITLE = "Afiliados — NINJA PROMAX";
const DESCRIPTION = "Cadastre parceiros afiliados, gere links de divulgação e acompanhe comissões na carência, liberadas, pagas e estornadas.";

export const Route = createFileRoute("/afiliados")({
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
  component: AffiliatesPage,
});

const STATUS_PARTNER: Record<AffiliatePartnerRow["status"], string> = { pending: "Pendente", active: "Ativo", paused: "Pausado", blocked: "Bloqueado" };
const STATUS_ORDER: CommissionStatus[] = ["pending", "approved", "paid", "reversed"];

function parseMoneyCents(raw: string): number {
  const s = raw.trim();
  const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}

function AffiliatesPage() {
  const { data: project } = useCurrentProject();
  const projectId = project?.projectId;
  const partners = useAffiliatePartners(projectId);
  const conversions = useAffiliateConversions(projectId);
  const windowDays = useRefundWindow(projectId);
  const create = useCreateAffiliatePartner(projectId);
  const updateStatus = useUpdateAffiliateStatus(projectId);
  const promote = usePromoteCommissions(projectId);
  const markPaid = useMarkCommissionPaid(projectId);
  const saveWindow = useSaveRefundWindow(projectId);

  const [form, setForm] = useState({ name: "", email: "", code: "", type: "percentage" as "percentage" | "fixed", value: "" });
  const [touched, setTouched] = useState(false);
  const [windowInput, setWindowInput] = useState<string | null>(null);
  const [linkPage, setLinkPage] = useState("");
  const [statusFilter, setStatusFilter] = useState<CommissionStatus | "todas">("todas");

  const list = useMemo(() => conversions.data ?? [], [conversions.data]);
  const { byCurrency, byAffiliate } = useMemo(() => summarize(list), [list]);
  const mainCurrency = [...byCurrency.entries()].sort((a, b) => b[1].count - a[1].count)[0]?.[0] ?? "BRL";
  const totals = byCurrency.get(mainCurrency);
  const ready = readyToRelease(list);
  const partnerName = new Map((partners.data ?? []).map((p) => [p.id, `${p.name} (${p.code})`]));
  const visible = list.filter((c) => statusFilter === "todas" || normalizeStatus(c.status) === statusFilter);

  const value = form.type === "percentage" ? Number(form.value) : parseMoneyCents(form.value);
  const errors: Record<string, string | null> = {
    name: form.name.trim() ? null : "Informe o nome.",
    code: validateAffiliateCode(form.code),
    value: form.value.trim() ? validateCommission(form.type, value) : "Informe a comissão.",
    email: !form.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) ? null : "E-mail inválido.",
  };
  const invalid = Object.values(errors).some(Boolean);
  const err = (k: string) => (touched && errors[k] ? <p role="alert" className="mt-1 text-[11px] text-red-300">{errors[k]}</p> : null);

  const addPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (invalid) return;
    try {
      await create.mutateAsync({ name: form.name, email: form.email, code: form.code, commission_type: form.type, commission_value: value });
      toast.success("Afiliado cadastrado.");
      setForm({ name: "", email: "", code: "", type: form.type, value: "" }); setTouched(false);
    } catch (error) { toast.error(affiliateErrorMessage(error)); }
  };

  const release = async () => {
    try {
      const n = await promote.mutateAsync();
      toast.success(n ? `${n} comissão(ões) liberada(s) para pagamento.` : "Nenhuma comissão terminou a carência ainda.");
    } catch (error) { toast.error(affiliateErrorMessage(error)); }
  };

  const pay = async (id: string) => {
    const reference = window.prompt("Você já pagou esta comissão por fora (Pix, transferência)? Informe a referência do pagamento:");
    if (reference === null) return;
    try { await markPaid.mutateAsync({ conversionId: id, reference }); toast.success("Pagamento registrado."); }
    catch (error) { toast.error(affiliateErrorMessage(error)); }
  };

  const submitWindow = async () => {
    const days = Number(windowInput ?? windowDays.data ?? "");
    try { await saveWindow.mutateAsync(days); toast.success("Carência salva."); setWindowInput(null); }
    catch (error) { toast.error(affiliateErrorMessage(error)); }
  };

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast.success("Link copiado."); } catch { toast.error("Não foi possível copiar. Selecione o link e copie manualmente."); }
  };

  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="VENDAS // AFILIADOS" title="Afiliados e comissões" description="Quem vende por você, quanto cada um tem a receber e o que já foi pago. A comissão nasce na carência e só é liberada depois do prazo de reembolso, se o pedido continuar pago." />

        {!projectId ? <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p> : (
          <div className="space-y-5">
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-5" aria-label="Resumo das comissões">
              {STATUS_ORDER.map((s) => (
                <button key={s} type="button" onClick={() => setStatusFilter(statusFilter === s ? "todas" : s)} aria-pressed={statusFilter === s}
                  className={`rounded-xl border p-4 text-left transition ${statusFilter === s ? "border-red-400/50 bg-red-500/10" : "border-white/8 bg-black/25 hover:border-white/20"}`}>
                  <p className="text-[11px] text-slate-400">{COMMISSION_LABEL[s]}</p>
                  <p className="mt-2 font-mono text-lg text-white">{formatMoney(totals?.[s] ?? 0, mainCurrency)}</p>
                </button>
              ))}
              <div className="col-span-2 rounded-xl border border-white/8 bg-black/25 p-4 lg:col-span-1">
                <p className="text-[11px] text-slate-400">Prontas para liberar</p>
                <p className="mt-2 text-lg text-white">{ready}</p>
                <button type="button" onClick={release} disabled={promote.isPending} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-200 disabled:opacity-50"><RefreshCw size={12} />{promote.isPending ? "Liberando…" : "Liberar vencidas"}</button>
              </div>
            </section>
            {byCurrency.size > 1 ? <p className="text-[11px] text-orange-300">Há comissões em mais de uma moeda. Os cartões mostram só {mainCurrency}; as outras aparecem na lista abaixo, sem conversão.</p> : null}

            <div className="grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
              <section className="space-y-4" aria-label="Parceiros">
                <form onSubmit={addPartner} noValidate className="space-y-3 rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Novo afiliado">
                  <h2 className="text-base font-semibold text-white">Cadastrar afiliado</h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs text-slate-300">Nome<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={120} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />{err("name")}</label>
                    <label className="block text-xs text-slate-300">E-mail (opcional)<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />{err("email")}</label>
                    <label className="block text-xs text-slate-300">Código do afiliado<input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="MARIA10" className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm uppercase text-white" />{err("code")}</label>
                    <div className="grid grid-cols-[1fr_1fr] gap-2">
                      <label className="block text-xs text-slate-300">Tipo<select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "percentage" | "fixed", value: "" })} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-sm text-white"><option value="percentage">% da venda</option><option value="fixed">Valor fixo</option></select></label>
                      <label className="block text-xs text-slate-300">{form.type === "percentage" ? "Porcentagem" : "Valor"}<input value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} inputMode="decimal" placeholder={form.type === "percentage" ? "30" : "25,00"} className="mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" /></label>
                    </div>
                  </div>
                  {err("value")}
                  <button type="submit" disabled={create.isPending} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60"><UserPlus size={14} />{create.isPending ? "Salvando…" : "Cadastrar"}</button>
                </form>

                <div className="rounded-2xl border border-white/8 bg-black/25 p-5">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div><h2 className="text-base font-semibold text-white">Parceiros</h2><p className="text-[11px] text-slate-500">Cole a página de venda para gerar o link de divulgação de cada um.</p></div>
                    <input value={linkPage} onChange={(e) => setLinkPage(e.target.value)} placeholder="https://sua-pagina.com/oferta" aria-label="Página de venda para os links" className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-white sm:w-72" />
                  </div>
                  {partners.isLoading ? <p className="mt-3 text-xs text-slate-500">Carregando…</p> : null}
                  {!partners.isLoading && !partners.data?.length ? <p className="mt-3 text-xs text-slate-500">Nenhum afiliado cadastrado ainda.</p> : null}
                  <ul className="mt-3 space-y-2">
                    {(partners.data ?? []).map((p) => {
                      const t = byAffiliate.get(p.id)?.get(mainCurrency);
                      const link = linkPage ? buildReferralLink(linkPage, p.code) : null;
                      return (
                        <li key={p.id} className="rounded-lg border border-white/6 bg-white/[.02] p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0"><p className="truncate text-sm text-white">{p.name} <span className="font-mono text-xs text-red-200">{p.code}</span></p><p className="text-[11px] text-slate-500">{p.commission_type === "percentage" ? `${p.commission_value}% da venda` : `${formatMoney(p.commission_value, mainCurrency)} por venda`}{p.email ? ` · ${p.email}` : ""}</p></div>
                            <select value={p.status} onChange={(e) => updateStatus.mutate({ id: p.id, status: e.target.value as AffiliatePartnerRow["status"] }, { onSuccess: () => toast.success("Situação atualizada."), onError: (er) => toast.error(affiliateErrorMessage(er)) })} aria-label={`Situação de ${p.name}`} className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-xs text-white">
                              {(Object.keys(STATUS_PARTNER) as AffiliatePartnerRow["status"][]).map((s) => <option key={s} value={s}>{STATUS_PARTNER[s]}</option>)}
                            </select>
                          </div>
                          <p className="mt-2 text-[11px] text-slate-400">A receber: {formatMoney((t?.pending ?? 0) + (t?.approved ?? 0), mainCurrency)} · Pago: {formatMoney(t?.paid ?? 0, mainCurrency)}</p>
                          {linkPage ? (link ? (
                            <div className="mt-2 flex items-center gap-2"><code className="min-w-0 flex-1 truncate rounded bg-black/40 px-2 py-1 text-[10px] text-slate-300">{link}</code><button type="button" onClick={() => copy(link)} aria-label={`Copiar link de ${p.name}`} className="rounded p-1 text-slate-400 hover:text-white"><Copy size={13} /></button></div>
                          ) : <p className="mt-2 text-[11px] text-red-300">Use uma página que comece com https://</p>) : null}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="rounded-2xl border border-white/8 bg-black/25 p-5">
                  <h2 className="text-base font-semibold text-white">Carência contra reembolso</h2>
                  <p className="mt-1 text-[11px] text-slate-500">Dias entre a venda paga e a liberação da comissão. Use pelo menos o prazo de reembolso da sua oferta.</p>
                  <div className="mt-3 flex items-center gap-2">
                    <input value={windowInput ?? (windowDays.data ?? "").toString()} onChange={(e) => setWindowInput(e.target.value)} inputMode="numeric" aria-label="Dias de carência" placeholder="7" className="w-24 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white" />
                    <span className="text-xs text-slate-400">dias</span>
                    <button type="button" onClick={submitWindow} disabled={saveWindow.isPending || windowInput === null} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 disabled:opacity-40">Salvar</button>
                  </div>
                  {windowDays.data === null && !windowDays.isLoading ? <p className="mt-2 text-[11px] text-orange-300">Sem carência definida: as comissões não ganham data de liberação até você salvar uma.</p> : null}
                </div>
              </section>

              <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Comissões">
                <div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold text-white">Comissões {statusFilter !== "todas" ? `· ${COMMISSION_LABEL[statusFilter]}` : ""}</h2>{statusFilter !== "todas" ? <button type="button" onClick={() => setStatusFilter("todas")} className="text-xs text-slate-400 hover:text-white">Ver todas</button> : null}</div>
                {conversions.isLoading ? <p className="mt-3 text-xs text-slate-500">Carregando…</p> : null}
                {conversions.error ? <p role="alert" className="mt-3 text-xs text-red-300">Não foi possível carregar as comissões.</p> : null}
                {!conversions.isLoading && !visible.length ? <p className="mt-3 text-xs text-slate-500">Nenhuma comissão {statusFilter !== "todas" ? "nesta situação" : "ainda"}. Elas nascem automaticamente quando um pedido pago chega com o código de um afiliado.</p> : null}
                <ul className="mt-3 space-y-2">
                  {visible.map((c) => {
                    const st = normalizeStatus(c.status);
                    const days = daysUntilEligible(c);
                    return (
                      <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/6 bg-white/[.02] px-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm text-white">{partnerName.get(c.affiliateId) ?? "Afiliado removido"}</p>
                          <p className="text-[11px] text-slate-500">Pedido {c.orderId.slice(0, 8)} · {formatDateTimeLocalized(c.createdAt)}{st === "paid" && c.payoutReference ? ` · ref. ${c.payoutReference}` : ""}{st === "reversed" && c.reversedReason ? ` · ${c.reversedReason}` : ""}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm text-slate-200">{formatMoney(c.commissionCents, c.currency ?? mainCurrency)}</span>
                          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-300">{COMMISSION_LABEL[st]}{st === "pending" ? (days === null ? " · sem data" : days === 0 ? " · pode liberar" : ` · ${days}d`) : ""}</span>
                          {st === "approved" ? <button type="button" onClick={() => pay(c.id)} disabled={markPaid.isPending} className="rounded-md border border-red-400/30 px-2 py-1 text-[11px] text-red-200 hover:bg-red-500/10 disabled:opacity-50">Registrar pagamento</button> : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-4 text-[10px] text-slate-600">"Registrar pagamento" só anota que você já pagou por fora. A plataforma não envia dinheiro.</p>
              </section>
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}
