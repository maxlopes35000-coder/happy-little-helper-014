import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Pause, Play, Plus, Trash2, X } from "lucide-react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { useCurrentProject } from "../lib/ninja-data";
import { formatDateTimeLocalized } from "@/i18n/runtime";
import { dbErrorMessage, useAutomationRules, useAutomationRuns, useDecideRun, useDeleteRule, useSaveRule, useToggleRule, type RunRow } from "../lib/automation-data";
import {
  ACTION_LABEL, RUN_STATUS_LABEL, STAGES, STAGE_LABEL, TRIGGER_LABEL, describeRule, summarizeRuns, validateRule,
  type ActionType, type RuleInput, type RunStatus, type Stage, type TriggerType,
} from "../services/automation-rules";

const TITLE = "Automações com aprovação — NINJA PROMAX";
const DESCRIPTION = "Gatilho, condição e ação: etiquetas, etapas, anotações e alertas rodam sozinhos; mensagens esperam a sua aprovação.";

export const Route = createFileRoute("/automation")({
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
  component: AutomationPage,
});

const input = "mt-1 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-red-400/50";
const EMPTY: RuleInput = { name: "", trigger_type: "contact_created", trigger_stage: null, condition_source: null, action_type: "add_tag", action_value: "", requires_approval: false };
const statusTone: Record<RunStatus, string> = {
  executed: "border-emerald-400/30 text-emerald-300", pending_approval: "border-orange-400/40 text-orange-300", approved: "border-white/20 text-slate-200",
  rejected: "border-white/10 text-slate-400", skipped: "border-white/10 text-slate-400", failed: "border-red-400/40 text-red-300",
};

