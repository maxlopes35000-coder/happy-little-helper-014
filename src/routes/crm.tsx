import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { getTrackingIdentifiers, getUtmContext } from "../lib/ninja-track";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { formatMoney, useCurrentProject } from "../lib/ninja-data";
import { useAutomationWorkflows, useCreateAutomationExecution, useCreateLead, useDeleteLead, useLeads, useUpdateLead, useContactInteractions } from "../lib/ninja-crud";
import { executeNinjaAutomation, type NinjaAutomationWorkflow } from "../services/ninja-automation-engine";

export const Route = createFileRoute("/crm")({ component: CrmPage });

const stages = [
  ["new", "NOVOS"], ["qualified", "QUALIFICADOS"], ["proposal", "PROPOSTA"], ["won", "GANHOS"], ["lost", "PERDIDOS"],
] as const;

function CrmPage() {
  const project = useCurrentProject();
  const leads = useLeads(project.data?.projectId);
  const createLead = useCreateLead(project.data?.projectId);
  const updateLead = useUpdateLead(project.data?.projectId);
  const workflows = useAutomationWorkflows(project.data?.projectId);\n  const interactions = useContactInteractions(project.data?.projectId);
  const createExecution = useCreateAutomationExecution(project.data?.projectId);
  const deleteLead = useDeleteLead(project.data?.projectId);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("");
  const [stage, setStage] = useState<"new" | "qualified" | "proposal" | "won" | "lost">("new");
  const [message, setMessage] = useState("");

  const rows = leads.data ?? [];
  const count = (value: string) => rows.filter((lead) => lead.stage === value).length;
  const submit = async () => {
    try {
      const ids = getTrackingIdentifiers();
      const utm = getUtmContext();
      await createLead.mutateAsync({
        name, email, source, stage,
        ...(ids.visitorId ? { visitor_id: ids.visitorId } : {}),
        ...(ids.sessionId ? { session_id: ids.sessionId } : {}),
        ...(utm.utmSource ? { utm_source: utm.utmSource } : {}),
        ...(utm.utmMedium ? { utm_medium: utm.utmMedium } : {}),
        ...(utm.utmCampaign ? { utm_campaign: utm.utmCampaign } : {}),
        ...(utm.utmTerm ? { utm_term: utm.utmTerm } : {}),
        ...(utm.utmContent ? { utm_content: utm.utmContent } : {}),
      });
      setName(""); setEmail(""); setSource(""); setMessage("Contato criado com dados observados.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível criar o contato.");
    }
  };

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <PageHeader eyebrow="NINJA CRM" title="Customer 360 e comando do funil" description="Leads reais, estágios, pontuação e valor por projeto, com isolamento multi-tenant." />

        <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {stages.map(([key, label]) => (
            <article key={key} className="ninja-panel rounded-2xl p-5">
              <p className="text-xs tracking-[.16em] text-slate-500">{label}</p>
              <p className="mt-3 text-3xl font-semibold text-white">{count(key)}</p>
              <p className="mt-2 text-xs text-cyan-300">{leads.isLoading ? "CARREGANDO" : "OBSERVADO"}</p>
            </article>
          ))}
        </section>

        <section className="mt-6 grid gap-5 xl:grid-cols-[420px_1fr]">
          <article className="ninja-metric-panel rounded-2xl p-6">
            <p className="ninja-section-label">NOVO LEAD</p>
            <h2 className="mt-3 text-xl font-semibold text-white">Adicionar contato real</h2>
            <div className="mt-5 space-y-3">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome *" className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none" />
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-mail" className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none" />
              <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="Origem (ex.: Meta, orgânico)" className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none" />
              <select value={stage} onChange={(e) => setStage(e.target.value as typeof stage)} className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white outline-none">
                {stages.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <button onClick={submit} disabled={createLead.isPending || !name.trim()} className="w-full rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-40">
                {createLead.isPending ? "SALVANDO..." : "CRIAR LEAD"}
              </button>
              {message ? <p className="text-xs text-slate-400">{message}</p> : null}
            </div>
          </article>

          <article className="ninja-panel rounded-2xl p-6 overflow-hidden">
            <div className="flex items-center justify-between gap-4">
              <div><p className="ninja-section-label">CENTRAL 360 DE CLIENTES</p><h2 className="mt-3 text-xl font-semibold text-white">Pipeline de clientes observado</h2></div>
              <span className="font-mono text-[10px] text-cyan-300">{rows.length} CONTATOS</span>
            </div>
            {leads.isError ? <p className="mt-5 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">Não foi possível carregar os leads.</p> : null}
            {!leads.isLoading && !rows.length && !leads.isError ? <p className="mt-6 rounded-xl border border-white/10 bg-black/20 p-6 text-sm text-slate-400">Dados insuficientes para conclusão. Cadastre o primeiro lead para iniciar o pipeline.</p> : null}
            {rows.length ? <div className="mt-5 space-y-2">{rows.map((lead) => (
              <div key={lead.id} className="grid gap-3 rounded-xl border border-white/8 bg-black/20 p-4 md:grid-cols-[1fr_150px_120px_110px_auto] md:items-center">
                <div><p className="font-medium text-white">{lead.name}</p><p className="text-xs text-slate-500">{lead.email ?? "Sem e-mail"} {lead.source ? `· ${lead.source}` : ""}</p></div>
                <select value={lead.stage} onChange={async (e) => {
                  const next = e.target.value as typeof lead.stage;
                  const eventId = crypto.randomUUID();
                  await updateLead.mutateAsync({ id: lead.id, stage: next });
                  const prepared = executeNinjaAutomation(
                    (workflows.data ?? []) as unknown as NinjaAutomationWorkflow[],
                    { type: "lead_stage_changed", from: lead.stage, to: next, score: lead.score, ...(lead.source ? { source: lead.source } : {}) },
                    { eventId, occurredAt: new Date().toISOString() },
                  );
                  for (const execution of prepared) {
                    await createExecution.mutateAsync({
                      workflow_id: execution.workflowId,
                      event_id: execution.eventId,
                      status: execution.status,
                      matched: execution.matched,
                      actions: execution.actions,
                      scheduled_for: execution.scheduledFor ?? null,
                    });
                  }
                }} className="rounded-lg border border-white/10 bg-black/30 px-2 py-2 text-xs text-white">
                  {stages.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                <span className="text-xs text-cyan-300">PONTUAÇÃO {lead.score}/100</span>
                <span className="text-xs text-slate-300">{formatMoney(lead.value_cents)}</span><span className="text-[10px] text-slate-500">{interactions.data?.filter(i=>i.lead_id===lead.id).length ?? 0} interações</span>
                <button onClick={() => deleteLead.mutate(lead.id)} className="text-xs text-red-300 hover:text-red-200">EXCLUIR</button>
              </div>
            ))}</div> : null}
          </article>
        </section>
      </main>
    </AppShell>
  );
}
