import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "../components/layout/AppShell";
import { PageHeader } from "../components/ui/PageHeader";

export const Route = createFileRoute("/crm")({ component: CrmPage });

function CrmPage() {
  return (
    <AppShell>
      <main className="ninja-system-init ninja-scan ninja-command-surface mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
        <div className="mb-3">
          <span className="ninja-live"><span className="ninja-status-lamp" />CRM SIGNAL</span>
        </div>
        <PageHeader
          eyebrow="NINJA CRM"
          title="Customer 360 & Funnel Command"
          description="Leads, estágios, pontuação e funil operacional alimentados por dados reais do projeto autenticado."
        />

        <section className="ninja-metric-panel mt-6 rounded-2xl p-7">
          <p className="ninja-section-label">CRM DATA CONNECTION</p>
          <h2 className="mt-4 text-2xl font-semibold text-white">Nenhum lead operacional carregado</h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">
            O motor de Customer 360, pontuação e funil está preparado, mas esta tela não fabrica clientes, conversões ou métricas. Os dados serão exibidos somente após leitura válida do projeto autenticado.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-4">
            {["NOVOS", "QUALIFICADOS", "PROPOSTA", "GANHOS"].map((label) => (
              <article key={label} className="rounded-xl border border-white/10 bg-black/25 p-5">
                <p className="text-xs tracking-[.16em] text-slate-500">{label}</p>
                <p className="mt-3 text-3xl font-semibold text-white">—</p>
                <p className="mt-2 text-xs text-slate-500">Dados insuficientes</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-6 grid gap-5 xl:grid-cols-2">
          <article className="ninja-data-stream rounded-2xl border border-cyan-300/15 bg-black/25 p-6">
            <p className="ninja-section-label">PIPELINE</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Aguardando leads reais</h2>
            <p className="mt-3 text-sm leading-7 text-slate-400">Nenhuma movimentação de estágio será simulada ou apresentada como operação real.</p>
          </article>
          <article className="ninja-metric-panel rounded-2xl p-6">
            <p className="ninja-section-label">CUSTOMER 360</p>
            <h2 className="mt-4 text-xl font-semibold text-white">Aguardando fonte de dados</h2>
            <div className="mt-5 space-y-3 text-sm text-slate-400">
              <p><span className="text-white">Leads:</span> Dados insuficientes</p>
              <p><span className="text-white">Score:</span> Dados insuficientes</p>
              <p><span className="text-white">Lead → Ganho:</span> Dados insuficientes</p>
              <p><span className="text-white">Status:</span> Não conectado</p>
            </div>
          </article>
        </section>
      </main>
    </AppShell>
  );
}
