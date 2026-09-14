import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";
import { buildNinjaFunnelSnapshot } from "../services/ninja-funnel-engine";
import {
  buildNinjaFunnel,
  type NinjaCrmLead,
  type NinjaLeadStage,
} from "../services/ninja-crm-engine";

export const Route = createFileRoute("/crm")({ component: CrmPage });

const demoLeads: NinjaCrmLead[] = [
  { id: "lead-1", name: "Operação Alpha", email: "alpha@example.com", source: "meta", stage: "new", score: 65, createdAt: "2026-09-14T12:00:00Z", updatedAt: "2026-09-14T12:00:00Z" },
  { id: "lead-2", name: "Cliente Beta", email: "beta@example.com", source: "google", stage: "qualified", score: 82, createdAt: "2026-09-14T11:00:00Z", updatedAt: "2026-09-14T12:00:00Z" },
  { id: "lead-3", name: "Projeto Gamma", source: "organic", stage: "qualified", score: 74, createdAt: "2026-09-14T10:00:00Z", updatedAt: "2026-09-14T12:00:00Z" },
  { id: "lead-4", name: "Conta Delta", email: "delta@example.com", source: "direct", stage: "proposal", score: 91, createdAt: "2026-09-13T12:00:00Z", updatedAt: "2026-09-14T12:00:00Z" },
  { id: "lead-5", name: "Operação Epsilon", email: "epsilon@example.com", source: "meta", stage: "won", score: 100, createdAt: "2026-09-12T12:00:00Z", updatedAt: "2026-09-14T12:00:00Z" },
];

function CrmPage() {
  const [mode, setMode] = useState<"live" | "demo">("live");
  const leads = mode === "demo" ? demoLeads : [];
  const funnel = useMemo(() => buildNinjaFunnel(leads), [leads]);
  const snapshot = useMemo(() => buildNinjaFunnelSnapshot(leads), [leads]);
  const stages: NinjaLeadStage[] = ["new", "qualified", "proposal", "won"];

  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan ninja-command-surface mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <div className="mb-4 flex justify-end">
          <button
            onClick={() => setMode((current) => (current === "live" ? "demo" : "live"))}
            className="ninja-action rounded-lg border border-red-400/35 bg-red-500/10 px-4 py-2 text-sm text-red-100"
          >
            {mode === "live" ? "Ver demonstração" : "Voltar para dados reais"}
          </button>
        </div>

        <div className="mb-3"><span className="ninja-live"><span className="ninja-status-lamp" />CRM SIGNAL</span></div>
        <PageHeader
          eyebrow="NINJA CRM"
          title="Customer 360 & Funnel Command"
          description="Leads, estágios, pontuação e funil operacional. Dados demonstrativos são identificados e não representam clientes reais."
        />

        {mode === "live" ? (
          <section className="ninja-metric-panel mt-6 rounded-2xl p-7">
            <p className="ninja-section-label">CRM DATA CONNECTION</p>
            <h2 className="mt-4 text-2xl font-semibold text-white">Aguardando dados reais do CRM</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">
              O motor de ciclo de vida, pontuação e análise de funil está preparado. A tela não inventa clientes: quando a fonte real for conectada, os dados passam a alimentar este Command Center.
            </p>
          </section>
        ) : (
          <>
            <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {funnel.map((item) => (
                <article key={item.stage} className="ninja-metric-panel rounded-2xl p-5">
                  <p className="text-xs tracking-[.16em] text-slate-500">{item.label.toUpperCase()}</p>
                  <p className="ninja-metric-value mt-3 text-4xl font-semibold text-white">{item.count}</p>
                  <p className="mt-2 text-xs text-cyan-200">
                    {item.conversionFromPrevious === undefined ? "Entrada do funil" : item.conversionFromPrevious.toFixed(1) + "% da etapa anterior"}
                  </p>
                </article>
              ))}
            </section>

            <section className="mt-6 grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
              <article className="ninja-data-stream rounded-2xl border border-cyan-300/15 bg-black/25 p-6">
                <p className="ninja-section-label">PIPELINE</p>
                <div className="mt-5 grid gap-3 md:grid-cols-4">
                  {stages.map((stage) => (
                    <div key={stage} className="rounded-xl border border-white/10 bg-black/30 p-4">
                      <p className="text-xs uppercase tracking-[.14em] text-slate-500">{stage}</p>
                      <div className="mt-4 space-y-2">
                        {leads.filter((lead) => lead.stage === stage).map((lead) => (
                          <div key={lead.id} className="rounded-lg border border-white/[.08] bg-white/[.025] p-3">
                            <p className="text-sm font-medium text-white">{lead.name}</p>
                            <p className="mt-1 text-xs text-slate-500">SCORE {lead.score}/100</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </article>

              <article className="ninja-metric-panel rounded-2xl p-6">
                <p className="ninja-section-label">CUSTOMER 360</p>
                <h2 className="mt-4 text-xl font-semibold text-white">Leitura operacional</h2>
                <div className="mt-5 space-y-4 text-sm leading-7 text-slate-400">
                  <p><span className="text-white">Leads no pipeline:</span> {leads.length}</p>
                  <p><span className="text-white">Maior score:</span> {leads.length ? Math.max(...leads.map((lead) => lead.score)) : 0}/100</p>
                  <p><span className="text-white">Conversão Lead → Ganho:</span> {snapshot.leadToWinRate.toFixed(1)}%</p>
                  <p><span className="text-white">Regra:</span> dados reais serão exibidos somente quando conectados a uma fonte válida.</p>
                  <p className="rounded-xl border border-red-400/20 bg-red-500/[.06] p-4 text-red-100">Modo demonstração ativo. Nenhum desses clientes representa dados reais da sua operação.</p>
                </div>
              </article>
            </section>
          </>
        )}
      </main>
    </AppShell>
  );
}