function AutomationPage() {
  const { data: project, isLoading: projectLoading } = useCurrentProject();
  const projectId = project?.projectId;
  const rules = useAutomationRules(projectId);
  const runs = useAutomationRuns(projectId);
  const toggle = useToggleRule(projectId);
  const del = useDeleteRule(projectId);
  const decide = useDecideRun(projectId);
  const [creating, setCreating] = useState(false);

  const runList = runs.data ?? [];
  const pending = runList.filter((r) => r.status === "pending_approval");
  const counts = summarizeRuns(runList);
  const active = (rules.data ?? []).filter((r) => r.enabled).length;

  const onDecide = (r: RunRow, approve: boolean) => decide.mutate({ id: r.id, approve }, {
    onSuccess: (st) => toast.success(approve ? (st === "approved" ? "Aprovada. Envie a mensagem você mesmo." : st === "skipped" ? "Pulada: o contato não aceita mais mensagens." : "Ação executada.") : "Recusada."),
    onError: (e) => toast.error(dbErrorMessage(e)),
  });

  return (
    <AppShell>
      <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="AUTOMAÇÃO // REGRAS" title="Automações com aprovação" description="Quando algo acontece com um contato ou uma venda, a regra age. Etiqueta, etapa, anotação e alerta podem rodar sozinhos; mensagem sempre espera você. Uma automação nunca dispara outra." />

        {projectLoading ? <p className="text-sm text-slate-500">Carregando…</p> : !projectId ? (
          <p className="rounded-xl border border-dashed border-white/10 p-6 text-sm text-slate-400">Entre na sua conta e selecione um projeto. <Link to="/auth" className="text-red-300 underline">Entrar</Link></p>
        ) : (
          <div className="space-y-5">
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resumo das automações">
              {[
                ["Regras ligadas", rules.isLoading ? "…" : active, "Pausadas não agem"],
                ["Esperando você", runs.isLoading ? "…" : counts.pending_approval, "Aprovar ou recusar abaixo"],
                ["Executadas", runs.isLoading ? "…" : counts.executed, "Últimas 200 execuções"],
                ["Falharam", runs.isLoading ? "…" : counts.failed, "Motivo aparece no histórico"],
              ].map(([label, value, hint]) => (
                <div key={label as string} className="rounded-xl border border-white/8 bg-black/25 p-4">
                  <p className="text-[11px] text-slate-400">{label}</p>
                  <p className="mt-2 font-mono text-2xl text-white">{value}</p>
                  <p className="mt-1 text-[10px] text-slate-500">{hint}</p>
                </div>
              ))}
            </section>

            <div className="grid gap-5 xl:grid-cols-[1fr_480px]">
              <section className="rounded-2xl border border-white/8 bg-black/25 p-4 sm:p-5" aria-label="Regras">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-white">Suas regras</h2>
                  <button type="button" onClick={() => setCreating(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-500"><Plus size={14} />Nova automação</button>
                </div>
                {rules.isError ? <p role="alert" className="mt-4 rounded-lg border border-red-400/20 bg-red-500/10 p-3 text-sm text-red-200">Não foi possível carregar as regras.</p> : null}
                {creating ? <RuleForm projectId={projectId} onDone={() => setCreating(false)} /> : null}
                {!rules.isLoading && !rules.data?.length && !creating ? (
                  <p className="mt-4 rounded-lg border border-dashed border-white/10 p-5 text-sm text-slate-400">Nenhuma automação ainda. Exemplo: "Quando uma venda é paga, adicionar a etiqueta comprador".</p>
                ) : null}
                <ul className="mt-4 space-y-2">
                  {(rules.data ?? []).map((r) => (
                    <li key={r.id} className={`rounded-xl border p-3 ${r.enabled ? "border-white/10 bg-white/[.02]" : "border-white/5 opacity-70"}`}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white">{r.name} {!r.enabled ? <span className="ml-1 rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-slate-400">Pausada</span> : null}</p>
                          <p className="mt-1 text-xs text-slate-400">{describeRule(r)}</p>
                        </div>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => toggle.mutate({ id: r.id, enabled: !r.enabled }, { onError: (e) => toast.error(dbErrorMessage(e)) })} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-xs text-slate-200 hover:border-white/25">
                            {r.enabled ? <><Pause size={12} />Pausar</> : <><Play size={12} />Ligar</>}
                          </button>
                          <button type="button" aria-label={`Apagar ${r.name}`} onClick={() => { if (confirm(`Apagar a automação "${r.name}"? O histórico das execuções continua guardado.`)) del.mutate(r.id, { onSuccess: () => toast.success("Automação apagada."), onError: (e) => toast.error(dbErrorMessage(e)) }); }} className="rounded-md border border-white/10 px-2 py-1 text-slate-400 hover:border-red-400/40 hover:text-red-300"><Trash2 size={12} /></button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <aside className="space-y-5">
                <section className="rounded-2xl border border-orange-400/20 bg-black/25 p-4 sm:p-5" aria-label="Esperando aprovação">
                  <h2 className="text-sm font-semibold text-white">Esperando sua aprovação</h2>
                  <p className="mt-1 text-[11px] text-slate-500">Mensagens aprovadas não são enviadas pelo app (ainda não há envio de e-mail ou WhatsApp): você envia e a aprovação fica registrada.</p>
                  {!pending.length ? <p className="mt-3 text-sm text-slate-500">Nada esperando.</p> : null}
                  <ul className="mt-3 space-y-2">
                    {pending.map((r) => (
                      <li key={r.id} className="rounded-xl border border-white/10 p-3">
                        <p className="text-xs text-slate-400">{r.rule_name} · {formatDateTimeLocalized(r.created_at)}</p>
                        <p className="mt-1 text-sm text-white">{ACTION_LABEL[r.action_type]}: <span className="text-slate-300">{r.action_type === "set_stage" ? STAGE_LABEL[r.action_value as Stage] ?? r.action_value : r.action_value}</span></p>
                        {r.customer_id ? <p className="mt-1 text-[11px] text-slate-500">Contato ligado. <Link to="/crm" className="text-red-300 underline">Abrir clientes</Link></p> : null}
                        <div className="mt-2 flex gap-2">
                          <button type="button" disabled={decide.isPending} onClick={() => onDecide(r, true)} className="inline-flex items-center gap-1 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"><Check size={12} />Aprovar</button>
                          <button type="button" disabled={decide.isPending} onClick={() => onDecide(r, false)} className="inline-flex items-center gap-1 rounded-md border border-white/10 px-3 py-1.5 text-xs text-slate-200 hover:border-white/25 disabled:opacity-50"><X size={12} />Recusar</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-2xl border border-white/8 bg-black/25 p-4 sm:p-5" aria-label="Histórico">
                  <h2 className="text-sm font-semibold text-white">Histórico</h2>
                  {runs.isError ? <p role="alert" className="mt-3 text-sm text-red-200">Não foi possível carregar o histórico.</p> : null}
                  {!runs.isLoading && !runList.length && !runs.isError ? <p className="mt-3 text-sm text-slate-500">Nenhuma execução ainda. Elas aparecem quando um contato é cadastrado, muda de etapa ou uma venda é paga.</p> : null}
                  <ul className="mt-3 max-h-[520px] space-y-2 overflow-y-auto pr-1">
                    {runList.map((r) => (
                      <li key={r.id} className="rounded-lg border border-white/6 p-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-slate-200">{r.rule_name}</span>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] ${statusTone[r.status]}`}>{RUN_STATUS_LABEL[r.status]}</span>
                        </div>
                        <p className="mt-1 text-slate-400">{TRIGGER_LABEL[r.trigger_type]} → {ACTION_LABEL[r.action_type].toLowerCase()}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{formatDateTimeLocalized(r.created_at)}{r.detail ? ` · ${r.detail}` : ""}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              </aside>
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}

function RuleForm({ projectId, onDone }: { projectId: string; onDone: () => void }) {
  const save = useSaveRule(projectId);
  const [form, setForm] = useState<RuleInput>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof RuleInput, string>>>({});
  const err = (k: keyof RuleInput) => (errors[k] ? <p role="alert" className="mt-1 text-[11px] text-red-300">{errors[k]}</p> : null);
  const isMessage = form.action_type === "send_message";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validateRule(form);
    setErrors(v.errors);
    if (!v.ok) return;
    save.mutate(v.value, { onSuccess: () => { toast.success("Automação criada e ligada."); onDone(); }, onError: (er) => toast.error(dbErrorMessage(er)) });
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-3 rounded-xl border border-red-400/20 bg-red-500/[.03] p-4" aria-label="Nova automação">
      <label className="block text-xs text-slate-300">Nome<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={80} className={input} placeholder="Ex.: Etiqueta de compradores" />{err("name")}</label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-slate-300">Quando
          <select value={form.trigger_type} onChange={(e) => setForm({ ...form, trigger_type: e.target.value as TriggerType })} className={input}>
            {(Object.keys(TRIGGER_LABEL) as TriggerType[]).map((t) => <option key={t} value={t}>{TRIGGER_LABEL[t]}</option>)}
          </select>
        </label>
        {form.trigger_type === "contact_stage_changed" ? (
          <label className="block text-xs text-slate-300">Para a etapa
            <select value={form.trigger_stage ?? ""} onChange={(e) => setForm({ ...form, trigger_stage: (e.target.value || null) as Stage | null })} className={input}>
              <option value="">Qualquer etapa</option>
              {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
            </select>
          </label>
        ) : (
          <label className="block text-xs text-slate-300">Só se a origem do contato for (opcional)
            <input value={form.condition_source ?? ""} onChange={(e) => setForm({ ...form, condition_source: e.target.value })} maxLength={60} className={input} placeholder="Ex.: instagram" />{err("condition_source")}
          </label>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-slate-300">Fazer
          <select value={form.action_type} onChange={(e) => setForm({ ...form, action_type: e.target.value as ActionType, action_value: "" })} className={input}>
            {(Object.keys(ACTION_LABEL) as ActionType[]).map((a) => <option key={a} value={a}>{ACTION_LABEL[a]}</option>)}
          </select>
        </label>
        {form.action_type === "set_stage" ? (
          <label className="block text-xs text-slate-300">Nova etapa
            <select value={form.action_value} onChange={(e) => setForm({ ...form, action_value: e.target.value })} className={input}>
              <option value="">Escolha…</option>
              {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
            </select>{err("action_value")}
          </label>
        ) : (
          <label className="block text-xs text-slate-300">{form.action_type === "add_tag" ? "Etiqueta" : form.action_type === "create_alert" ? "Texto do alerta" : form.action_type === "add_note" ? "Anotação" : "Texto da mensagem"}
            {isMessage || form.action_type === "add_note"
              ? <textarea rows={3} value={form.action_value} onChange={(e) => setForm({ ...form, action_value: e.target.value })} className={input} />
              : <input value={form.action_value} onChange={(e) => setForm({ ...form, action_value: e.target.value })} className={input} />}
            {err("action_value")}
          </label>
        )}
      </div>
      <label className="flex items-start gap-2 text-xs text-slate-300">
        <input type="checkbox" checked={isMessage || form.requires_approval} disabled={isMessage} onChange={(e) => setForm({ ...form, requires_approval: e.target.checked })} className="mt-0.5" />
        <span>Pedir minha aprovação antes de agir{isMessage ? " — obrigatório para mensagens, e só para contatos que aceitaram receber" : ""}</span>
      </label>
      <p className="rounded-lg border border-white/8 bg-black/30 p-2.5 text-[11px] text-slate-400">{describeRule(validateRule(form).value)}</p>
      <div className="flex gap-2">
        <button type="submit" disabled={save.isPending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-50">{save.isPending ? "Salvando…" : "Salvar e ligar"}</button>
        <button type="button" onClick={onDone} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300">Cancelar</button>
      </div>
    </form>
  );
}
