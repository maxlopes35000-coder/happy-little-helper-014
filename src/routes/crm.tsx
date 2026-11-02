import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { MessageSquarePlus, Plus, Search, Trash2, X } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { formatDateLocalized, formatDateTimeLocalized } from "@/i18n/runtime";
import { useAddInteraction, useContactOrders, useContacts, useCreateContact, useDeleteContact, useDeleteInteraction, useInteractions, useUpdateContact } from "../lib/crm-data";
import {
  CONSENT_LABEL, ENTRY_LABEL, INTERACTION_LABEL, STAGES, STAGE_LABEL, allTags, canMessage, crmErrorMessage, filterContacts,
  groupOrdersByContact, normalizeTags, summarizePurchases, validateContact,
  type ConsentStatus, type ContactRow, type ContactStage, type InteractionKind, type PurchaseSummary,
} from "../services/crm-contacts";

const TITLE = "Clientes e contatos — NINJA PROMAX";
const DESCRIPTION = "Seus contatos e clientes em um só lugar: etapa da negociação, etiquetas, compras pagas, histórico de conversas e permissão para receber mensagens.";

export const Route = createFileRoute("/crm")({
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
  component: CrmPage,
});

const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";
const EMPTY_SUMMARY: PurchaseSummary = { paidOrders: 0, refundedOrders: 0, pendingOrders: 0, totals: {}, lastPurchaseAt: null, isCustomer: false };

type FormState = { name: string; email: string; phone: string; stage: ContactStage; tags: string; notes: string; consentStatus: ConsentStatus; consentSource: string };
const blankForm: FormState = { name: "", email: "", phone: "", stage: "lead", tags: "", notes: "", consentStatus: "unknown", consentSource: "" };
const fromContact = (c: ContactRow): FormState => ({ name: c.name ?? "", email: c.email ?? "", phone: c.phone ?? "", stage: c.stage, tags: c.tags.join(", "), notes: c.notes ?? "", consentStatus: c.consent_status, consentSource: c.consent_source ?? "" });
const toWrite = (f: FormState) => ({
  name: f.name.trim() || null, email: f.email.trim() || null, phone: f.phone.trim() || null, stage: f.stage,
  tags: normalizeTags(f.tags), notes: f.notes.trim() || null, consent_status: f.consentStatus,
  consent_source: f.consentStatus === "granted" ? f.consentSource.trim() || null : null,
});

function totalsText(totals: Record<string, number>): string {
  const entries = Object.entries(totals);
  return entries.length ? entries.map(([cur, cents]) => formatMoney(cents, cur)).join(" + ") : "—";
}

function CrmPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const contacts = useContacts(projectId);
  const orders = useContactOrders(projectId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<ContactStage | "todas">("todas");
  const [tag, setTag] = useState<string>("todas");
  const [onlyCustomers, setOnlyCustomers] = useState(false);
  const [onlyMessageable, setOnlyMessageable] = useState(false);

  const list = contacts.data ?? [];
  const summaries = useMemo(() => {
    const byContact = groupOrdersByContact(orders.data ?? []);
    return new Map([...byContact.entries()].map(([id, os]) => [id, summarizePurchases(os)]));
  }, [orders.data]);
  const visible = filterContacts(list, summaries, { query, stage, tag, onlyCustomers, onlyMessageable });
  const tags = allTags(list);
  const selected = list.find((c) => c.id === selectedId) ?? null;

  const customers = list.filter((c) => summaries.get(c.id)?.isCustomer).length;
  const negotiating = list.filter((c) => c.stage === "qualified" || c.stage === "proposal").length;
  const messageable = list.filter(canMessage).length;

  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="VENDAS // CLIENTES" title="Clientes e contatos" description="Quem já comprou, quem está negociando e o que foi conversado. Só conta como cliente quem tem pedido pago de verdade. Mensagens só para quem aceitou receber." />

        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="space-y-5">
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumo dos contatos">
              {[
                ["Contatos", list.length, "Todos os cadastrados neste projeto"],
                ["Clientes com compra", customers, "Pedido pago e observado ligado ao contato"],
                ["Em negociação", negotiating, "Interessados + proposta enviada"],
                ["Podem receber mensagens", messageable, "Aceitaram, com origem registrada"],
              ].map(([label, value, hint]) => (
                <div key={label as string} className="rounded-xl border border-white/8 bg-black/25 p-4">
                  <p className="text-[11px] text-slate-400">{label}</p>
                  <p className="mt-2 font-mono text-2xl text-white">{contacts.isLoading ? "…" : value}</p>
                  <p className="mt-1 text-[10px] text-slate-500">{hint}</p>
                </div>
              ))}
            </section>

            <div className="grid gap-5 xl:grid-cols-[1fr_460px]">
              <section className="rounded-2xl border border-white/8 bg-black/25 p-4 sm:p-5" aria-label="Lista de contatos">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="relative min-w-[200px] flex-1">
                    <span className="sr-only">Buscar contato</span>
                    <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome, e-mail, telefone ou etiqueta" className="w-full rounded-lg border border-white/10 bg-black/30 py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-red-400/50" />
                  </label>
                  <button type="button" onClick={() => { setCreating(true); setSelectedId(null); }} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500"><Plus size={14} />Novo contato</button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <select value={stage} onChange={(e) => setStage(e.target.value as ContactStage | "todas")} aria-label="Filtrar por etapa" className="rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-white">
                    <option value="todas">Todas as etapas</option>
                    {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                  <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filtrar por etiqueta" className="rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-white">
                    <option value="todas">Todas as etiquetas</option>
                    {tags.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <label className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1.5 text-slate-300"><input type="checkbox" checked={onlyCustomers} onChange={(e) => setOnlyCustomers(e.target.checked)} />Só clientes</label>
                  <label className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2 py-1.5 text-slate-300"><input type="checkbox" checked={onlyMessageable} onChange={(e) => setOnlyMessageable(e.target.checked)} />Só quem aceitou mensagens</label>
                </div>

                {contacts.isError ? <p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível carregar os contatos.</p> : null}
                {orders.isError ? <p role="alert" className="mt-3 text-xs text-orange-300">Não foi possível ler os pedidos; as compras aparecem como "não verificado".</p> : null}
                {contacts.isLoading ? <p className="mt-4 text-sm text-slate-500">Carregando…</p> : null}
                {!contacts.isLoading && !list.length && !contacts.isError ? (
                  <p className="mt-4 rounded-lg border border-dashed border-white/10 p-5 text-sm text-slate-400">Nenhum contato ainda. Quem comprar pelo checkout do app entra aqui sozinho; você também pode cadastrar à mão.</p>
                ) : null}
                {list.length && !visible.length ? <p className="mt-4 text-sm text-slate-500">Nenhum contato com esses filtros.</p> : null}

                <ul className="mt-4 space-y-2">
                  {visible.map((c) => {
                    const s = summaries.get(c.id) ?? EMPTY_SUMMARY;
                    const active = c.id === selectedId;
                    return (
                      <li key={c.id}>
                        <button type="button" onClick={() => { setSelectedId(c.id); setCreating(false); }} aria-pressed={active}
                          className={`grid w-full gap-2 rounded-xl border p-3 text-left transition sm:grid-cols-[1fr_auto] sm:items-center ${active ? "border-red-400/50 bg-red-500/10" : "border-white/6 bg-white/[.02] hover:border-white/20"}`}>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-white">{c.name ?? c.email}</p>
                            <p className="truncate text-[11px] text-slate-500">{[c.email, c.phone].filter(Boolean).join(" · ") || "Sem e-mail ou telefone"}</p>
                            {c.tags.length ? <p className="mt-1 flex flex-wrap gap-1">{c.tags.slice(0, 5).map((t) => <span key={t} className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-300">{t}</span>)}</p> : null}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] sm:justify-end">
                            <span className="rounded-full border border-white/10 px-2 py-0.5 text-slate-300">{STAGE_LABEL[c.stage]}</span>
                            {orders.isError ? <span className="rounded-full border border-orange-400/30 px-2 py-0.5 text-orange-300">Compras não verificadas</span>
                              : s.isCustomer ? <span className="rounded-full border border-red-400/40 bg-red-500/10 px-2 py-0.5 text-red-200">Cliente · {totalsText(s.totals)}</span> : null}
                            {canMessage(c) ? <span className="rounded-full border border-emerald-400/30 px-2 py-0.5 text-emerald-300">Aceita mensagens</span> : null}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <aside className="xl:sticky xl:top-4 xl:self-start">
                {creating ? <ContactCreate projectId={projectId} onDone={(id) => { setCreating(false); if (id) setSelectedId(id); }} />
                  : selected ? <ContactDetail key={selected.id} projectId={projectId} contact={selected} summary={summaries.get(selected.id) ?? EMPTY_SUMMARY} ordersFailed={orders.isError} onClose={() => setSelectedId(null)} />
                  : (
                    <div className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
                      Escolha um contato para ver compras, conversas e permissão de mensagens, ou cadastre um novo.
                    </div>
                  )}
              </aside>
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function ContactFields({ form, setForm, errors }: { form: FormState; setForm: (f: FormState) => void; errors: Partial<Record<string, string>> }) {
  const err = (k: string) => (errors[k] ? <p role="alert" className="mt-1 text-[11px] text-red-300">{errors[k]}</p> : null);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-xs text-slate-300">Nome<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={120} className={input} />{err("name")}</label>
      <label className="block text-xs text-slate-300">E-mail<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={input} />{err("email")}</label>
      <label className="block text-xs text-slate-300">Telefone / WhatsApp<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={40} inputMode="tel" className={input} />{err("phone")}</label>
      <label className="block text-xs text-slate-300">Etapa<select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value as ContactStage })} className={input}>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
      <label className="block text-xs text-slate-300 sm:col-span-2">Etiquetas (separe por vírgula)<input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="vip, curso a" className={input} /></label>
      <label className="block text-xs text-slate-300 sm:col-span-2">Anotações<textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={3} maxLength={2000} className={input} />{err("notes")}</label>
      <fieldset className="sm:col-span-2">
        <legend className="text-xs text-slate-300">Pode receber mensagens?</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {(Object.keys(CONSENT_LABEL) as ConsentStatus[]).map((k) => (
            <label key={k} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1.5 text-xs ${form.consentStatus === k ? "border-red-400/50 bg-red-500/10 text-white" : "border-white/10 text-slate-300"}`}>
              <input type="radio" name="consent" value={k} checked={form.consentStatus === k} onChange={() => setForm({ ...form, consentStatus: k })} className="sr-only" />{CONSENT_LABEL[k]}
            </label>
          ))}
        </div>
        {form.consentStatus === "granted" ? (
          <label className="mt-2 block text-xs text-slate-300">Onde a pessoa aceitou?<input value={form.consentSource} onChange={(e) => setForm({ ...form, consentSource: e.target.value })} placeholder="Ex.: formulário do site, conversa no WhatsApp" maxLength={200} className={input} />{err("consentSource")}</label>
        ) : null}
        <p className="mt-1 text-[10px] text-slate-500">A data do aceite é gravada automaticamente. Sem aceite, nenhuma mensagem automática poderá ser enviada.</p>
      </fieldset>
    </div>
  );
}

function ContactCreate({ projectId, onDone }: { projectId: string; onDone: (id?: string) => void }) {
  const create = useCreateContact(projectId);
  const [form, setForm] = useState<FormState>(blankForm);
  const [touched, setTouched] = useState(false);
  const errors = validateContact(form);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length) return;
    try {
      const row = await create.mutateAsync(toWrite(form));
      toast.success("Contato salvo.");
      onDone(row.id);
    } catch (error) { toast.error(crmErrorMessage(error)); }
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Novo contato">
      <div className="flex items-center justify-between"><h2 className="text-base font-semibold text-white">Novo contato</h2><button type="button" onClick={() => onDone()} aria-label="Fechar" className="text-slate-400 hover:text-white"><X size={16} /></button></div>
      <ContactFields form={form} setForm={setForm} errors={touched ? errors : {}} />
      <button type="submit" disabled={create.isPending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60">{create.isPending ? "Salvando…" : "Salvar contato"}</button>
    </form>
  );
}

function ContactDetail({ projectId, contact, summary, ordersFailed, onClose }: { projectId: string; contact: ContactRow; summary: PurchaseSummary; ordersFailed: boolean; onClose: () => void }) {
  const update = useUpdateContact(projectId);
  const remove = useDeleteContact(projectId);
  const interactions = useInteractions(projectId, contact.id);
  const add = useAddInteraction(projectId);
  const removeInteraction = useDeleteInteraction(projectId);
  const [form, setForm] = useState<FormState>(() => fromContact(contact));
  const [touched, setTouched] = useState(false);
  const [kind, setKind] = useState<InteractionKind>("note");
  const [body, setBody] = useState("");
  useEffect(() => { setForm(fromContact(contact)); }, [contact]);
  const errors = validateContact(form);
  const dirty = JSON.stringify(toWrite(form)) !== JSON.stringify(toWrite(fromContact(contact)));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (Object.keys(errors).length) return;
    try { await update.mutateAsync({ id: contact.id, ...toWrite(form) }); toast.success("Contato atualizado."); setTouched(false); }
    catch (error) { toast.error(crmErrorMessage(error)); }
  };
  const del = async () => {
    const warn = summary.paidOrders ? `\n\nOs ${summary.paidOrders} pedido(s) continuam salvos, só perdem a ligação com este contato.` : "";
    if (!window.confirm(`Apagar ${contact.name ?? contact.email}? O histórico de conversas também será apagado.${warn}`)) return;
    try { await remove.mutateAsync(contact.id); toast.success("Contato apagado."); onClose(); }
    catch (error) { toast.error(crmErrorMessage(error)); }
  };
  const log = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    try { await add.mutateAsync({ customer_id: contact.id, kind, body: body.trim() }); setBody(""); toast.success("Registrado no histórico."); }
    catch (error) { toast.error(crmErrorMessage(error)); }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-white/8 bg-black/25 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-white">{contact.name ?? contact.email}</h2>
            <p className="text-[11px] text-slate-500">{ENTRY_LABEL[contact.entry_mode] ?? contact.entry_mode} · desde {formatDateLocalized(contact.created_at)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="text-slate-400 hover:text-white"><X size={16} /></button>
        </div>
        <div className="mt-4 rounded-xl border border-white/6 bg-white/[.02] p-3">
          <p className="text-[11px] text-slate-400">Compras observadas</p>
          {ordersFailed ? <p className="mt-1 text-sm text-orange-300">Não verificado (falha ao ler os pedidos).</p> : summary.paidOrders ? (
            <>
              <p className="mt-1 font-mono text-lg text-white">{totalsText(summary.totals)}</p>
              <p className="text-[11px] text-slate-400">{summary.paidOrders} pedido(s) pago(s){summary.lastPurchaseAt ? ` · última em ${formatDateLocalized(summary.lastPurchaseAt)}` : ""}{summary.refundedOrders ? ` · ${summary.refundedOrders} reembolsado(s)` : ""}{summary.pendingOrders ? ` · ${summary.pendingOrders} aguardando pagamento` : ""}</p>
            </>
          ) : <p className="mt-1 text-sm text-slate-400">Nenhum pedido pago ligado a este contato.{summary.pendingOrders ? ` ${summary.pendingOrders} aguardando pagamento.` : ""}</p>}
          <p className="mt-2 text-[10px] text-slate-500">Os pedidos se ligam ao contato pelo e-mail usado no checkout do app. Moedas diferentes aparecem separadas, sem conversão.</p>
        </div>
        {contact.consent_status !== "unknown" && contact.consent_at ? (
          <p className="mt-3 text-[11px] text-slate-400">{CONSENT_LABEL[contact.consent_status]} em {formatDateTimeLocalized(contact.consent_at)}{contact.consent_source ? ` · ${contact.consent_source}` : ""}</p>
        ) : null}
      </section>

      <form onSubmit={save} noValidate className="space-y-4 rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Editar contato">
        <h3 className="text-sm font-semibold text-white">Dados e etapa</h3>
        <ContactFields form={form} setForm={setForm} errors={touched ? errors : {}} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="submit" disabled={!dirty || update.isPending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-40">{update.isPending ? "Salvando…" : "Salvar alterações"}</button>
          <button type="button" onClick={del} disabled={remove.isPending} className="inline-flex items-center gap-1 text-xs text-red-300 hover:text-red-200"><Trash2 size={12} />Apagar contato</button>
        </div>
      </form>

      <section className="rounded-2xl border border-white/8 bg-black/25 p-5" aria-label="Histórico de conversas">
        <h3 className="text-sm font-semibold text-white">Histórico</h3>
        <form onSubmit={log} className="mt-3 space-y-2">
          <div className="flex gap-2">
            <select value={kind} onChange={(e) => setKind(e.target.value as InteractionKind)} aria-label="Tipo de registro" className="rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-xs text-white">
              {(Object.keys(INTERACTION_LABEL) as InteractionKind[]).map((k) => <option key={k} value={k}>{INTERACTION_LABEL[k]}</option>)}
            </select>
            <input value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} placeholder="O que foi conversado?" aria-label="Texto do registro" className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50" />
          </div>
          <button type="submit" disabled={!body.trim() || add.isPending} className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-200 disabled:opacity-40"><MessageSquarePlus size={12} />{add.isPending ? "Registrando…" : "Registrar"}</button>
          <p className="text-[10px] text-slate-500">Aqui você só anota o que aconteceu. O app não envia mensagens.</p>
        </form>
        {interactions.isError ? <p role="alert" className="mt-3 text-xs text-red-300">Não foi possível carregar o histórico.</p> : null}
        {interactions.isLoading ? <p className="mt-3 text-xs text-slate-500">Carregando…</p> : null}
        {!interactions.isLoading && !interactions.data?.length && !interactions.isError ? <p className="mt-3 text-xs text-slate-500">Nada registrado ainda.</p> : null}
        <ol className="mt-3 space-y-2">
          {(interactions.data ?? []).map((i) => (
            <li key={i.id} className="rounded-lg border border-white/6 bg-white/[.02] p-3">
              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500">
                <span><span className="text-slate-300">{INTERACTION_LABEL[i.kind]}</span> · {formatDateTimeLocalized(i.occurred_at)}</span>
                <button type="button" onClick={() => { if (window.confirm("Apagar este registro?")) removeInteraction.mutate(i.id, { onError: (er) => toast.error(crmErrorMessage(er)) }); }} aria-label="Apagar registro" className="text-slate-500 hover:text-red-300"><Trash2 size={12} /></button>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-200">{i.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
