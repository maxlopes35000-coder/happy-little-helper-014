import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, Mail, MessageCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { distributionErrorMessage, useDeleteTemplate, useMarkSent, useRecipients, useSaveTemplate, useSentMessages, useTemplates, type TemplateRow } from "../lib/distribution-data";
import { PLACEHOLDERS, eligibility, fillTemplate, mailtoLink, validateTemplate, whatsappLink, type MsgChannel } from "../services/crm-messages";

const TITLE = "Mensagens do CRM — NINJA PROMAX";
const DESCRIPTION = "Modelos de mensagem personalizados para quem aceitou receber. Você envia pelo seu e-mail ou WhatsApp e o envio fica registrado no contato.";

export const Route = createFileRoute("/crm-mensagens")({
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
  component: CrmMessagesPage,
});

const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";

function CrmMessagesPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const templates = useTemplates(projectId);
  const [editing, setEditing] = useState<TemplateRow | "new" | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const list = templates.data ?? [];
  const selected = list.find((t) => t.id === selectedId) ?? list[0] ?? null;

  return (
    <AppShell>
      <main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="DISTRIBUIÇÃO // CRM" title="Mensagens do CRM" description="Monte modelos com o nome de cada contato. Só aparece quem aceitou receber. O app ainda não envia mensagens: ele abre o seu e-mail ou WhatsApp com o texto pronto, você envia e marca como enviada." />

        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
            <aside className="space-y-3">
              <button type="button" onClick={() => setEditing("new")} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500"><Plus size={14} />Novo modelo</button>
              {templates.isError ? <p role="alert" className="text-sm text-red-200">Não foi possível carregar os modelos.</p> : null}
              {!templates.isLoading && !list.length && !templates.isError ? <p className="rounded-lg border border-dashed border-white/10 p-4 text-xs text-slate-400">Nenhum modelo ainda. Ex.: "Oi {"{primeiro_nome}"}, chegou a aula nova".</p> : null}
              <ul className="space-y-2">
                {list.map((t) => (
                  <li key={t.id}>
                    <button type="button" aria-pressed={selected?.id === t.id} onClick={() => { setSelectedId(t.id); setEditing(null); }} className={`w-full rounded-xl border p-3 text-left ${selected?.id === t.id && !editing ? "border-red-400/50 bg-red-500/10" : "border-white/8 hover:border-white/20"}`}>
                      <p className="flex items-center gap-1.5 text-sm font-medium text-white">{t.channel === "email" ? <Mail size={13} /> : <MessageCircle size={13} />}{t.name}</p>
                      <p className="truncate text-[11px] text-slate-500">{t.body}</p>
                    </button>
                  </li>
                ))}
              </ul>
              <SentLog projectId={projectId} />
            </aside>
            <section>
              {editing ? <TemplateEditor key={editing === "new" ? "new" : editing.id} projectId={projectId} initial={editing === "new" ? null : editing} onDone={() => setEditing(null)} />
                : selected ? <SendPanel projectId={projectId} t={selected} onEdit={() => setEditing(selected)} />
                : <div className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Crie um modelo para preparar mensagens aos seus contatos.</div>}
            </section>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function TemplateEditor({ projectId, initial, onDone }: { projectId: string; initial: TemplateRow | null; onDone: () => void }) {
  const save = useSaveTemplate(projectId);
  const [f, setF] = useState({ name: initial?.name ?? "", channel: (initial?.channel ?? "whatsapp") as MsgChannel, subject: initial?.subject ?? "", body: initial?.body ?? "" });
  const [errors, setErrors] = useState<Partial<Record<"name" | "subject" | "body", string>>>({});
  const err = (k: "name" | "subject" | "body") => (errors[k] ? <p role="alert" className="mt-1 text-[11px] text-red-300">{errors[k]}</p> : null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validateTemplate(f);
    setErrors(v);
    if (Object.keys(v).length) return;
    save.mutate({ ...(initial ? { id: initial.id } : {}), name: f.name.trim(), channel: f.channel, subject: f.channel === "email" ? f.subject.trim() || null : null, body: f.body.trim() }, {
      onSuccess: () => { toast.success("Modelo salvo."); onDone(); }, onError: (er) => toast.error(distributionErrorMessage(er)),
    });
  };
  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-red-400/20 bg-black/25 p-4 sm:p-5" aria-label={initial ? "Editar modelo" : "Novo modelo"}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-slate-300">Nome do modelo<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} className={input} />{err("name")}</label>
        <label className="block text-xs text-slate-300">Canal
          <select value={f.channel} onChange={(e) => setF({ ...f, channel: e.target.value as MsgChannel })} className={input}>
            <option value="whatsapp">WhatsApp</option>
            <option value="email">E-mail</option>
          </select>
        </label>
      </div>
      {f.channel === "email" ? <label className="block text-xs text-slate-300">Assunto<input value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} maxLength={150} className={input} />{err("subject")}</label> : null}
      <label className="block text-xs text-slate-300">Mensagem <span className="text-slate-500">({f.body.length}/2000)</span>
        <textarea rows={6} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} maxLength={2000} className={input} />{err("body")}
      </label>
      <p className="flex flex-wrap gap-1.5 text-[11px] text-slate-500">Toque para inserir: {PLACEHOLDERS.map((p) => <button key={p} type="button" onClick={() => setF({ ...f, body: `${f.body}${p}` })} className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-slate-300 hover:border-white/25">{p}</button>)}</p>
      <div className="flex gap-2">
        <button type="submit" disabled={save.isPending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50">{save.isPending ? "Salvando…" : "Salvar modelo"}</button>
        <button type="button" onClick={onDone} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300">Cancelar</button>
      </div>
    </form>
  );
}

function SendPanel({ projectId, t, onEdit }: { projectId: string; t: TemplateRow; onEdit: () => void }) {
  const recipients = useRecipients(projectId);
  const sent = useSentMessages(projectId);
  const del = useDeleteTemplate(projectId);
  const mark = useMarkSent(projectId);
  const [tag, setTag] = useState("todas");
  const [showBlocked, setShowBlocked] = useState(false);
  const all = useMemo(() => recipients.data ?? [], [recipients.data]);
  const tags = useMemo(() => [...new Set(all.flatMap((c) => c.tags))].sort(), [all]);
  const rows = all.filter((c) => tag === "todas" || c.tags.includes(tag)).map((c) => eligibility(c, t.channel));
  const ok = rows.filter((r) => r.ok);
  const blocked = rows.filter((r) => !r.ok);
  const sentToday = new Set((sent.data ?? []).filter((s) => Date.now() - Date.parse(s.occurred_at) < 86_400_000).map((s) => s.customer_id));

  return (
    <article className="rounded-2xl border border-white/8 bg-black/25 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">{t.channel === "email" ? <Mail size={15} /> : <MessageCircle size={15} />}{t.name}</h2>
          {t.subject ? <p className="text-xs text-slate-400">Assunto: {t.subject}</p> : null}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onEdit} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-200"><Pencil size={12} />Editar</button>
          <button type="button" onClick={() => { if (confirm(`Apagar o modelo "${t.name}"? O registro das mensagens enviadas continua nos contatos.`)) del.mutate(t.id, { onSuccess: () => toast.success("Modelo apagado."), onError: (e) => toast.error(distributionErrorMessage(e)) }); }} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-400 hover:text-red-300"><Trash2 size={12} />Apagar</button>
        </div>
      </div>
      <p className="mt-3 whitespace-pre-wrap rounded-lg border border-white/8 bg-black/30 p-3 text-sm text-slate-300">{t.body}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <select value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filtrar por etiqueta" className="rounded-md border border-white/10 bg-black/30 px-2 py-1.5 text-white">
          <option value="todas">Todas as etiquetas</option>
          {tags.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        <span className="text-slate-400">{recipients.isLoading ? "Carregando…" : `${ok.length} podem receber · ${blocked.length} fora`}</span>
        {blocked.length ? <button type="button" onClick={() => setShowBlocked(!showBlocked)} className="text-slate-400 underline">{showBlocked ? "Esconder quem ficou fora" : "Ver quem ficou fora e por quê"}</button> : null}
      </div>
      {recipients.isError ? <p role="alert" className="mt-3 text-sm text-red-200">Não foi possível carregar os contatos.</p> : null}
      {!recipients.isLoading && !ok.length && !recipients.isError ? <p className="mt-3 rounded-lg border border-dashed border-white/10 p-4 text-sm text-slate-400">Ninguém pode receber por {t.channel === "email" ? "e-mail" : "WhatsApp"} ainda. Em <Link to="/crm" className="text-red-300 underline">Clientes</Link>, registre o aceite de cada contato{t.channel === "whatsapp" ? " e o telefone com código do país (+55…)" : ""}.</p> : null}

      <ul className="mt-3 space-y-2">
        {ok.map(({ recipient: c }) => {
          const filled = fillTemplate(t.body, c);
          const link = t.channel === "email" ? mailtoLink(c.email, t.subject, filled.text) : whatsappLink(c.phone, filled.text);
          return (
            <li key={c.id} className="rounded-xl border border-white/8 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-white">{c.name ?? c.email} <span className="text-[11px] text-slate-500">{t.channel === "email" ? c.email : c.phone}</span>{sentToday.has(c.id) ? <span className="ml-2 rounded-full border border-emerald-400/30 px-2 py-0.5 text-[10px] text-emerald-300">Enviada nas últimas 24h</span> : null}</p>
                <div className="flex gap-1.5">
                  {link ? <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1 text-xs text-slate-200 hover:border-white/25">{t.channel === "email" ? <Mail size={11} /> : <MessageCircle size={11} />}Abrir {t.channel === "email" ? "e-mail" : "WhatsApp"}</a> : null}
                  <button type="button" disabled={mark.isPending} onClick={() => mark.mutate({ customerId: c.id, channel: t.channel, text: filled.text }, { onSuccess: () => toast.success("Envio registrado no contato."), onError: (e) => toast.error(distributionErrorMessage(e)) })} className="inline-flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"><Check size={11} />Marcar enviada</button>
                </div>
              </div>
              <p className="mt-1.5 whitespace-pre-wrap text-xs text-slate-400">{filled.text}</p>
              {filled.missing.length ? <p className="mt-1 text-[11px] text-orange-300">Faltou {filled.missing.join(" e ")} deste contato; o trecho ficou em branco.</p> : null}
            </li>
          );
        })}
      </ul>
      {showBlocked ? (
        <ul className="mt-3 space-y-1 text-[11px] text-slate-500">
          {blocked.map(({ recipient: c, reason }) => <li key={c.id} className="rounded border border-white/5 px-2 py-1">{c.name ?? c.email ?? "Sem nome"} — {reason}</li>)}
        </ul>
      ) : null}
      <p className="mt-4 text-[11px] text-slate-500">Uma pessoa por vez, aberta por você. Sem envio em massa automático.</p>
    </article>
  );
}

function SentLog({ projectId }: { projectId: string }) {
  const sent = useSentMessages(projectId);
  const recipients = useRecipients(projectId);
  const names = new Map((recipients.data ?? []).map((c) => [c.id, c.name ?? c.email ?? "Contato"]));
  if (!sent.data?.length) return null;
  return (
    <section className="rounded-xl border border-white/8 p-3" aria-label="Enviadas recentemente">
      <h3 className="text-xs font-semibold text-slate-200">Enviadas por você</h3>
      <ul className="mt-2 max-h-72 space-y-1.5 overflow-y-auto text-[11px] text-slate-400">
        {sent.data.slice(0, 30).map((s) => <li key={s.id}>{formatDateTimeLocalized(s.occurred_at)} · {s.kind === "email" ? "E-mail" : "WhatsApp"} · {names.get(s.customer_id) ?? "Contato apagado"}</li>)}
      </ul>
    </section>
  );
}
